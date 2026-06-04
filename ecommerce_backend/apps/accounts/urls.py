from django.urls import path

from .views import (
    AddressDetailAPIView,
    AddressListCreateAPIView,
    LoginAPIView,
    RefreshTokenAPIView,
    RegisterAPIView,
    SetDefaultAddressAPIView,
    UserProfileAPIView,
)

urlpatterns = [
    path("login/", LoginAPIView.as_view(), name="login"),
    path("token/refresh/", RefreshTokenAPIView.as_view(), name="token_refresh"),
    path("register/", RegisterAPIView.as_view(), name="register"),
    path("profile/", UserProfileAPIView.as_view(), name="profile"),

    # Address Management
    path("addresses/", AddressListCreateAPIView.as_view(), name="addresses"),
    path("addresses/<int:pk>/", AddressDetailAPIView.as_view(), name="address_detail"),
    path(
        "addresses/<int:pk>/set-default/",
        SetDefaultAddressAPIView.as_view(),
        name="set_default_address",
    ),
]
