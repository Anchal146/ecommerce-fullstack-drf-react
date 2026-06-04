from decimal import Decimal

from django.db import transaction
from django.utils import timezone
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.models import Address
from apps.cart.models import Cart
from apps.coupons.models import Coupon
from apps.core.permissions import IsSupportOrAdmin

from .models import Order, OrderItem, OrderStatusHistory
from .serializers import OrderSerializer
from apps.orders.tasks import (
    send_order_cancelled_email,
    send_order_created_email,
    send_order_status_email,
    send_return_requested_email,
)


ORDER_TRANSITIONS = {
    Order.Status.PENDING: [
        Order.Status.PAID,
        Order.Status.CANCELLED,
    ],
    Order.Status.PAID: [
        Order.Status.PROCESSING,
        Order.Status.CANCELLED,
        Order.Status.REFUNDED,
    ],
    Order.Status.PROCESSING: [
        Order.Status.PACKED,
        Order.Status.CANCELLED,
    ],
    Order.Status.PACKED: [
        Order.Status.SHIPPED,
        Order.Status.CANCELLED,
    ],
    Order.Status.SHIPPED: [
        Order.Status.OUT_FOR_DELIVERY,
    ],
    Order.Status.OUT_FOR_DELIVERY: [
        Order.Status.DELIVERED,
    ],
    Order.Status.DELIVERED: [
        Order.Status.RETURN_REQUESTED,
    ],
    Order.Status.RETURN_REQUESTED: [
        Order.Status.RETURNED,
    ],
    Order.Status.RETURNED: [
        Order.Status.REFUNDED,
    ],
    Order.Status.CANCELLED: [],
    Order.Status.REFUNDED: [],
}


def create_status_history(order, old_status, new_status, user=None, note=""):
    OrderStatusHistory.objects.create(
        order=order,
        old_status=old_status or "",
        new_status=new_status,
        changed_by=user if user and user.is_authenticated else None,
        note=note or "",
    )


def apply_order_status(order, new_status, user=None, note=""):
    old_status = order.status

    if old_status == new_status:
        return order

    allowed_next_statuses = ORDER_TRANSITIONS.get(old_status, [])

    if new_status not in allowed_next_statuses:
        raise ValueError(
            f"Invalid status transition from {old_status} to {new_status}."
        )

    order.status = new_status
    order.status_note = note or ""

    now = timezone.now()

    if new_status == Order.Status.DELIVERED:
        order.delivered_at = now

    if new_status == Order.Status.CANCELLED:
        order.cancelled_at = now

    if new_status == Order.Status.RETURNED:
        order.returned_at = now

    if new_status == Order.Status.REFUNDED:
        order.refunded_at = now

    order.save()
    create_status_history(order, old_status, new_status, user=user, note=note)

    send_order_status_email.delay(order.id, old_status, new_status, note or "")

    return order


class OrderListAPIView(generics.ListAPIView):
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Order.objects.filter(user=self.request.user).prefetch_related(
            "items",
            "status_history",
        )


class OrderDetailAPIView(generics.RetrieveAPIView):
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Order.objects.filter(user=self.request.user).prefetch_related(
            "items",
            "status_history",
        )


class CheckoutAPIView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def post(self, request):
        address_id = request.data.get("address_id")
        shipping_address = request.data.get("shipping_address")
        coupon_code = request.data.get("coupon_code", "").strip()

        if address_id:
            try:
                address = Address.objects.get(id=address_id, user=request.user)
            except Address.DoesNotExist:
                return Response({"error": "Selected address not found."}, status=400)

            shipping_address = address.full_address()

        if not shipping_address:
            return Response(
                {"error": "Shipping address or address_id is required."},
                status=400,
            )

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

            discount_amount = (
                total_amount * Decimal(coupon.discount_percent)
            ) / Decimal("100")
            applied_coupon_code = coupon.code

        final_amount = total_amount - discount_amount

        order = Order.objects.create(
            user=request.user,
            shipping_address=shipping_address,
            total_amount=total_amount,
            discount_amount=discount_amount,
            final_amount=final_amount,
            coupon_code=applied_coupon_code,
            status=Order.Status.PENDING,
        )

        create_status_history(
            order=order,
            old_status="",
            new_status=Order.Status.PENDING,
            user=request.user,
            note="Order created during checkout.",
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

        send_order_created_email.delay(order.id)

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

        if order.status not in [
            Order.Status.PENDING,
            Order.Status.PAID,
            Order.Status.PROCESSING,
            Order.Status.PACKED,
        ]:
            return Response(
                {"error": f"Order cannot be cancelled from {order.status} status."},
                status=400,
            )

        # Restore stock on cancellation.
        for item in order.items.all():
            product = item.product
            product.stock += item.quantity
            product.save(update_fields=["stock"])

        old_status = order.status
        order.status = Order.Status.CANCELLED
        order.cancelled_at = timezone.now()
        order.status_note = request.data.get("note", "Cancelled by customer.")
        order.save()

        create_status_history(
            order,
            old_status,
            Order.Status.CANCELLED,
            user=request.user,
            note=order.status_note,
        )

        send_order_cancelled_email.delay(order.id)

        return Response({"message": "Order cancelled successfully."})


class CustomerReturnRequestAPIView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        try:
            order = Order.objects.get(id=pk, user=request.user)
        except Order.DoesNotExist:
            return Response({"error": "Order not found."}, status=404)

        if order.status != Order.Status.DELIVERED:
            return Response(
                {"error": "Return request is allowed only after delivery."},
                status=400,
            )

        note = request.data.get("note", "Return requested by customer.")

        try:
            apply_order_status(
                order,
                Order.Status.RETURN_REQUESTED,
                user=request.user,
                note=note,
            )
        except ValueError as error:
            return Response({"error": str(error)}, status=400)

        send_return_requested_email.delay(order.id)

        return Response(
            {
                "message": "Return request submitted successfully.",
                "order": OrderSerializer(order).data,
            }
        )


class SupportOrderListAPIView(generics.ListAPIView):
    serializer_class = OrderSerializer
    permission_classes = [IsSupportOrAdmin]

    def get_queryset(self):
        return Order.objects.all().select_related("user").prefetch_related(
            "items",
            "status_history",
        )


class SupportOrderStatusUpdateAPIView(APIView):
    permission_classes = [IsSupportOrAdmin]

    def patch(self, request, pk):
        new_status = request.data.get("status")
        note = request.data.get("note", "")

        valid_statuses = [choice[0] for choice in Order.Status.choices]

        if new_status not in valid_statuses:
            return Response(
                {
                    "error": "Invalid status.",
                    "allowed_statuses": valid_statuses,
                },
                status=400,
            )

        try:
            order = Order.objects.get(id=pk)
        except Order.DoesNotExist:
            return Response({"error": "Order not found."}, status=404)

        try:
            apply_order_status(order, new_status, user=request.user, note=note)
        except ValueError as error:
            return Response(
                {
                    "error": str(error),
                    "current_status": order.status,
                    "allowed_next_statuses": ORDER_TRANSITIONS.get(order.status, []),
                },
                status=400,
            )

        return Response(
            {
                "message": "Order status updated successfully.",
                "order_id": order.id,
                "status": order.status,
                "order": OrderSerializer(order).data,
            }
        )


class OrderInvoicePDFAPIView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    ALLOWED_INVOICE_STATUSES = [
        Order.Status.PAID,
        Order.Status.PROCESSING,
        Order.Status.PACKED,
        Order.Status.SHIPPED,
        Order.Status.OUT_FOR_DELIVERY,
        Order.Status.DELIVERED,
        Order.Status.RETURN_REQUESTED,
        Order.Status.RETURNED,
        Order.Status.REFUNDED,
    ]

    def get(self, request, pk):
        from django.http import HttpResponse
        from apps.core.permissions import is_admin, is_support
        from .invoice_pdf import generate_order_invoice_pdf

        try:
            if is_admin(request.user) or is_support(request.user):
                order = Order.objects.prefetch_related("items").select_related("user").get(id=pk)
            else:
                order = Order.objects.prefetch_related("items").select_related("user").get(
                    id=pk,
                    user=request.user,
                )
        except Order.DoesNotExist:
            return Response({"error": "Order not found."}, status=404)

        if order.status not in self.ALLOWED_INVOICE_STATUSES:
            return Response(
                {
                    "error": f"Invoice is not available for {order.status} order."
                },
                status=400,
            )

        pdf = generate_order_invoice_pdf(order)

        response = HttpResponse(pdf, content_type="application/pdf")
        response["Content-Disposition"] = (
            f'attachment; filename="invoice-order-{order.id}.pdf"'
        )
        return response
