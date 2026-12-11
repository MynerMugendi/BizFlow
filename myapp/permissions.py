
from rest_framework.permissions import BasePermission

from .models import BusinessMembership


class IsActiveBusinessMember(BasePermission):
    """
    Allows access only to authenticated users who have an active
    membership in an active business.

    Currently supported roles:
    - OWNER
    - MANAGER

    CASHIER access will be implemented when the role is needed.
    """

    message = "You do not have permission to access this business."

    allowed_roles = [
        BusinessMembership.Role.OWNER,
        BusinessMembership.Role.MANAGER,
    ]

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False

        return BusinessMembership.objects.filter(
            user=request.user,
            is_active=True,
            business__is_active=True,
            role__in=self.allowed_roles,
        ).exists()

    def has_object_permission(self, request, view, obj):
        business = getattr(obj, "business", None)

        # ProductUnit belongs to a business through its product.
        if business is None and hasattr(obj, "product"):
            business = obj.product.business

        # SaleItem belongs to a business through its sale.
        if business is None and hasattr(obj, "sale"):
            business = obj.sale.business

        if business is None:
            return False

        return BusinessMembership.objects.filter(
            user=request.user,
            business=business,
            is_active=True,
            business__is_active=True,
            role__in=self.allowed_roles,
        ).exists()
