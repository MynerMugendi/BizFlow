
from django.db import models
from django.conf import settings


# =====================================
# BUSINESS
# =====================================

class Business(models.Model):
    name = models.CharField(max_length=150)
    phone = models.CharField(max_length=20, blank=True)
    email = models.EmailField(blank=True)
    location = models.CharField(max_length=200, blank=True)
    low_stock_threshold = models.PositiveIntegerField(default=5)

    created_at = models.DateTimeField(auto_now_add=True)
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return self.name


class BusinessMembership(models.Model):

    class Role(models.TextChoices):
        OWNER = "OWNER", "Owner"
        MANAGER = "MANAGER", "Manager"
        CASHIER = "CASHIER", "Cashier"

    business = models.ForeignKey(
        Business,
        on_delete=models.CASCADE,
        related_name="memberships"
    )

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="business_memberships"
    )

    role = models.CharField(
        max_length=10,
        choices=Role.choices,
        default=Role.CASHIER
    )

    is_active = models.BooleanField(default=True)
    joined_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["business", "user"],
                name="unique_business_membership"
            )
        ]

    def __str__(self):
        return f"{self.user.username} - {self.business.name} ({self.role})"


# =====================================
# PRODUCT
# =====================================

class Product(models.Model):
    business = models.ForeignKey(
        Business,
        on_delete=models.PROTECT,
        related_name="products",
        null=True,
        blank=True
    )

    name = models.CharField(max_length=100)
    category = models.CharField(max_length=100)

    base_unit = models.CharField(max_length=30, default="piece")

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


# =====================================
# PRODUCT UNIT
# =====================================

class ProductUnit(models.Model):
    product = models.ForeignKey(
        Product,
        on_delete=models.CASCADE,
        related_name="selling_options"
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


# =====================================
# SALE
# =====================================

class Sale(models.Model):
    business = models.ForeignKey(
        Business,
        on_delete=models.PROTECT,
        related_name="sales",
        null=True,
        blank=True
    )

    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="recorded_sales"
    )

    date_sold = models.DateTimeField(auto_now_add=True)

    total_amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=0
    )


    class PaymentMethod(models.TextChoices):
        CASH = "CASH", "Cash"
        MPESA = "MPESA", "M-Pesa"

    class PaymentStatus(models.TextChoices):
        PENDING = "PENDING", "Pending"
        PAID = "PAID", "Paid"
        FAILED = "FAILED", "Failed"
        CANCELLED = "CANCELLED", "Cancelled"

    payment_method = models.CharField(
        max_length=10,
        choices=PaymentMethod.choices,
        default=PaymentMethod.CASH
    )

    payment_status = models.CharField(
        max_length=15,
        choices=PaymentStatus.choices,
        default=PaymentStatus.PAID,
        db_index=True
    )

    paid_at = models.DateTimeField(
        null=True,
        blank=True
    )


    def __str__(self):
        return f"Sale {self.id}"


# =====================================
# SALE ITEM
# =====================================

class SaleItem(models.Model):
    sale = models.ForeignKey(
        Sale,
        on_delete=models.CASCADE,
        related_name="items"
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


# =====================================
# EXPENSE
# =====================================

class Expense(models.Model):

    CATEGORY_CHOICES = [
        ("Rent", "Rent"),
        ("Electricity", "Electricity"),
        ("Transport", "Transport"),
        ("Wages", "Wages"),
        ("Packaging", "Packaging"),
        ("Other", "Other"),
    ]

    business = models.ForeignKey(
        Business,
        on_delete=models.PROTECT,
        related_name="expenses",
        null=True,
        blank=True
    )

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


# =====================================
# CUSTOMER
# =====================================

class Customer(models.Model):
    business = models.ForeignKey(
        Business,
        on_delete=models.PROTECT,
        related_name="customers",
        null=True,
        blank=True
    )

    name = models.CharField(max_length=100)
    phone = models.CharField(max_length=20)
    email = models.EmailField(blank=True, null=True)
    address = models.CharField(max_length=200, blank=True)

    date_added = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name



# =====================================
# MPESA PAYMENT
# =====================================

class MpesaPayment(models.Model):

    class Status(models.TextChoices):
        PENDING = "PENDING", "Pending"
        SUCCESSFUL = "SUCCESSFUL", "Successful"
        FAILED = "FAILED", "Failed"
        CANCELLED = "CANCELLED", "Cancelled"

    business = models.ForeignKey(
        Business,
        on_delete=models.PROTECT,
        related_name="mpesa_payments"
    )

    sale = models.ForeignKey(
        Sale,
        on_delete=models.PROTECT,
        related_name="mpesa_payments"
    )

    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="initiated_mpesa_payments"
    )

    phone_number = models.CharField(max_length=20)

    amount = models.DecimalField(
        max_digits=12,
        decimal_places=2
    )

    status = models.CharField(
        max_length=15,
        choices=Status.choices,
        default=Status.PENDING,
        db_index=True
    )

    merchant_request_id = models.CharField(
        max_length=100,
        blank=True,
        null=True
    )

    checkout_request_id = models.CharField(
        max_length=100,
        unique=True,
        blank=True,
        null=True
    )

    mpesa_receipt_number = models.CharField(
        max_length=50,
        unique=True,
        blank=True,
        null=True
    )

    result_code = models.CharField(
        max_length=20,
        blank=True,
        null=True
    )

    result_description = models.TextField(blank=True)

    callback_payload = models.JSONField(
        default=dict,
        blank=True
    )

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    paid_at = models.DateTimeField(
        null=True,
        blank=True
    )

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(
                fields=["business", "status"],
                name="mpesa_business_status_idx"
            ),
            models.Index(
                fields=["sale", "status"],
                name="mpesa_sale_status_idx"
            ),
        ]

    def __str__(self):
        return (
            f"M-Pesa Payment {self.id} - "
            f"{self.status} - KSh {self.amount}"
        )

