from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from django.contrib.auth.models import Group

from .models import Address, User


try:
    admin.site.unregister(Group)
except admin.sites.NotRegistered:
    pass


class AddressInline(admin.TabularInline):
    model = Address
    extra = 0
    fields = (
        "full_name",
        "phone",
        "city",
        "state",
        "pincode",
        "is_default",
    )


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display = (
        "id",
        "email",
        "username",
        "full_name",
        "role",
        "is_staff",
        "is_superuser",
        "is_active",
    )
    list_filter = ("role", "is_staff", "is_superuser", "is_active")
    search_fields = ("email", "username", "full_name")
    ordering = ("id",)
    inlines = [AddressInline]

    fieldsets = (
        ("Login Information", {
            "fields": ("email", "username", "password")
        }),
        ("Personal Information", {
            "fields": ("full_name", "first_name", "last_name")
        }),
        ("Role Based Access", {
            "fields": ("role",),
            "description": (
                "Select one role only. "
                "ADMIN has full access, SELLER can manage own products, "
                "CUSTOMER can use cart/order/payment, SUPPORT_AGENT can manage orders."
            ),
        }),
        ("System Flags", {
            "fields": ("is_active", "is_staff", "is_superuser")
        }),
        ("Important Dates", {
            "fields": ("last_login", "date_joined")
        }),
    )

    add_fieldsets = (
        ("Create User", {
            "classes": ("wide",),
            "fields": (
                "email",
                "username",
                "full_name",
                "role",
                "password1",
                "password2",
                "is_active",
            ),
        }),
    )

    readonly_fields = ("last_login", "date_joined")

    def save_model(self, request, obj, form, change):
        if obj.role == User.Role.ADMIN:
            obj.is_staff = True
            obj.is_superuser = True
            obj.is_active = True
        else:
            obj.is_superuser = False
            obj.is_staff = False
            obj.is_active = True

        super().save_model(request, obj, form, change)


@admin.register(Address)
class AddressAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "user",
        "full_name",
        "phone",
        "city",
        "state",
        "pincode",
        "is_default",
        "created_at",
    )
    list_filter = ("is_default", "city", "state")
    search_fields = (
        "user__email",
        "full_name",
        "phone",
        "city",
        "state",
        "pincode",
    )
