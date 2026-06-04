from rest_framework import serializers

from .models import Wishlist


class WishlistSerializer(serializers.ModelSerializer):
    product_id = serializers.IntegerField(source="product.id", read_only=True)
    product_name = serializers.CharField(source="product.name", read_only=True)
    product_sku = serializers.CharField(source="product.sku", read_only=True)
    product_price = serializers.DecimalField(
        source="product.price",
        max_digits=10,
        decimal_places=2,
        read_only=True,
    )
    product_stock = serializers.IntegerField(source="product.stock", read_only=True)
    product_image_url = serializers.CharField(source="product.image_url", read_only=True)
    category_name = serializers.CharField(source="product.category.name", read_only=True)

    class Meta:
        model = Wishlist
        fields = (
            "id",
            "product_id",
            "product_name",
            "product_sku",
            "product_price",
            "product_stock",
            "product_image_url",
            "category_name",
            "created_at",
        )
