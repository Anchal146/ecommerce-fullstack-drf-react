from django.contrib import admin

from .models import Category, Product


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "slug", "is_active")
    list_filter = ("is_active",)
    search_fields = ("name", "slug")
    prepopulated_fields = {"slug": ("name",)}


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "name",
        "sku",
        "seller",
        "category",
        "price",
        "stock",
        "is_active",
    )
    list_filter = ("is_active", "category", "seller")
    search_fields = ("name", "sku", "seller__email")
    prepopulated_fields = {"slug": ("name",)}
