from rest_framework import serializers

from .models import Coupon


class CouponSerializer(serializers.ModelSerializer):
    class Meta:
        model = Coupon
        fields = "__all__"

    def validate_discount_percent(self, value):
        if value < 0 or value > 100:
            raise serializers.ValidationError(
                "Discount percent must be between 0 and 100."
            )
        return value
