from django.db.models import Avg
from rest_framework import serializers

from .models import Category, Product


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ("id", "name", "slug", "is_active")


class ProductSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True)
    seller_email = serializers.CharField(source="seller.email", read_only=True)
    seller_name = serializers.CharField(source="seller.full_name", read_only=True)
    average_rating = serializers.SerializerMethodField()
    review_count = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = (
            "id",
            "seller",
            "seller_email",
            "seller_name",
            "category",
            "category_name",
            "name",
            "slug",
            "sku",
            "description",
            "price",
            "stock",
            "image_url",
            "is_active",
            "average_rating",
            "review_count",
            "created_at",
            "updated_at",
        )
        read_only_fields = (
            "seller",
            "seller_email",
            "seller_name",
            "average_rating",
            "review_count",
            "created_at",
            "updated_at",
        )

    def get_average_rating(self, obj):
        avg = obj.reviews.filter(is_active=True).aggregate(avg=Avg("rating"))["avg"]
        return round(avg or 0, 1)

    def get_review_count(self, obj):
        return obj.reviews.filter(is_active=True).count()
