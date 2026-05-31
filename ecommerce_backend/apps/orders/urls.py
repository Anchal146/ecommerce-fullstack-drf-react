from django.urls import path

from .views import (
    CancelOrderAPIView,
    CheckoutAPIView,
    OrderDetailAPIView,
    OrderListAPIView,
)

urlpatterns = [
    path("", OrderListAPIView.as_view(), name="orders"),
    path("checkout/", CheckoutAPIView.as_view(), name="checkout"),
    path("<int:pk>/", OrderDetailAPIView.as_view(), name="order_detail"),
    path("<int:pk>/cancel/", CancelOrderAPIView.as_view(), name="cancel_order"),
]
