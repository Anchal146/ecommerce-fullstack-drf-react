from decimal import Decimal

from django.db import transaction
from django.utils import timezone
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.cart.models import Cart
from apps.coupons.models import Coupon
from .models import Order, OrderItem
from .serializers import OrderSerializer


class OrderListAPIView(generics.ListAPIView):
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Order.objects.filter(user=self.request.user).prefetch_related("items")


class OrderDetailAPIView(generics.RetrieveAPIView):
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Order.objects.filter(user=self.request.user).prefetch_related("items")


class CheckoutAPIView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def post(self, request):
        shipping_address = request.data.get("shipping_address")
        coupon_code = request.data.get("coupon_code", "").strip()

        if not shipping_address:
            return Response({"error": "Shipping address is required."}, status=400)

        try:
            cart = Cart.objects.prefetch_related("items__product").get(user=request.user)
        except Cart.DoesNotExist:
            return Response({"error": "Cart is empty."}, status=400)

        cart_items = cart.items.all()

        if not cart_items:
            return Response({"error": "Cart is empty."}, status=400)

        total_amount = Decimal("0.00")

        for item in cart_items:
            product = item.product

            if not product.is_active:
                return Response({"error": f"{product.name} is not active."}, status=400)

            if product.stock < item.quantity:
                return Response(
                    {"error": f"Not enough stock for {product.name}."},
                    status=400,
                )

            total_amount += item.subtotal

        discount_amount = Decimal("0.00")
        applied_coupon_code = ""

        if coupon_code:
            try:
                coupon = Coupon.objects.get(code__iexact=coupon_code, is_active=True)
            except Coupon.DoesNotExist:
                return Response({"error": "Invalid coupon code."}, status=400)

            now = timezone.now()

            if coupon.valid_from and coupon.valid_from > now:
                return Response({"error": "Coupon is not active yet."}, status=400)

            if coupon.valid_to and coupon.valid_to < now:
                return Response({"error": "Coupon has expired."}, status=400)

            discount_amount = (total_amount * Decimal(coupon.discount_percent)) / Decimal("100")
            applied_coupon_code = coupon.code

        final_amount = total_amount - discount_amount

        order = Order.objects.create(
            user=request.user,
            shipping_address=shipping_address,
            total_amount=total_amount,
            discount_amount=discount_amount,
            final_amount=final_amount,
            coupon_code=applied_coupon_code,
        )

        for item in cart_items:
            product = item.product

            OrderItem.objects.create(
                order=order,
                product=product,
                product_name=product.name,
                price=product.price,
                quantity=item.quantity,
            )

            product.stock -= item.quantity
            product.save(update_fields=["stock"])

        cart_items.delete()

        serializer = OrderSerializer(order)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class CancelOrderAPIView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def post(self, request, pk):
        try:
            order = Order.objects.prefetch_related("items__product").get(
                id=pk,
                user=request.user,
            )
        except Order.DoesNotExist:
            return Response({"error": "Order not found."}, status=404)

        if order.status != Order.Status.PENDING:
            return Response({"error": "Only pending orders can be cancelled."}, status=400)

        for item in order.items.all():
            product = item.product
            product.stock += item.quantity
            product.save(update_fields=["stock"])

        order.status = Order.Status.CANCELLED
        order.save(update_fields=["status"])

        return Response({"message": "Order cancelled successfully."})
