
from rest_framework.routers import DefaultRouter
from .views import (
    ProductViewSet,
    ProductUnitViewSet,
    SaleViewSet,
    ExpenseViewSet,
    CustomerViewSet,
)

router = DefaultRouter()

router.register('products', ProductViewSet, basename='products')
router.register('product-units', ProductUnitViewSet, basename='product-units')
router.register('sales', SaleViewSet, basename='sale')
router.register('expenses', ExpenseViewSet, basename='expense')
router.register('customers', CustomerViewSet, basename='customer')

urlpatterns = router.urls
