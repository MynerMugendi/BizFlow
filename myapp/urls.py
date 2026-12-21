
from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import (
    ProductViewSet,
    ProductUnitViewSet,
    SaleViewSet,
    ExpenseViewSet,
    CustomerViewSet,
    business_settings,
    initiate_mpesa_payment,
    mpesa_callback,
    mpesa_payment_status,
)


router = DefaultRouter()

router.register(
    "products",
    ProductViewSet,
    basename="products"
)

router.register(
    "product-units",
    ProductUnitViewSet,
    basename="product-units"
)

router.register(
    "sales",
    SaleViewSet,
    basename="sale"
)

router.register(
    "expenses",
    ExpenseViewSet,
    basename="expense"
)

router.register(
    "customers",
    CustomerViewSet,
    basename="customer"
)


urlpatterns = [
    path(
        "settings/",
        business_settings,
        name="business-settings"
    ),

    path(
        "mpesa/initiate/",
        initiate_mpesa_payment,
        name="mpesa-initiate"
    ),

    path(
        "payments/callback/",
        mpesa_callback,
        name="mpesa-callback"
    ),

    path(
        "mpesa/status/",
        mpesa_payment_status,
        name="mpesa-status"
    ),
] + router.urls
