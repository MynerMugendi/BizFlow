from django.contrib import admin
from .models import Product, Sale, SaleItem, Expense

admin.site.register(Product)
admin.site.register(Sale)
admin.site.register(SaleItem)
admin.site.register(Expense)


# Register your models here.
