from django.urls import include, path
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView

from .views import (
    AdminOrdersView,
    AdminStatsView,
    CashierStatsView,
    CategoryAdminViewSet,
    KioskFeedbackView,
    KioskMenuView,
    KioskOrderCreateView,
    KioskOrderReceiptView,
    MeView,
    MenuAdminViewSet,
    OrderViewSet,
    StaffAdminViewSet,
    StaffRegisterView,
    StaffTokenView,
)

router = DefaultRouter()
router.register(r"orders", OrderViewSet, basename="order")
router.register(r"admin/staff", StaffAdminViewSet, basename="admin-staff")
router.register(r"admin/menu-items", MenuAdminViewSet, basename="admin-menu")
router.register(r"admin/categories", CategoryAdminViewSet, basename="admin-category")

urlpatterns = [
    path("auth/login/", StaffTokenView.as_view(), name="token_obtain"),
    path("auth/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
    path("auth/me/", MeView.as_view(), name="auth_me"),
    path("auth/register-staff/", StaffRegisterView.as_view(), name="register_staff"),
    path("kiosk/menu/", KioskMenuView.as_view(), name="kiosk_menu"),
    path("kiosk/orders/", KioskOrderCreateView.as_view(), name="kiosk_order_create"),
    path("kiosk/orders/<str:reference_code>/", KioskOrderReceiptView.as_view(), name="kiosk_order_receipt"),
    path("kiosk/orders/<str:reference_code>/feedback/", KioskFeedbackView.as_view(), name="kiosk_feedback"),
    path("admin/stats/", AdminStatsView.as_view(), name="admin_stats"),
    path("admin/all-orders/", AdminOrdersView.as_view(), name="admin_orders"),
    path("cashier/stats/", CashierStatsView.as_view(), name="cashier_stats"),
    path("", include(router.urls)),
]
