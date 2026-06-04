from django.db.models import Avg, Count
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.core.permissions import is_admin, is_customer
from apps.orders.models import OrderItem
from apps.products.models import Product

from .models import ProductReview
from .serializers import ProductReviewSerializer


def customer_has_purchased_product(user, product):
    """
    Customer can review only if product exists in their successful order.
    Paid/Shipped/Delivered orders are considered valid purchases.
    """
    valid_statuses = ["PAID", "SHIPPED", "DELIVERED"]

    return OrderItem.objects.filter(
        order__user=user,
        order__status__in=valid_statuses,
        product=product,
    ).exists()


class ProductReviewListCreateAPIView(APIView):
    """
    GET: Public reviews for product
    POST: Customer creates review for purchased product
    """

    def get(self, request, product_id):
        reviews = ProductReview.objects.filter(
            product_id=product_id,
            is_active=True,
        ).select_related("user", "product")

        serializer = ProductReviewSerializer(reviews, many=True)

        summary = reviews.aggregate(
            average_rating=Avg("rating"),
            review_count=Count("id"),
        )

        return Response(
            {
                "average_rating": round(summary["average_rating"] or 0, 1),
                "review_count": summary["review_count"],
                "results": serializer.data,
            }
        )

    def post(self, request, product_id):
        if not request.user or not request.user.is_authenticated:
            return Response({"error": "Authentication required."}, status=401)

        if not is_customer(request.user):
            return Response(
                {"error": "Only customers can review products."},
                status=403,
            )

        try:
            product = Product.objects.get(id=product_id, is_active=True)
        except Product.DoesNotExist:
            return Response({"error": "Product not found."}, status=404)

        if not customer_has_purchased_product(request.user, product):
            return Response(
                {"error": "You can review only products you have purchased."},
                status=403,
            )

        if ProductReview.objects.filter(user=request.user, product=product).exists():
            return Response(
                {"error": "You have already reviewed this product."},
                status=400,
            )

        serializer = ProductReviewSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        review = serializer.save(user=request.user, product=product)

        return Response(
            {
                "message": "Review submitted successfully.",
                "review": ProductReviewSerializer(review).data,
            },
            status=status.HTTP_201_CREATED,
        )


class MyProductReviewAPIView(APIView):
    """
    GET: Customer's own review for product
    """

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, product_id):
        review = ProductReview.objects.filter(
            user=request.user,
            product_id=product_id,
            is_active=True,
        ).select_related("user", "product").first()

        if not review:
            return Response({"review": None})

        return Response({"review": ProductReviewSerializer(review).data})


class ProductReviewDetailAPIView(APIView):
    """
    PATCH: Owner customer can update own review, Admin can update any
    DELETE: Owner customer can delete own review, Admin can delete any
    """

    permission_classes = [permissions.IsAuthenticated]

    def get_object(self, request, pk):
        try:
            review = ProductReview.objects.get(id=pk, is_active=True)
        except ProductReview.DoesNotExist:
            return None

        if is_admin(request.user):
            return review

        if review.user_id == request.user.id:
            return review

        return None

    def patch(self, request, pk):
        review = self.get_object(request, pk)

        if not review:
            return Response({"error": "Review not found or access denied."}, status=404)

        serializer = ProductReviewSerializer(review, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        review = serializer.save()

        return Response(
            {
                "message": "Review updated successfully.",
                "review": ProductReviewSerializer(review).data,
            }
        )

    def delete(self, request, pk):
        review = self.get_object(request, pk)

        if not review:
            return Response({"error": "Review not found or access denied."}, status=404)

        review.delete()
        return Response({"message": "Review deleted successfully."})
