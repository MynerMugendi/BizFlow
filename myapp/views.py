from django.shortcuts import render
from rest_framework import viewsets

# Create your views here.
from rest_framework.decorators import api_view
from rest_framework.response import Response

from django.db.models import Sum, F, DecimalField, ExpressionWrapper
from django.db.models.functions import Coalesce
from rest_framework.decorators import api_view
from rest_framework.response import Response
from decimal import Decimal
from .models import Product, ProductUnit, Sale, SaleItem, Expense, Customer
from .serializers import (
     ProductSerializer,
     ProductUnitSerializer,
     SaleSerializer,
     ExpenseSerializer,
     CustomerSerializer,
)



@api_view(['GET'])
def profit_report(request):

    total_revenue = Sale.objects.aggregate(
        total=Coalesce(
            Sum('total_amount'),
            Decimal('0.00')
        )
    )['total']

    total_cost = SaleItem.objects.aggregate(
        total=Coalesce(
            Sum(
                F('quantity') * F('buying_price'),
                output_field=DecimalField()
            ),
            Decimal('0.00')
        )
    )['total']

    total_expenses = Expense.objects.aggregate(
        total=Coalesce(
            Sum('amount'),
            Decimal('0.00')
        )
    )['total']

    gross_profit = total_revenue - total_cost
    net_profit = gross_profit - total_expenses

    return Response({
        'total_revenue': total_revenue,
        'cost_of_goods_sold': total_cost,
        'gross_profit': gross_profit,
        'total_expenses': total_expenses,
        'net_profit': net_profit
    })

class ProductViewSet(viewsets.ModelViewSet):

    queryset = Product.objects.all()
    serializer_class = ProductSerializer

class ProductUnitViewSet(viewsets.ModelViewSet):
    queryset = ProductUnit.objects.select_related('product').all()
    serializer_class = ProductUnitSerializer


class SaleViewSet(viewsets.ModelViewSet):
    queryset = Sale.objects.all()
    serializer_class = SaleSerializer


class ExpenseViewSet(viewsets.ModelViewSet):

    queryset = Expense.objects.all().order_by('-date_recorded')

    serializer_class = ExpenseSerializer

class CustomerViewSet(viewsets.ModelViewSet):
    queryset = Customer.objects.all().order_by('-date_added')
    serializer_class = CustomerSerializer


# @api_view(['GET'])
# def home(request):
#     return Response({
#         'message': 'Welcome to BizFlow API',
#         'status': 'success',
#         'description': 'Business management made simple'
#     })