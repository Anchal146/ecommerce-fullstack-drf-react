from rest_framework import serializers

from .models import Order, OrderItem, OrderStatusHistory


class OrderItemSerializer(serializers.ModelSerializer):
    subtotal = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)

    class Meta:
        model = OrderItem
        fields = (
            "id",
            "product",
            "product_name",
            "price",
            "quantity",
            "subtotal",
        )


class OrderStatusHistorySerializer(serializers.ModelSerializer):
    changed_by_email = serializers.CharField(source="changed_by.email", read_only=True)

    class Meta:
        model = OrderStatusHistory
        fields = (
            "id",
            "old_status",
            "new_status",
            "changed_by_email",
            "note",
            "created_at",
        )


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    status_history = OrderStatusHistorySerializer(many=True, read_only=True)
    status_display = serializers.CharField(source="get_status_display", read_only=True)

    class Meta:
        model = Order
        fields = (
            "id",
            "user",
            "status",
            "status_display",
            "total_amount",
            "discount_amount",
            "final_amount",
            "coupon_code",
            "shipping_address",
            "status_note",
            "delivered_at",
            "cancelled_at",
            "returned_at",
            "refunded_at",
            "items",
            "status_history",
            "created_at",
            "updated_at",
        )
        read_only_fields = (
            "id",
            "user",
            "status",
            "status_display",
            "total_amount",
            "discount_amount",
            "final_amount",
            "coupon_code",
            "shipping_address",
            "status_note",
            "delivered_at",
            "cancelled_at",
            "returned_at",
            "refunded_at",
            "items",
            "status_history",
            "created_at",
            "updated_at",
        )
