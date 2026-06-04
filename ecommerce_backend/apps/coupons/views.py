from rest_framework import filters, viewsets

from apps.core.permissions import IsAdminOrSellerOrReadOnly

from .models import Coupon
from .serializers import CouponSerializer


class CouponViewSet(viewsets.ModelViewSet):
    queryset = Coupon.objects.all()
    serializer_class = CouponSerializer
    permission_classes = [IsAdminOrSellerOrReadOnly]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["code"]
    ordering_fields = ["id", "code", "discount_percent", "valid_from", "valid_to"]
