
from django.contrib import admin

from .models import (
    Business,
    BusinessMembership,
    Product,
    ProductUnit,
    Sale,
    SaleItem,
    Expense,
    Customer,
)


@admin.register(Business)
class BusinessAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "phone", "location", "is_active")
    search_fields = ("name", "phone", "email")
    list_filter = ("is_active",)


@admin.register(BusinessMembership)
class BusinessMembershipAdmin(admin.ModelAdmin):
    list_display = ("user", "business", "role", "is_active")
    list_filter = ("role", "is_active", "business")
    search_fields = ("user__username", "business__name")


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "name",
        "category",
        "business",
        "quantity",
        "selling_price",
    )
    list_filter = ("business", "category")
    search_fields = ("name", "category")


@admin.register(ProductUnit)
class ProductUnitAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "product",
        "name",
        "quantity",
        "selling_price",
    )
    search_fields = ("product__name", "name")


@admin.register(Sale)
class SaleAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "business",
        "created_by",
        "date_sold",
        "total_amount",
    )
    list_filter = ("business", "date_sold")
    search_fields = ("id", "created_by__username")
    readonly_fields = ("date_sold", "total_amount")


@admin.register(SaleItem)
class SaleItemAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "sale",
        "product",
        "quantity",
        "selling_price",
        "buying_price",
    )
    search_fields = ("product__name",)


@admin.register(Expense)
class ExpenseAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "business",
        "description",
        "category",
        "amount",
        "date_recorded",
    )
    list_filter = ("business", "category", "date_recorded")
    search_fields = ("description",)


@admin.register(Customer)
class CustomerAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "business",
        "name",
        "phone",
        "email",
        "date_added",
    )
    list_filter = ("business",)
    search_fields = ("name", "phone", "email")
