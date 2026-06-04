from django.urls import path

from .views import (
    CancelOrderAPIView,
    CheckoutAPIView,
    CustomerReturnRequestAPIView,
    OrderDetailAPIView,
    OrderInvoicePDFAPIView,
    OrderListAPIView,
    SupportOrderListAPIView,
    SupportOrderStatusUpdateAPIView,
)

urlpatterns = [
    path("", OrderListAPIView.as_view(), name="orders"),
    path("checkout/", CheckoutAPIView.as_view(), name="checkout"),
    path("<int:pk>/", OrderDetailAPIView.as_view(), name="order_detail"),
    path("<int:pk>/invoice/", OrderInvoicePDFAPIView.as_view(), name="order_invoice"),
    path("<int:pk>/cancel/", CancelOrderAPIView.as_view(), name="cancel_order"),
    path("<int:pk>/return-request/", CustomerReturnRequestAPIView.as_view(), name="return_request"),

    # Support/Admin APIs
    path("support/all/", SupportOrderListAPIView.as_view(), name="support_orders"),
    path(
        "support/<int:pk>/status/",
        SupportOrderStatusUpdateAPIView.as_view(),
        name="support_order_status_update",
    ),
]
