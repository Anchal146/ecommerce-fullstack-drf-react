from django.urls import path

from .views import (
    MyProductReviewAPIView,
    ProductReviewDetailAPIView,
    ProductReviewListCreateAPIView,
)

urlpatterns = [
    path(
        "products/<int:product_id>/",
        ProductReviewListCreateAPIView.as_view(),
        name="product_reviews",
    ),
    path(
        "products/<int:product_id>/my-review/",
        MyProductReviewAPIView.as_view(),
        name="my_product_review",
    ),
    path(
        "<int:pk>/",
        ProductReviewDetailAPIView.as_view(),
        name="review_detail",
    ),
]
