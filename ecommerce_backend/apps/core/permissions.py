from rest_framework import permissions


def is_admin(user):
    return bool(
        user
        and user.is_authenticated
        and (
            user.is_staff
            or user.is_superuser
            or getattr(user, "role", None) == "ADMIN"
        )
    )


def is_seller(user):
    return bool(
        user
        and user.is_authenticated
        and getattr(user, "role", None) == "SELLER"
    )


def is_customer(user):
    return bool(
        user
        and user.is_authenticated
        and getattr(user, "role", None) == "CUSTOMER"
    )


def is_support(user):
    return bool(
        user
        and user.is_authenticated
        and getattr(user, "role", None) == "SUPPORT_AGENT"
    )


class IsAdminUserOnly(permissions.BasePermission):
    def has_permission(self, request, view):
        return is_admin(request.user)


class IsSellerUserOnly(permissions.BasePermission):
    def has_permission(self, request, view):
        return is_seller(request.user)


class IsCustomerUserOnly(permissions.BasePermission):
    def has_permission(self, request, view):
        return is_customer(request.user)


class IsSupportOrAdmin(permissions.BasePermission):
    def has_permission(self, request, view):
        return is_support(request.user) or is_admin(request.user)


class IsAdminOrSellerOrReadOnly(permissions.BasePermission):
    """
    GET access: public
    Create/update/delete: Admin or Seller only
    """

    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return True

        return is_admin(request.user) or is_seller(request.user)


class IsOwnerSellerOrAdmin(permissions.BasePermission):
    """
    Product object level:
    Admin can manage all products.
    Seller can manage only own products.
    """

    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True

        if is_admin(request.user):
            return True

        if is_seller(request.user):
            return obj.seller_id == request.user.id

        return False
