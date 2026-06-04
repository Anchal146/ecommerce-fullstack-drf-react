import re

from django.contrib.auth import get_user_model
from rest_framework import serializers

from .models import Address

User = get_user_model()


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=6)

    class Meta:
        model = User
        fields = ("id", "email", "username", "full_name", "role", "password")
        read_only_fields = ("id", "role")

    def create(self, validated_data):
        password = validated_data.pop("password")
        user = User(**validated_data)
        user.role = User.Role.CUSTOMER
        user.set_password(password)
        user.save()
        return user


class UserProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = (
            "id",
            "email",
            "username",
            "full_name",
            "role",
            "is_staff",
            "is_active",
        )
        read_only_fields = (
            "id",
            "email",
            "role",
            "is_staff",
            "is_active",
        )


class AddressSerializer(serializers.ModelSerializer):
    full_address = serializers.SerializerMethodField()

    class Meta:
        model = Address
        fields = (
            "id",
            "full_name",
            "phone",
            "address_line_1",
            "address_line_2",
            "city",
            "state",
            "pincode",
            "country",
            "is_default",
            "full_address",
            "created_at",
        )
        read_only_fields = ("id", "full_address", "created_at")

    def get_full_address(self, obj):
        return obj.full_address()

    def validate_full_name(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError("Full name is required.")
        if len(value) < 3:
            raise serializers.ValidationError("Full name must be at least 3 characters.")
        return value

    def validate_phone(self, value):
        value = value.strip()

        if not value:
            raise serializers.ValidationError("Phone number is required.")

        if not re.fullmatch(r"[6-9][0-9]{9}", value):
            raise serializers.ValidationError(
                "Enter a valid 10 digit Indian mobile number."
            )

        return value

    def validate_address_line_1(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError("Address line 1 is required.")
        if len(value) < 8:
            raise serializers.ValidationError("Address line 1 is too short.")
        return value

    def validate_city(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError("City is required.")
        if len(value) < 2:
            raise serializers.ValidationError("City name is invalid.")
        return value

    def validate_state(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError("State is required.")
        if len(value) < 2:
            raise serializers.ValidationError("State name is invalid.")
        return value

    def validate_pincode(self, value):
        value = value.strip()

        if not value:
            raise serializers.ValidationError("Pincode is required.")

        if not re.fullmatch(r"[1-9][0-9]{5}", value):
            raise serializers.ValidationError("Enter a valid 6 digit pincode.")

        return value

    def validate_country(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError("Country is required.")
        return value
