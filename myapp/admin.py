
from django.contrib import admin
from .models import Product, ProductUnit, Sale, SaleItem, Expense, Customer

admin.site.register(Product)
admin.site.register(ProductUnit)
admin.site.register(Sale)
admin.site.register(SaleItem)
admin.site.register(Expense)
admin.site.register(Customer)
