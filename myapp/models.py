from django.db import models

# Create your models here.

from django.db import models



class Product(models.Model):
    name = models.CharField(max_length=100)
    category = models.CharField(max_length=100)

    base_unit = models.CharField(max_length=30, default='piece')

    buying_price = models.DecimalField(max_digits=10, decimal_places=2)
    selling_price = models.DecimalField(max_digits=10, decimal_places=2)

    quantity = models.DecimalField(
        max_digits=12,
        decimal_places=3,
        default=0
    )

    date_added = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name


class ProductUnit(models.Model):
    product = models.ForeignKey(
        Product,
        on_delete=models.CASCADE,
        related_name='selling_options'
    )

    name = models.CharField(max_length=50)
    quantity = models.DecimalField(
        max_digits=10,
        decimal_places=3
    )
    selling_price = models.DecimalField(
        max_digits=10,
        decimal_places=2
    )

    def __str__(self):
        return f"{self.product.name} - {self.name}"



class Sale(models.Model):
    date_sold = models.DateTimeField(auto_now_add=True)
    total_amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=0
    )

    def __str__(self):
        return f"Sale {self.id}"



class SaleItem(models.Model):
    sale = models.ForeignKey(
        Sale,
        on_delete=models.CASCADE,
        related_name='items'
    )

    product = models.ForeignKey(
        Product,
        on_delete=models.PROTECT
    )

    product_unit = models.ForeignKey(
        ProductUnit,
        on_delete=models.PROTECT,
        null=True,
        blank=True
    )

    quantity = models.DecimalField(
        max_digits=10,
        decimal_places=3
    )

    selling_price = models.DecimalField(
        max_digits=10,
        decimal_places=2
    )

    buying_price = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0
    )

    def __str__(self):
        return f"{self.product.name} - {self.quantity}"


class Expense(models.Model):

    CATEGORY_CHOICES = [
        ('Rent', 'Rent'),
        ('Electricity', 'Electricity'),
        ('Transport', 'Transport'),
        ('Wages', 'Wages'),
        ('Packaging', 'Packaging'),
        ('Other', 'Other'),
    ]

    description = models.CharField(max_length=200)

    category = models.CharField(
        max_length=50,
        choices=CATEGORY_CHOICES
    )

    amount = models.DecimalField(
        max_digits=12,
        decimal_places=2
    )

    date_recorded = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.description} - Ksh {self.amount}"


class Customer(models.Model):
    name = models.CharField(max_length=100)
    phone = models.CharField(max_length=20)
    email = models.EmailField(blank=True, null=True)
    address = models.CharField(max_length=200, blank=True)
    date_added = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name




