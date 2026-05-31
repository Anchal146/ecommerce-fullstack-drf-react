from django.urls import path

from .views import (
    InitiatePaymentAPIView,
    PaymentFailedAPIView,
    PaymentSuccessAPIView,
)

urlpatterns = [
    path("initiate/", InitiatePaymentAPIView.as_view(), name="initiate_payment"),
    path("success/", PaymentSuccessAPIView.as_view(), name="payment_success"),
    path("failed/", PaymentFailedAPIView.as_view(), name="payment_failed"),
]
