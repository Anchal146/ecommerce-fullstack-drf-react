from django.core.cache import cache
from rest_framework import filters, permissions, viewsets
from rest_framework.response import Response

from apps.core.permissions import (
    IsAdminOrSellerOrReadOnly,
    IsOwnerSellerOrAdmin,
    is_admin,
    is_seller,
)

from .cache_utils import product_cache_key
from .models import Category, Product
from .serializers import CategorySerializer, ProductSerializer


CACHE_TIMEOUT = 60 * 5  # 5 minutes


class CategoryViewSet(viewsets.ModelViewSet):
    queryset = Category.objects.filter(is_active=True)
    serializer_class = CategorySerializer
    permission_classes = [IsAdminOrSellerOrReadOnly]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["name", "slug"]
    ordering_fields = ["name", "id"]

    def list(self, request, *args, **kwargs):
        cache_key = product_cache_key("category_list", request.get_full_path())
        cached_data = cache.get(cache_key)

        if cached_data is not None:
            return Response(cached_data)

        response = super().list(request, *args, **kwargs)
        cache.set(cache_key, response.data, CACHE_TIMEOUT)
        return response

    def retrieve(self, request, *args, **kwargs):
        cache_key = product_cache_key("category_detail", request.get_full_path())
        cached_data = cache.get(cache_key)

        if cached_data is not None:
            return Response(cached_data)

        response = super().retrieve(request, *args, **kwargs)
        cache.set(cache_key, response.data, CACHE_TIMEOUT)
        return response


class ProductViewSet(viewsets.ModelViewSet):
    serializer_class = ProductSerializer
    permission_classes = [IsAdminOrSellerOrReadOnly, IsOwnerSellerOrAdmin]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["name", "sku", "description", "category__name"]
    ordering_fields = ["price", "stock", "created_at"]

    def get_queryset(self):
        queryset = Product.objects.filter(is_active=True).select_related(
            "category",
            "seller",
        ).prefetch_related("reviews")

        mine = self.request.query_params.get("mine")

        if mine == "true":
            if is_admin(self.request.user):
                return queryset
            if is_seller(self.request.user):
                return queryset.filter(seller=self.request.user)
            return queryset.none()

        if self.request.method not in permissions.SAFE_METHODS:
            if is_seller(self.request.user):
                return queryset.filter(seller=self.request.user)

        return queryset

    def list(self, request, *args, **kwargs):
        # Seller private product list should not be cached globally.
        if request.query_params.get("mine") == "true":
            return super().list(request, *args, **kwargs)

        cache_key = product_cache_key("product_list", request.get_full_path())
        cached_data = cache.get(cache_key)

        if cached_data is not None:
            return Response(cached_data)

        response = super().list(request, *args, **kwargs)
        cache.set(cache_key, response.data, CACHE_TIMEOUT)
        return response

    def retrieve(self, request, *args, **kwargs):
        cache_key = product_cache_key("product_detail", request.get_full_path())
        cached_data = cache.get(cache_key)

        if cached_data is not None:
            return Response(cached_data)

        response = super().retrieve(request, *args, **kwargs)
        cache.set(cache_key, response.data, CACHE_TIMEOUT)
        return response

    def perform_create(self, serializer):
        serializer.save(seller=self.request.user)
