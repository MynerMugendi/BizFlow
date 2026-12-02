from rest_framework.routers import DefaultRouter
from .views import ProductViewSet, SaleViewSet

router = DefaultRouter()

router.register('products', ProductViewSet, basename='products')
router.register('sales', SaleViewSet, basename='sale')

urlpatterns = router.urls