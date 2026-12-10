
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

    class Meta:
        model = ProductUnit
        fields = '__all__'


class ProductSerializer(serializers.ModelSerializer):

    selling_options = ProductUnitSerializer(many=True, read_only=True)

    class Meta:
        model = Product
        fields = '__all__'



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


class SaleSerializer(serializers.ModelSerializer):

    items = SaleItemSerializer(many=True)

    class Meta:
        model = Sale
        fields = ['id', 'date_sold', 'total_amount', 'items']
        read_only_fields = ['id', 'date_sold', 'total_amount']

    def create(self, validated_data):

        items_data = validated_data.pop('items')

        with transaction.atomic():

            total_amount = Decimal('0.00')
            sale_items = []

            for item in items_data:

                product = Product.objects.select_for_update().get(
                    id=item['product'].id
                )

                quantity = item['quantity']
                product_unit = item.get('product_unit')

                if product_unit:

                    if product_unit.product_id != product.id:
                        raise serializers.ValidationError(
                            "The selected selling option does not belong to this product."
                        )

                    conversion = product_unit.quantity

                    stock_to_deduct = quantity * conversion

                    selling_price = product_unit.selling_price

                    buying_price = product.buying_price * conversion

                else:
                    # Support sales using the original base-unit method.
                    stock_to_deduct = quantity
                    selling_price = product.selling_price
                    buying_price = product.buying_price

                if stock_to_deduct > product.quantity:
                    raise serializers.ValidationError(
                        f"Not enough stock for {product.name}."
                    )

                total_amount += quantity * selling_price

                sale_items.append({
                    'product': product,
                    'product_unit': product_unit,
                    'quantity': quantity,
                    'selling_price': selling_price,
                    'buying_price': buying_price,
                    'stock_to_deduct': stock_to_deduct,
                })

            sale = Sale.objects.create(
                total_amount=total_amount
            )

            for item in sale_items:

                SaleItem.objects.create(
                    sale=sale,
                    product=item['product'],
                    product_unit=item['product_unit'],
                    quantity=item['quantity'],
                    selling_price=item['selling_price'],
                    buying_price=item['buying_price'],
                )

                product = item['product']
                product.quantity -= item['stock_to_deduct']
                product.save()

        return sale
