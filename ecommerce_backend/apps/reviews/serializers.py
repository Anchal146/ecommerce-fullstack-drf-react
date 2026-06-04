from rest_framework import serializers

from .models import ProductReview


class ProductReviewSerializer(serializers.ModelSerializer):
    user_email = serializers.CharField(source="user.email", read_only=True)
    user_name = serializers.SerializerMethodField()
    product_name = serializers.CharField(source="product.name", read_only=True)

    class Meta:
        model = ProductReview
        fields = (
            "id",
            "product",
            "product_name",
            "user",
            "user_email",
            "user_name",
            "rating",
            "comment",
            "is_active",
            "created_at",
            "updated_at",
        )
        read_only_fields = (
            "id",
            "product",
            "product_name",
            "user",
            "user_email",
            "user_name",
            "is_active",
            "created_at",
            "updated_at",
        )

    def get_user_name(self, obj):
        return obj.user.full_name or obj.user.username or obj.user.email

    def validate_rating(self, value):
        if value < 1 or value > 5:
            raise serializers.ValidationError("Rating must be between 1 and 5.")
        return value

    def validate_comment(self, value):
        value = value.strip()
        if value and len(value) < 5:
            raise serializers.ValidationError("Comment must be at least 5 characters.")
        return value
