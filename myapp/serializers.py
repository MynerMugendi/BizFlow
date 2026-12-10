
from rest_framework import serializers
from django.db import transaction
from decimal import Decimal

from .models import (
    Product,
    ProductUnit,
    Sale,
    SaleItem,
    Expense,
    Customer
)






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


class ProductSerializer(serializers.ModelSerializer):

    selling_options = ProductUnitSerializer(
        many=True,
        required=False
    )

    class Meta:
        model = Product
        fields = "__all__"

    @transaction.atomic
    def create(self, validated_data):

        selling_options_data = validated_data.pop(
            "selling_options", []
        )

        product = Product.objects.create(**validated_data)

        for option_data in selling_options_data:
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

        # Keep existing selling options if none were submitted.
        if selling_options_data is None:
            return instance

        existing_ids = set(
            instance.selling_options.values_list("id", flat=True)
        )

        submitted_ids = set()

        for option_data in selling_options_data:

            option_id = option_data.pop("id", None)

            if option_id is not None:

                if option_id not in existing_ids:
                    raise serializers.ValidationError({
                        "selling_options":
                        f"Selling option ID {option_id} does not belong to this product."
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

        # Remove options deliberately omitted from the submitted list.
        instance.selling_options.exclude(
            id__in=submitted_ids
        ).delete()

        return instance


class ExpenseSerializer(serializers.ModelSerializer):

    class Meta:
        model = Expense
        fields = '__all__'


class CustomerSerializer(serializers.ModelSerializer):

    class Meta:
        model = Customer
        fields = '__all__'



class SaleItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = SaleItem
        fields = [
            'product',
            'product_unit',
            'quantity',
            'selling_price',
            'buying_price'
        ]
        read_only_fields = ['selling_price', 'buying_price']

    def validate_quantity(self, value):
        if value <= 0:
            raise serializers.ValidationError(
                "Quantity sold must be greater than zero."
            )
        return value



class SaleSerializer(serializers.ModelSerializer):
    items = SaleItemSerializer(many=True)

    class Meta:
        model = Sale
        fields = ['id', 'date_sold', 'total_amount', 'items']
        read_only_fields = ['id', 'date_sold', 'total_amount']

    @transaction.atomic
    def create(self, validated_data):
        items_data = validated_data.pop('items')

        total_amount = Decimal('0.00')

        # Track locked products and their remaining stock.
        locked_products = {}
        remaining_stock = {}
        sale_items = []

        for item in items_data:
            product_id = item['product'].id

            # Lock each product only once.
            if product_id not in locked_products:
                product = Product.objects.select_for_update().get(
                    id=product_id
                )
                locked_products[product_id] = product
                remaining_stock[product_id] = product.quantity

            product = locked_products[product_id]

            quantity = item['quantity']
            product_unit_id = (
                item['product_unit'].id
                if item.get('product_unit')
                else None
            )

            if product_unit_id:
                try:
                    product_unit = ProductUnit.objects.select_for_update().get(
                        id=product_unit_id,
                        product=product
                    )
                except ProductUnit.DoesNotExist:
                    raise serializers.ValidationError(
                        "The selected selling option does not belong "
                        "to this product."
                    )

                conversion = product_unit.quantity

                if conversion <= 0:
                    raise serializers.ValidationError(
                        "Invalid selling option conversion quantity."
                    )

                stock_to_deduct = quantity * conversion
                selling_price = product_unit.selling_price

                # Cost of one selected selling portion.
                buying_price = (
                    product.buying_price * conversion
                ).quantize(Decimal('0.01'))

            else:
                product_unit = None
                stock_to_deduct = quantity
                selling_price = product.selling_price
                buying_price = product.buying_price

            # Check stock against previous items in this same sale too.
            available_stock = remaining_stock[product_id]

            if stock_to_deduct > available_stock:
                raise serializers.ValidationError(
                    f"Not enough stock for {product.name}. "
                    f"Available: {available_stock} {product.base_unit}."
                )

            remaining_stock[product_id] -= stock_to_deduct

            total_amount += quantity * selling_price

            sale_items.append({
                'product': product,
                'product_unit': product_unit,
                'quantity': quantity,
                'selling_price': selling_price,
                'buying_price': buying_price,
            })

        # Create the sale after all stock checks pass.
        sale = Sale.objects.create(
            total_amount=total_amount
        )

        # Save each sale item.
        for item in sale_items:
            SaleItem.objects.create(
                sale=sale,
                product=item['product'],
                product_unit=item['product_unit'],
                quantity=item['quantity'],
                selling_price=item['selling_price'],
                buying_price=item['buying_price'],
            )

        # Update stock once per product.
        for product_id, product in locked_products.items():
            product.quantity = remaining_stock[product_id]
            product.save(update_fields=['quantity'])

        return sale

