import secrets
import string
from decimal import Decimal

from django.contrib.auth.models import AbstractUser
from django.db import models
from django.utils import timezone


class User(AbstractUser):
    """Staff users: login with unique employee_id + password."""

    class Role(models.TextChoices):
        ADMIN = "admin", "Admin"
        CASHIER = "cashier", "Cashier"
        KITCHEN = "kitchen", "Kitchen"

    employee_id = models.CharField(max_length=32, unique=True, db_index=True)
    full_name = models.CharField(max_length=120)
    role = models.CharField(max_length=20, choices=Role.choices)

    USERNAME_FIELD = "employee_id"
    REQUIRED_FIELDS: list[str] = []

    def save(self, *args, **kwargs):
        if not self.username or self.username == self.employee_id:
            self.username = self.employee_id
        super().save(*args, **kwargs)


class StaffDailyPresence(models.Model):
    """One row per staff member per calendar day (first login / on duty)."""

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="daily_presence")
    date = models.DateField(db_index=True)
    first_seen_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("user", "date")
        ordering = ["-date", "user__employee_id"]


class Category(models.Model):
    name = models.CharField(max_length=80)
    slug = models.SlugField(max_length=80, unique=True)
    display_order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["display_order", "name"]
        verbose_name_plural = "Categories"

    def __str__(self):
        return self.name


class MenuItem(models.Model):
    name = models.CharField(max_length=160)
    description = models.TextField(blank=True)
    category = models.ForeignKey(
        Category, on_delete=models.SET_NULL, null=True, related_name="items"
    )
    price = models.DecimalField(max_digits=10, decimal_places=2)
    is_available = models.BooleanField(default=True)
    display_order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["display_order", "name"]

    def __str__(self):
        return self.name


class Order(models.Model):
    class PaymentStatus(models.TextChoices):
        PENDING = "pending", "Awaiting payment"
        PAID = "paid", "Paid"
        CANCELLED = "cancelled", "Cancelled"

    class KitchenStage(models.TextChoices):
        NONE = "none", "Not in kitchen"
        QUEUED = "queued", "Queued"
        PREPARING = "preparing", "Preparing"
        READY = "ready", "Ready to serve"
        COMPLETED = "completed", "Completed"

    reference_code = models.CharField(max_length=4, unique=True, db_index=True)
    customer_note = models.TextField(blank=True)
    subtotal = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal("0"))
    total_amount = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal("0"))
    payment_status = models.CharField(
        max_length=20, choices=PaymentStatus.choices, default=PaymentStatus.PENDING
    )
    payment_method = models.CharField(max_length=20, default="cash")
    kitchen_stage = models.CharField(
        max_length=20,
        choices=KitchenStage.choices,
        default=KitchenStage.NONE,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    paid_at = models.DateTimeField(null=True, blank=True)
    paid_by = models.ForeignKey(
        User,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="orders_marked_paid",
    )
    has_rated = models.BooleanField(default=False)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.reference_code} ({self.payment_status})"


class OrderItem(models.Model):
    class MealStatus(models.TextChoices):
        PREPARING = "preparing", "Preparing"
        READY = "ready", "Ready"

    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="items")
    menu_item = models.ForeignKey(MenuItem, on_delete=models.PROTECT)
    quantity = models.PositiveIntegerField(default=1)
    unit_price = models.DecimalField(max_digits=10, decimal_places=2)
    line_note = models.CharField(max_length=255, blank=True)
    meal_status = models.CharField(
        max_length=20,
        choices=MealStatus.choices,
        default=MealStatus.PREPARING,
    )

    @property
    def line_subtotal(self) -> Decimal:
        return Decimal(self.quantity) * self.unit_price


class OrderFeedback(models.Model):
    order = models.OneToOneField(Order, on_delete=models.CASCADE, related_name="feedback")
    rating = models.PositiveSmallIntegerField()
    comment = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)


def generate_reference_code() -> str:
    alphabet = string.ascii_uppercase + string.digits
    return "".join(secrets.choice(alphabet) for _ in range(4))
