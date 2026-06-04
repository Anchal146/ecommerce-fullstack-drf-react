from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.core.permissions import is_customer
from apps.products.models import Product

from .models import Wishlist
from .serializers import WishlistSerializer


class CustomerOnlyMixin:
    def check_customer(self, request):
        if not request.user or not request.user.is_authenticated:
            return Response(
                {"error": "Authentication required."},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        if not is_customer(request.user):
            return Response(
                {"error": "Only customers can use wishlist."},
                status=status.HTTP_403_FORBIDDEN,
            )

        return None


class WishlistListAPIView(CustomerOnlyMixin, APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        error_response = self.check_customer(request)
        if error_response:
            return error_response

        wishlist_items = Wishlist.objects.filter(user=request.user).select_related(
            "product",
            "product__category",
        )

        serializer = WishlistSerializer(wishlist_items, many=True)
        return Response(serializer.data)


class AddToWishlistAPIView(CustomerOnlyMixin, APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        error_response = self.check_customer(request)
        if error_response:
            return error_response

        product_id = request.data.get("product_id")

        if not product_id:
            return Response({"error": "product_id is required."}, status=400)

        try:
            product = Product.objects.get(id=product_id, is_active=True)
        except Product.DoesNotExist:
            return Response({"error": "Product not found."}, status=404)

        wishlist_item, created = Wishlist.objects.get_or_create(
            user=request.user,
            product=product,
        )

        serializer = WishlistSerializer(wishlist_item)

        if created:
            return Response(
                {
                    "message": "Product added to wishlist.",
                    "wishlist_item": serializer.data,
                },
                status=status.HTTP_201_CREATED,
            )

        return Response(
            {
                "message": "Product already exists in wishlist.",
                "wishlist_item": serializer.data,
            },
            status=status.HTTP_200_OK,
        )


class ToggleWishlistAPIView(CustomerOnlyMixin, APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        error_response = self.check_customer(request)
        if error_response:
            return error_response

        product_id = request.data.get("product_id")

        if not product_id:
            return Response({"error": "product_id is required."}, status=400)

        try:
            product = Product.objects.get(id=product_id, is_active=True)
        except Product.DoesNotExist:
            return Response({"error": "Product not found."}, status=404)

        wishlist_item = Wishlist.objects.filter(
            user=request.user,
            product=product,
        ).first()

        if wishlist_item:
            wishlist_item.delete()
            return Response(
                {
                    "message": "Product removed from wishlist.",
                    "wishlisted": False,
                    "product_id": product.id,
                }
            )

        wishlist_item = Wishlist.objects.create(user=request.user, product=product)
        serializer = WishlistSerializer(wishlist_item)

        return Response(
            {
                "message": "Product added to wishlist.",
                "wishlisted": True,
                "wishlist_item": serializer.data,
            },
            status=status.HTTP_201_CREATED,
        )


class RemoveFromWishlistAPIView(CustomerOnlyMixin, APIView):
    permission_classes = [permissions.IsAuthenticated]

    def delete(self, request, product_id):
        error_response = self.check_customer(request)
        if error_response:
            return error_response

        deleted_count, _ = Wishlist.objects.filter(
            user=request.user,
            product_id=product_id,
        ).delete()

        if deleted_count == 0:
            return Response({"error": "Product not found in wishlist."}, status=404)

        return Response({"message": "Product removed from wishlist."})
