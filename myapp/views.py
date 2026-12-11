
from decimal import Decimal

from django.db.models import Sum, F, DecimalField
from django.db.models.functions import Coalesce

from rest_framework import viewsets
from rest_framework.decorators import api_view, permission_classes
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response

from .models import (
    BusinessMembership,
    Product,
    ProductUnit,
    Sale,
    SaleItem,
    Expense,
    Customer,
)

from .serializers import (
    ProductSerializer,
    ProductUnitSerializer,
    SaleSerializer,
    ExpenseSerializer,
    CustomerSerializer,
)

from .permissions import IsActiveBusinessMember


def get_user_business(user):
    """
    Return the active business associated with the user's
    active OWNER or MANAGER membership.
    """

    membership = BusinessMembership.objects.filter(
        user=user,
        is_active=True,
        business__is_active=True,
        role__in=[
            BusinessMembership.Role.OWNER,
            BusinessMembership.Role.MANAGER,
        ],
    ).select_related("business").first()

    if membership is None:
        return None

    return membership.business


def require_user_business(user):
    business = get_user_business(user)

    if business is None:
        raise PermissionDenied(
            "You do not have access to an active business."
        )

    return business


@api_view(["GET"])
@permission_classes([IsActiveBusinessMember])
def profit_report(request):
    business = require_user_business(request.user)

    total_revenue = Sale.objects.filter(
        business=business
    ).aggregate(
        total=Coalesce(
            Sum("total_amount"),
            Decimal("0.00"),
            output_field=DecimalField(max_digits=12, decimal_places=2),
        )
    )["total"]

    total_cost = SaleItem.objects.filter(
        sale__business=business
    ).aggregate(
        total=Coalesce(
            Sum(
                F("quantity") * F("buying_price"),
                output_field=DecimalField(max_digits=14, decimal_places=2),
            ),
            Decimal("0.00"),
            output_field=DecimalField(max_digits=14, decimal_places=2),
        )
    )["total"]

    total_expenses = Expense.objects.filter(
        business=business
    ).aggregate(
        total=Coalesce(
            Sum("amount"),
            Decimal("0.00"),
            output_field=DecimalField(max_digits=12, decimal_places=2),
        )
    )["total"]

    gross_profit = total_revenue - total_cost
    net_profit = gross_profit - total_expenses

    return Response({
        "total_revenue": total_revenue,
        "cost_of_goods_sold": total_cost,
        "gross_profit": gross_profit,
        "total_expenses": total_expenses,
        "net_profit": net_profit,
    })


class ProductViewSet(viewsets.ModelViewSet):
    serializer_class = ProductSerializer
    permission_classes = [IsActiveBusinessMember]

    def get_queryset(self):
        business = get_user_business(self.request.user)

        if business is None:
            return Product.objects.none()

        return Product.objects.filter(
            business=business
        ).prefetch_related("selling_options")

    def perform_create(self, serializer):
        business = require_user_business(self.request.user)
        serializer.save(business=business)

    def perform_update(self, serializer):
        business = require_user_business(self.request.user)
        serializer.save(business=business)


class ProductUnitViewSet(viewsets.ModelViewSet):
    serializer_class = ProductUnitSerializer
    permission_classes = [IsActiveBusinessMember]

    def get_queryset(self):
        business = get_user_business(self.request.user)

        if business is None:
            return ProductUnit.objects.none()

        return ProductUnit.objects.filter(
            product__business=business
        ).select_related("product")


class SaleViewSet(viewsets.ModelViewSet):
    serializer_class = SaleSerializer
    permission_classes = [IsActiveBusinessMember]

    def get_queryset(self):
        business = get_user_business(self.request.user)

        if business is None:
            return Sale.objects.none()

        return Sale.objects.filter(
            business=business
        ).prefetch_related("items", "items__product")

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context["business"] = require_user_business(self.request.user)
        context["user"] = self.request.user
        return context

    def perform_create(self, serializer):
        business = require_user_business(self.request.user)

        serializer.save(
            business=business,
            created_by=self.request.user,
        )


class ExpenseViewSet(viewsets.ModelViewSet):
    serializer_class = ExpenseSerializer
    permission_classes = [IsActiveBusinessMember]

    def get_queryset(self):
        business = get_user_business(self.request.user)

        if business is None:
            return Expense.objects.none()

        return Expense.objects.filter(
            business=business
        ).order_by("-date_recorded")

    def perform_create(self, serializer):
        business = require_user_business(self.request.user)
        serializer.save(business=business)

    def perform_update(self, serializer):
        business = require_user_business(self.request.user)
        serializer.save(business=business)


class CustomerViewSet(viewsets.ModelViewSet):
    serializer_class = CustomerSerializer
    permission_classes = [IsActiveBusinessMember]

    def get_queryset(self):
        business = get_user_business(self.request.user)

        if business is None:
            return Customer.objects.none()

        return Customer.objects.filter(
            business=business
        ).order_by("-date_added")

    def perform_create(self, serializer):
        business = require_user_business(self.request.user)
        serializer.save(business=business)

    def perform_update(self, serializer):
        business = require_user_business(self.request.user)
        serializer.save(business=business)
