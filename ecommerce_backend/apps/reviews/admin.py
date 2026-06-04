from django.contrib import admin

from .models import ProductReview


@admin.register(ProductReview)
class ProductReviewAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "product",
        "user",
        "rating",
        "is_active",
        "created_at",
    )
    list_filter = ("rating", "is_active", "created_at")
    search_fields = ("product__name", "product__sku", "user__email", "comment")
    readonly_fields = ("created_at", "updated_at")
