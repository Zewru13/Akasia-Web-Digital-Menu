from datetime import date

from django.db.models import Count, Sum
from django.db.models.deletion import ProtectedError
from django.utils import timezone
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenObtainPairView

from .models import Category, MenuItem, Order, OrderFeedback, StaffDailyPresence, User
from .serializers import (
    CategorySerializer,
    FeedbackSerializer,
    KioskOrderCreateSerializer,
    MenuItemSerializer,
    OrderSerializer,
    OrderUpdateItemsSerializer,
    StaffCreateSerializer,
    UserSerializer,
)


def record_presence(user: User) -> None:
    today = timezone.localdate()
    StaffDailyPresence.objects.get_or_create(user=user, date=today)


class IsAdmin(permissions.BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.role == User.Role.ADMIN)


class IsCashierOrAdmin(permissions.BasePermission):
    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        return request.user.role in (User.Role.ADMIN, User.Role.CASHIER)


class IsKitchenOrAdmin(permissions.BasePermission):
    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        return request.user.role in (User.Role.ADMIN, User.Role.KITCHEN)



class StaffTokenView(TokenObtainPairView):
    def post(self, request, *args, **kwargs):
        res = super().post(request, *args, **kwargs)
        if res.status_code == 200:
            try:
                u = User.objects.get(employee_id=request.data.get("employee_id", "").strip())
                record_presence(u)
            except User.DoesNotExist:
                pass
        return res


class MeView(APIView):
    def get(self, request):
        return Response({"success": True, "user": UserSerializer(request.user).data})

    def patch(self, request):
        if not request.user or not request.user.is_authenticated:
            return Response(
                {"success": False, "message": "Not authenticated"},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        
        user = request.user
        full_name = request.data.get("full_name", "").strip()
        password = request.data.get("password", "").strip()
        
        if full_name:
            user.full_name = full_name
        
        if password:
            user.set_password(password)
        
        user.save()
        return Response({"success": True, "user": UserSerializer(user).data})


class StaffRegisterView(APIView):
    permission_classes = [IsAdmin]

    def post(self, request):
        ser = StaffCreateSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        user = ser.save()
        return Response({"success": True, "user": UserSerializer(user).data}, status=status.HTTP_201_CREATED)


class StaffAdminViewSet(viewsets.ModelViewSet):
    queryset = User.objects.all().order_by("role", "full_name", "employee_id")
    serializer_class = UserSerializer
    permission_classes = [IsAdmin]

    def destroy(self, request, *args, **kwargs):
        user = self.get_object()
        if user.id == request.user.id:
            return Response(
                {"success": False, "message": "You cannot remove your own active admin account."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        user.delete()
        return Response({"success": True}, status=status.HTTP_200_OK)


class KioskMenuView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        q = (request.query_params.get("search") or "").strip()
        cat_slug = (request.query_params.get("category") or "").strip()
        items = MenuItem.objects.select_related("category").filter(
            is_available=True,
            category__is_active=True,
        )
        if cat_slug:
            items = items.filter(category__slug=cat_slug)
        if q:
            from django.db.models import Q

            items = items.filter(Q(name__icontains=q) | Q(description__icontains=q))
        cats = Category.objects.filter(is_active=True)
        return Response(
            {
                "success": True,
                "categories": CategorySerializer(cats, many=True).data,
                "items": MenuItemSerializer(items, many=True).data,
            }
        )


class KioskOrderCreateView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        ser = KioskOrderCreateSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        order = ser.save()
        return Response({"success": True, "data": OrderSerializer(order).data}, status=status.HTTP_201_CREATED)


class KioskOrderReceiptView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request, reference_code):
        ref = reference_code.strip().upper()
        try:
            order = Order.objects.prefetch_related("items__menu_item").get(reference_code=ref)
        except Order.DoesNotExist:
            return Response({"success": False, "message": "Order not found"}, status=404)
        return Response({"success": True, "data": OrderSerializer(order).data})


class KioskFeedbackView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request, reference_code):
        ref = reference_code.strip().upper()
        try:
            order = Order.objects.get(reference_code=ref)
        except Order.DoesNotExist:
            return Response({"success": False, "message": "Order not found"}, status=404)

        if order.payment_status != Order.PaymentStatus.PAID:
            return Response(
                {"success": False, "message": "Order must be paid before rating."},
                status=400,
            )

        if OrderFeedback.objects.filter(order=order).exists():
            return Response(
                {"success": False, "message": "You have already rated this order."},
                status=400,
            )

        ser = FeedbackSerializer(data=request.data)
        ser.is_valid(raise_exception=True)

        OrderFeedback.objects.create(
            order=order,
            rating=ser.validated_data["rating"],
            comment=ser.validated_data.get("comment", ""),
        )
        # Mark order as rated
        order.has_rated = True
        order.save(update_fields=["has_rated"])
        return Response({"success": True})


class OrderViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = OrderSerializer
    lookup_field = "pk"

    def get_permissions(self):
        if self.action in ("list",):
            return [IsAdmin()]
        if self.action in ("retrieve",):
            return [permissions.IsAuthenticated()]
        if self.action in ("pending_payment", "lookup"):
            return [permissions.IsAuthenticated()]
        if self.action in ("items", "mark_paid"):
            return [IsCashierOrAdmin()]
        if self.action in (
            "kitchen_queue",
            "kitchen_preparing",
            "kitchen_ready",
            "kitchen_completed",
        ):
            return [IsKitchenOrAdmin()]
        return super().get_permissions()

    def list(self, request, *args, **kwargs):
        return super().list(request, *args, **kwargs)

    def get_queryset(self):
        return Order.objects.prefetch_related("items__menu_item").all()

    @action(detail=False, methods=["get"])
    def pending_payment(self, request):
        qs = (
            self.get_queryset()
            .filter(payment_status=Order.PaymentStatus.PENDING)
            .order_by("created_at")
        )
        return Response({"success": True, "data": OrderSerializer(qs, many=True).data})

    @action(detail=False, methods=["get"], url_path=r"lookup/(?P<reference_code>[^/]+)")
    def lookup(self, request, reference_code=None):
        ref = (reference_code or "").strip().upper()
        try:
            o = self.get_queryset().get(reference_code=ref)
        except Order.DoesNotExist:
            return Response({"success": False, "message": "Order not found"}, status=404)
        return Response({"success": True, "data": OrderSerializer(o).data})

    @action(detail=True, methods=["patch"])
    def items(self, request, pk=None):
        order = self.get_object()
        ser = OrderUpdateItemsSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        ser.update(order, ser.validated_data)
        order.refresh_from_db()
        return Response({"success": True, "data": OrderSerializer(order).data})

    @action(detail=True, methods=["post"])
    def mark_paid(self, request, pk=None):
        order = self.get_object()
        if order.payment_status != Order.PaymentStatus.PENDING:
            return Response(
                {"success": False, "message": "Order is not awaiting payment."},
                status=400,
            )
        order.payment_status = Order.PaymentStatus.PAID
        order.payment_method = "cash"
        order.paid_at = timezone.now()
        order.paid_by = request.user
        order.kitchen_stage = Order.KitchenStage.QUEUED
        order.save(
            update_fields=[
                "payment_status",
                "payment_method",
                "paid_at",
                "paid_by",
                "kitchen_stage",
                "updated_at",
            ]
        )
        return Response({"success": True, "data": OrderSerializer(order).data})

    @action(detail=False, methods=["get"])
    def kitchen_queue(self, request):
        qs = (
            self.get_queryset()
            .filter(
                payment_status=Order.PaymentStatus.PAID,
            )
            .exclude(kitchen_stage=Order.KitchenStage.COMPLETED)
            .order_by("paid_at", "created_at")
        )
        return Response({"success": True, "data": OrderSerializer(qs, many=True).data})

    @action(detail=True, methods=["post"])
    def kitchen_preparing(self, request, pk=None):
        order = self.get_object()
        if order.payment_status != Order.PaymentStatus.PAID:
            return Response({"success": False, "message": "Order not paid."}, status=400)
        if order.kitchen_stage != Order.KitchenStage.QUEUED:
            return Response({"success": False, "message": "Invalid kitchen state."}, status=400)
        order.kitchen_stage = Order.KitchenStage.PREPARING
        order.save(update_fields=["kitchen_stage", "updated_at"])
        return Response({"success": True, "data": OrderSerializer(order).data})

    @action(detail=True, methods=["post"])
    def kitchen_ready(self, request, pk=None):
        order = self.get_object()
        if order.kitchen_stage != Order.KitchenStage.PREPARING:
            return Response({"success": False, "message": "Invalid kitchen state."}, status=400)
        order.kitchen_stage = Order.KitchenStage.READY
        order.save(update_fields=["kitchen_stage", "updated_at"])
        return Response({"success": True, "data": OrderSerializer(order).data})

    @action(detail=True, methods=["post"])
    def kitchen_completed(self, request, pk=None):
        order = self.get_object()
        if order.kitchen_stage != Order.KitchenStage.READY:
            return Response({"success": False, "message": "Mark ready to serve first."}, status=400)
        order.kitchen_stage = Order.KitchenStage.COMPLETED
        order.save(update_fields=["kitchen_stage", "updated_at"])
        return Response({"success": True, "data": OrderSerializer(order).data})


class MenuAdminViewSet(viewsets.ModelViewSet):
    queryset = MenuItem.objects.select_related("category").all()
    serializer_class = MenuItemSerializer
    permission_classes = [IsAdmin]

    def destroy(self, request, *args, **kwargs):
        item = self.get_object()
        try:
            item.delete()
            return Response({"success": True}, status=status.HTTP_200_OK)
        except ProtectedError:
            item.is_available = False
            item.save(update_fields=["is_available", "updated_at"])
            return Response(
                {
                    "success": True,
                    "message": "Item has existing order history, so it was marked Not Available instead.",
                    "data": MenuItemSerializer(item).data,
                },
                status=status.HTTP_200_OK,
            )


class CategoryAdminViewSet(viewsets.ModelViewSet):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    permission_classes = [IsAdmin]


class AdminStatsView(APIView):
    permission_classes = [IsAdmin]

    def get(self, request):
        today = timezone.localdate()
        presence = StaffDailyPresence.objects.filter(date=today).select_related("user")
        on_duty = [
            {
                "employee_id": p.user.employee_id,
                "full_name": p.user.full_name,
                "role": p.user.role,
                "first_seen_at": p.first_seen_at,
            }
            for p in presence
        ]
        paid_today = Order.objects.filter(payment_status=Order.PaymentStatus.PAID, paid_at__date=today)
        cashier_rows = (
            paid_today.filter(paid_by__isnull=False)
            .values("paid_by__employee_id", "paid_by__full_name")
            .annotate(order_count=Count("id"), sales_total=Sum("total_amount"))
        )
        return Response(
            {
                "success": True,
                "date": today.isoformat(),
                "on_duty_today": on_duty,
                "cashier_sales_today": list(cashier_rows),
                "orders_today_total": paid_today.count(),
            }
        )


class AdminOrdersView(APIView):
    permission_classes = [IsAdmin]

    def get(self, request):
        limit = int(request.query_params.get("limit") or 100)
        qs = Order.objects.prefetch_related("items__menu_item").order_by("-created_at")[:limit]
        return Response({"success": True, "data": OrderSerializer(qs, many=True).data})


class CashierStatsView(APIView):
    permission_classes = [IsCashierOrAdmin]

    def get(self, request):
        today = timezone.localdate()
        if request.user.role == User.Role.CASHIER:
            # Cashier sees only their own sales
            paid_today = Order.objects.filter(
                payment_status=Order.PaymentStatus.PAID,
                paid_at__date=today,
                paid_by=request.user,
            )
        else:
            # Admin sees all sales
            paid_today = Order.objects.filter(
                payment_status=Order.PaymentStatus.PAID,
                paid_at__date=today,
            )
        
        orders_data = OrderSerializer(paid_today, many=True).data
        total_sales = sum(float(o.get("total_amount", 0)) for o in orders_data)
        
        return Response(
            {
                "success": True,
                "date": today.isoformat(),
                "cashier_name": request.user.full_name,
                "cashier_id": request.user.employee_id,
                "order_count": len(orders_data),
                "total_sales": total_sales,
                "orders": orders_data,
            }
        )
