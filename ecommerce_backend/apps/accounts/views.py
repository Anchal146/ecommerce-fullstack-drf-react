from django.db import transaction
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from .models import Address
from .serializers import AddressSerializer, RegisterSerializer, UserProfileSerializer


class LoginAPIView(TokenObtainPairView):
    pass


class RefreshTokenAPIView(TokenRefreshView):
    pass


class RegisterAPIView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]


class UserProfileAPIView(generics.RetrieveUpdateAPIView):
    serializer_class = UserProfileSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        return self.request.user


class AddressListCreateAPIView(generics.ListCreateAPIView):
    serializer_class = AddressSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Address.objects.filter(user=self.request.user)

    @transaction.atomic
    def perform_create(self, serializer):
        is_default = serializer.validated_data.get("is_default", False)

        # First address should automatically become default.
        if not Address.objects.filter(user=self.request.user).exists():
            is_default = True

        if is_default:
            Address.objects.filter(user=self.request.user).update(is_default=False)

        serializer.save(user=self.request.user, is_default=is_default)


class AddressDetailAPIView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = AddressSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Address.objects.filter(user=self.request.user)

    @transaction.atomic
    def perform_update(self, serializer):
        is_default = serializer.validated_data.get(
            "is_default",
            serializer.instance.is_default,
        )

        if is_default:
            Address.objects.filter(user=self.request.user).exclude(
                id=serializer.instance.id
            ).update(is_default=False)

        serializer.save(user=self.request.user)


class SetDefaultAddressAPIView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def patch(self, request, pk):
        try:
            address = Address.objects.get(id=pk, user=request.user)
        except Address.DoesNotExist:
            return Response({"error": "Address not found."}, status=404)

        Address.objects.filter(user=request.user).update(is_default=False)
        address.is_default = True
        address.save(update_fields=["is_default"])

        return Response(
            {
                "message": "Default address updated successfully.",
                "address": AddressSerializer(address).data,
            },
            status=status.HTTP_200_OK,
        )
