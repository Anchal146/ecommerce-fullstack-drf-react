from django.urls import path

from .views import (
    AddToWishlistAPIView,
    RemoveFromWishlistAPIView,
    ToggleWishlistAPIView,
    WishlistListAPIView,
)

urlpatterns = [
    path("", WishlistListAPIView.as_view(), name="wishlist"),
    path("add/", AddToWishlistAPIView.as_view(), name="wishlist_add"),
    path("toggle/", ToggleWishlistAPIView.as_view(), name="wishlist_toggle"),
    path(
        "<int:product_id>/remove/",
        RemoveFromWishlistAPIView.as_view(),
        name="wishlist_remove",
    ),
]
