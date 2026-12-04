from rest_framework.routers import DefaultRouter
from .views import ProductViewSet, SaleViewSet, ExpenseViewSet, profit_report
from django.urls import path

router = DefaultRouter()

router.register('products', ProductViewSet, basename='products')
router.register('sales', SaleViewSet, basename='sale')
router.register('expenses', ExpenseViewSet, basename='expense')

urlpatterns = router.urls