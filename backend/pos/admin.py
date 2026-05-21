from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin

from .models import Category, MenuItem, Order, OrderFeedback, OrderItem, StaffDailyPresence, User


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    ordering = ("employee_id",)
    list_display = ("employee_id", "full_name", "role", "is_active", "is_staff")
    fieldsets = (
        (None, {"fields": ("employee_id", "password")}),
        ("Profile", {"fields": ("full_name", "role", "email")}),
        ("Permissions", {"fields": ("is_active", "is_staff", "is_superuser", "groups", "user_permissions")}),
    )
    add_fieldsets = (
        (None, {"classes": ("wide",), "fields": ("employee_id", "full_name", "role", "password1", "password2")}),
    )
    search_fields = ("employee_id", "full_name")
    filter_horizontal = ("groups", "user_permissions")


admin.site.register(Category)
admin.site.register(MenuItem)
admin.site.register(Order)
admin.site.register(OrderItem)
admin.site.register(OrderFeedback)
admin.site.register(StaffDailyPresence)
