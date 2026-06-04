from django.urls import path

from .views import (
    PaymentFailedAPIView,
    PaymentInitiateAPIView,
    PaymentSuccessAPIView,
)

urlpatterns = [
    path("initiate/", PaymentInitiateAPIView.as_view(), name="payment_initiate"),
    path("success/", PaymentSuccessAPIView.as_view(), name="payment_success"),
    path("failed/", PaymentFailedAPIView.as_view(), name="payment_failed"),
]
