from decimal import Decimal

from django.contrib.auth import get_user_model
from django.db import transaction
from rest_framework import serializers

from .models import Category, MenuItem, Order, OrderFeedback, OrderItem, generate_reference_code

User = get_user_model()


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ("id", "employee_id", "full_name", "role", "is_active")


class StaffCreateSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=4)

    class Meta:
        model = User
        fields = ("employee_id", "full_name", "role", "password")

    def create(self, validated_data):
        pwd = validated_data.pop("password")
        user = User(**validated_data)
        user.set_password(pwd)
        user.save()
        return user


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ("id", "name", "slug", "display_order", "is_active")


class MenuItemSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True)
    category_slug = serializers.CharField(source="category.slug", read_only=True)

    class Meta:
        model = MenuItem
        fields = (
            "id",
            "name",
            "description",
            "category",
            "category_name",
            "category_slug",
            "price",
            "is_available",
            "display_order",
        )


class OrderItemReadSerializer(serializers.ModelSerializer):
    menu_item_name = serializers.CharField(source="menu_item.name", read_only=True)

    class Meta:
        model = OrderItem
        fields = (
            "id",
            "menu_item",
            "menu_item_name",
            "quantity",
            "unit_price",
            "line_note",
            "meal_status",
        )


class OrderItemWriteSerializer(serializers.Serializer):
    menu_item = serializers.PrimaryKeyRelatedField(queryset=MenuItem.objects.all())
    quantity = serializers.IntegerField(min_value=1)
    line_note = serializers.CharField(allow_blank=True, default="")


class KioskOrderItemWriteSerializer(serializers.Serializer):
    menu_item = serializers.PrimaryKeyRelatedField(queryset=MenuItem.objects.filter(is_available=True))
    quantity = serializers.IntegerField(min_value=1)
    line_note = serializers.CharField(allow_blank=True, default="")


def order_totals(order: Order) -> None:
    sub = sum((i.line_subtotal for i in order.items.all()), Decimal("0"))
    order.subtotal = sub
    order.total_amount = sub
    order.save(update_fields=["subtotal", "total_amount", "updated_at"])


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemReadSerializer(many=True, read_only=True)
    paid_by_name = serializers.CharField(source="paid_by.full_name", read_only=True)

    class Meta:
        model = Order
        fields = (
            "id",
            "reference_code",
            "customer_note",
            "subtotal",
            "total_amount",
            "payment_status",
            "payment_method",
            "kitchen_stage",
            "items",
            "created_at",
            "updated_at",
            "paid_at",
            "paid_by",
            "paid_by_name",
            "has_rated",
        )


class KioskOrderCreateSerializer(serializers.Serializer):
    customer_note = serializers.CharField(allow_blank=True, default="")
    items = KioskOrderItemWriteSerializer(many=True)

    def validate_items(self, value):
        if not value:
            raise serializers.ValidationError("At least one item is required.")
        return value

    @transaction.atomic
    def create(self, validated_data):
        for _ in range(50):
            ref = generate_reference_code()
            if not Order.objects.filter(reference_code=ref).exists():
                break
        else:
            raise serializers.ValidationError("Could not allocate reference code.")

        order = Order.objects.create(
            reference_code=ref,
            customer_note=validated_data.get("customer_note", ""),
        )
        for row in validated_data["items"]:
            mi = row["menu_item"]
            OrderItem.objects.create(
                order=order,
                menu_item=mi,
                quantity=row["quantity"],
                unit_price=mi.price,
                line_note=row.get("line_note") or "",
            )
        order_totals(order)
        order.refresh_from_db()
        return order


class OrderUpdateItemsSerializer(serializers.Serializer):
    customer_note = serializers.CharField(required=False, allow_blank=True)
    items = OrderItemWriteSerializer(many=True)

    def validate_items(self, value):
        if not value:
            raise serializers.ValidationError("At least one line item is required.")
        return value

    @transaction.atomic
    def update(self, instance: Order, validated_data):
        if instance.payment_status != Order.PaymentStatus.PENDING:
            raise serializers.ValidationError("Only unpaid orders can be edited.")
        if "customer_note" in validated_data:
            instance.customer_note = validated_data["customer_note"]
            instance.save(update_fields=["customer_note", "updated_at"])
        instance.items.all().delete()
        for row in validated_data["items"]:
            mi = row["menu_item"]
            OrderItem.objects.create(
                order=instance,
                menu_item=mi,
                quantity=row["quantity"],
                unit_price=mi.price,
                line_note=row.get("line_note") or "",
            )
        order_totals(instance)
        instance.refresh_from_db()
        return instance


class FeedbackSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderFeedback
        fields = ("rating", "comment")

    def validate_rating(self, v):
        if v < 1 or v > 5:
            raise serializers.ValidationError("Rating must be 1–5.")
        return v
