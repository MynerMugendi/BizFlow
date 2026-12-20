
from decimal import Decimal

from django.db import transaction
from django.utils import timezone

from rest_framework import serializers

from .models import (
    Business,
    Product,
    ProductUnit,
    Sale,
    SaleItem,
    Expense,
    Customer,
)


# =====================================
# PRODUCT UNIT SERIALIZER
# =====================================

class ProductUnitSerializer(serializers.ModelSerializer):
    id = serializers.IntegerField(required=False)

    class Meta:
        model = ProductUnit
        fields = ("id", "name", "quantity", "selling_price")

    def validate_quantity(self, value):
        if value <= 0:
            raise serializers.ValidationError(
                "Selling quantity must be greater than zero."
            )
        return value

    def validate_selling_price(self, value):
        if value < 0:
            raise serializers.ValidationError(
                "Selling price cannot be negative."
            )
        return value


# =====================================
# BUSINESS SERIALIZER
# =====================================

class BusinessSerializer(serializers.ModelSerializer):

    class Meta:
        model = Business
        fields = [
            "id",
            "name",
            "phone",
            "email",
            "location",
            "low_stock_threshold",
        ]
        read_only_fields = ["id"]


# =====================================
# PRODUCT SERIALIZER
# =====================================

class ProductSerializer(serializers.ModelSerializer):

    selling_options = ProductUnitSerializer(
        many=True,
        required=False
    )

    class Meta:
        model = Product
        fields = (
            "id",
            "name",
            "category",
            "base_unit",
            "buying_price",
            "selling_price",
            "quantity",
            "date_added",
            "selling_options",
        )
        read_only_fields = ("id", "date_added")

    @transaction.atomic
    def create(self, validated_data):

        selling_options_data = validated_data.pop(
            "selling_options", []
        )

        product = Product.objects.create(**validated_data)

        for option_data in selling_options_data:

            option_data.pop("id", None)

            ProductUnit.objects.create(
                product=product,
                **option_data
            )

        return product

    @transaction.atomic
    def update(self, instance, validated_data):

        selling_options_data = validated_data.pop(
            "selling_options", None
        )

        instance = super().update(instance, validated_data)

        # Preserve existing options if none were submitted.
        if selling_options_data is None:
            return instance

        existing_ids = set(
            instance.selling_options.values_list(
                "id",
                flat=True
            )
        )

        submitted_ids = set()

        for option_data in selling_options_data:

            option_id = option_data.pop("id", None)

            if option_id is not None:

                if option_id not in existing_ids:
                    raise serializers.ValidationError({
                        "selling_options":
                        f"Selling option ID {option_id} "
                        "does not belong to this product."
                    })

                if option_id in submitted_ids:
                    raise serializers.ValidationError({
                        "selling_options":
                        "A selling option was submitted more than once."
                    })

                submitted_ids.add(option_id)

                ProductUnit.objects.filter(
                    id=option_id,
                    product=instance
                ).update(**option_data)

            else:

                ProductUnit.objects.create(
                    product=instance,
                    **option_data
                )

        # Delete existing options deliberately omitted from the update.
        instance.selling_options.filter(
            id__in=existing_ids - submitted_ids
        ).delete()

        return instance


# =====================================
# EXPENSE SERIALIZER
# =====================================

class ExpenseSerializer(serializers.ModelSerializer):

    class Meta:
        model = Expense
        fields = "__all__"

        read_only_fields = (
            "id",
            "business",
            "date_recorded",
        )


# =====================================
# CUSTOMER SERIALIZER
# =====================================

class CustomerSerializer(serializers.ModelSerializer):

    class Meta:
        model = Customer
        fields = "__all__"

        read_only_fields = (
            "id",
            "business",
            "date_added",
        )


# =====================================
# SALE ITEM SERIALIZER
# =====================================

class SaleItemSerializer(serializers.ModelSerializer):

    class Meta:
        model = SaleItem

        fields = [
            "product",
            "product_unit",
            "quantity",
            "selling_price",
            "buying_price",
        ]

        read_only_fields = [
            "selling_price",
            "buying_price",
        ]

    def validate_quantity(self, value):

        if value <= 0:
            raise serializers.ValidationError(
                "Quantity sold must be greater than zero."
            )

        return value


# =====================================
# SALE SERIALIZER
# =====================================

class SaleSerializer(serializers.ModelSerializer):

    items = SaleItemSerializer(many=True)

    class Meta:
        model = Sale

        fields = [
            "id",
            "date_sold",
            "total_amount",
            "payment_method",
            "payment_status",
            "items",
        ]

        read_only_fields = [
            "id",
            "date_sold",
            "total_amount",
            "payment_status",
        ]

    # ---------------------------------
    # VALIDATE PAYMENT METHOD
    # ---------------------------------

    def validate_payment_method(self, value):

        allowed_methods = [
            Sale.PaymentMethod.CASH,
            Sale.PaymentMethod.MPESA,
        ]

        if value not in allowed_methods:
            raise serializers.ValidationError(
                "Select either CASH or MPESA."
            )

        return value

    # ---------------------------------
    # VALIDATE SALE ITEMS
    # ---------------------------------

    def validate_items(self, items):

        business = self.context.get("business")

        if business is None:
            raise serializers.ValidationError(
                "Business information is required to record a sale."
            )

        if not items:
            raise serializers.ValidationError(
                "A sale must contain at least one item."
            )

        for item in items:

            product = item["product"]

            if product.business_id != business.id:
                raise serializers.ValidationError(
                    f"{product.name} does not belong to your business."
                )

            product_unit = item.get("product_unit")

            if (
                product_unit is not None
                and product_unit.product_id != product.id
            ):
                raise serializers.ValidationError(
                    "The selected selling option does not belong "
                    "to the selected product."
                )

        return items

    # ---------------------------------
    # CREATE SALE
    # ---------------------------------

    @transaction.atomic
    def create(self, validated_data):

        items_data = validated_data.pop("items")

        business = validated_data.pop(
            "business",
            self.context.get("business")
        )

        created_by = validated_data.pop(
            "created_by",
            self.context.get("user")
        )

        payment_method = validated_data.pop(
            "payment_method",
            Sale.PaymentMethod.CASH
        )

        if business is None:
            raise serializers.ValidationError(
                "Business information is required."
            )

        total_amount = Decimal("0.00")

        locked_products = {}
        remaining_stock = {}
        sale_items = []

        # ---------------------------------
        # VALIDATE STOCK AND CALCULATE TOTAL
        # ---------------------------------

        for item in items_data:

            product_id = item["product"].id

            # Lock each product once.
            if product_id not in locked_products:

                try:
                    product = Product.objects.select_for_update().get(
                        id=product_id,
                        business=business
                    )

                except Product.DoesNotExist:
                    raise serializers.ValidationError(
                        "A selected product does not belong "
                        "to your business."
                    )

                locked_products[product_id] = product
                remaining_stock[product_id] = product.quantity

            product = locked_products[product_id]

            quantity = item["quantity"]

            product_unit_id = (
                item["product_unit"].id
                if item.get("product_unit")
                else None
            )

            # ---------------------------------
            # HANDLE SELLING OPTIONS
            # ---------------------------------

            if product_unit_id:

                try:
                    product_unit = ProductUnit.objects.select_for_update().get(
                        id=product_unit_id,
                        product=product
                    )

                except ProductUnit.DoesNotExist:
                    raise serializers.ValidationError(
                        "The selected selling option does not "
                        "belong to this product."
                    )

                conversion = product_unit.quantity

                if conversion <= 0:
                    raise serializers.ValidationError(
                        "Invalid selling option conversion quantity."
                    )

                stock_to_deduct = quantity * conversion

                selling_price = product_unit.selling_price

                buying_price = (
                    product.buying_price * conversion
                ).quantize(Decimal("0.01"))

            else:

                product_unit = None

                stock_to_deduct = quantity

                selling_price = product.selling_price

                buying_price = product.buying_price

            # ---------------------------------
            # CHECK AVAILABLE STOCK
            # ---------------------------------

            available_stock = remaining_stock[product_id]

            if stock_to_deduct > available_stock:
                raise serializers.ValidationError(
                    f"Not enough stock for {product.name}. "
                    f"Available: {available_stock} "
                    f"{product.base_unit}."
                )

            remaining_stock[product_id] -= stock_to_deduct

            # ---------------------------------
            # CALCULATE SALE TOTAL
            # ---------------------------------

            total_amount += quantity * selling_price

            sale_items.append({
                "product": product,
                "product_unit": product_unit,
                "quantity": quantity,
                "selling_price": selling_price,
                "buying_price": buying_price,
            })

        # ---------------------------------
        # DETERMINE PAYMENT STATUS
        # ---------------------------------

        if payment_method == Sale.PaymentMethod.MPESA:

            payment_status = Sale.PaymentStatus.PENDING
            paid_at = None

        else:

            payment_status = Sale.PaymentStatus.PAID
            paid_at = timezone.now()

        # ---------------------------------
        # CREATE SALE
        # ---------------------------------

        sale = Sale.objects.create(
            business=business,
            created_by=created_by,
            total_amount=total_amount,
            payment_method=payment_method,
            payment_status=payment_status,
            paid_at=paid_at,
        )

        # ---------------------------------
        # SAVE SALE ITEMS
        # ---------------------------------

        for item in sale_items:

            SaleItem.objects.create(
                sale=sale,
                product=item["product"],
                product_unit=item["product_unit"],
                quantity=item["quantity"],
                selling_price=item["selling_price"],
                buying_price=item["buying_price"],
            )

        # ---------------------------------
        # RESERVE / DEDUCT STOCK
        # ---------------------------------

        # CASH: stock is deducted for a completed sale.
        # MPESA: stock is reserved while payment is pending.
        # Failed M-Pesa payments must restore the reserved stock.

        for product_id, product in locked_products.items():

            product.quantity = remaining_stock[product_id]

            product.save(update_fields=["quantity"])

        return sale
