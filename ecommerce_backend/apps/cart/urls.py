from django.urls import path

from .views import (
    AddToCartAPIView,
    CartAPIView,
    ClearCartAPIView,
    RemoveCartItemAPIView,
    UpdateCartItemAPIView,
)

urlpatterns = [
    path("", CartAPIView.as_view(), name="cart"),
    path("add/", AddToCartAPIView.as_view(), name="add_to_cart"),
    path("clear/", ClearCartAPIView.as_view(), name="clear_cart"),
    path(
        "items/<int:item_id>/update/",
        UpdateCartItemAPIView.as_view(),
        name="update_cart_item",
    ),
    path(
        "items/<int:item_id>/remove/",
        RemoveCartItemAPIView.as_view(),
        name="remove_cart_item",
    ),
]
