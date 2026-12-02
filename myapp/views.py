from django.shortcuts import render

# Create your views here.
from rest_framework.decorators import api_view
from rest_framework.response import Response


from rest_framework import viewsets
from .models import Product, Sale
from .serializers import ProductSerializer, SaleSerializer


class ProductViewSet(viewsets.ModelViewSet):

    queryset = Product.objects.all()
    serializer_class = ProductSerializer


class SaleViewSet(viewsets.ModelViewSet):
    queryset = Sale.objects.all()
    serializer_class = SaleSerializer


# @api_view(['GET'])
# def home(request):
#     return Response({
#         'message': 'Welcome to BizFlow API',
#         'status': 'success',
#         'description': 'Business management made simple'
#     })