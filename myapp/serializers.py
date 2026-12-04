
from rest_framework import serializers
from django.db import transaction
from decimal import Decimal

from .models import Product, Sale, SaleItem, Expense


class ProductSerializer(serializers.ModelSerializer):

    class Meta:
        model = Product
        fields = '__all__'

class ExpenseSerializer(serializers.ModelSerializer):

    class Meta:
        model = Expense
        fields = '__all__'


class SaleItemSerializer(serializers.ModelSerializer):

    class Meta:
        model = SaleItem
        fields = ['product', 'quantity', 'selling_price', 'buying_price']
        read_only_fields = ['selling_price', 'buying_price']


class SaleSerializer(serializers.ModelSerializer):

    items = SaleItemSerializer(many=True)

    class Meta:
        model = Sale
        fields = ['id', 'date_sold', 'total_amount', 'items']
        read_only_fields = ['id', 'date_sold', 'total_amount']

    def validate_items(self, items):
        product_ids = [item['product'].id for item in items]

        if len(product_ids) != len(set(product_ids)):
            raise serializers.ValidationError(
                "A product should only appear once in a sale."
            )

        return items

    def create(self, validated_data):

        items_data = validated_data.pop('items')

        with transaction.atomic():

            total_amount = Decimal('0.00')
            sale_items = []

            # Check stock and calculate the total
            for item in items_data:

                product = Product.objects.select_for_update().get(
                    id=item['product'].id
                )

                quantity = item['quantity']

                if quantity > product.quantity:
                    raise serializers.ValidationError(
                        f"Not enough stock for {product.name}"
                    )

                selling_price = product.selling_price
                buying_price = product.buying_price

                total_amount += quantity * selling_price

                sale_items.append({
                    'product': product,
                    'quantity': quantity,
                    'selling_price': selling_price,
                    'buying_price': buying_price,
                })

            # Create the sale
            sale = Sale.objects.create(
                total_amount=total_amount
            )

            # Create sale items and deduct stock
            for item in sale_items:

                SaleItem.objects.create(
                    sale=sale,
                    product=item['product'],
                    quantity=item['quantity'],
                    selling_price=item['selling_price'],
                    buying_price=item['buying_price'],
                )

                product = item['product']
                product.quantity -= item['quantity']
                product.save()

        return sale
