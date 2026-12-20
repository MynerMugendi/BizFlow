
import logging
from collections import defaultdict
from decimal import Decimal

from django.db import transaction
from django.db.models import Sum, F, DecimalField
from django.db.models.functions import Coalesce
from django.shortcuts import get_object_or_404
from django.utils import timezone

from rest_framework import viewsets, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import (
    Business,
    BusinessMembership,
    Product,
    ProductUnit,
    Sale,
    SaleItem,
    Expense,
    Customer,
    MpesaPayment,
)

from .serializers import (
    BusinessSerializer,
    ProductSerializer,
    ProductUnitSerializer,
    SaleSerializer,
    ExpenseSerializer,
    CustomerSerializer,
)

from .permissions import IsActiveBusinessMember
from .mpesa import initiate_stk_push, MpesaError


logger = logging.getLogger(__name__)


# =====================================
# BUSINESS HELPERS
# =====================================

def get_user_business(user):
    """
    Return the active business associated with the user's
    active OWNER or MANAGER membership.
    """

    membership = BusinessMembership.objects.filter(
        user=user,
        is_active=True,
        business__is_active=True,
        role__in=[
            BusinessMembership.Role.OWNER,
            BusinessMembership.Role.MANAGER,
        ],
    ).select_related("business").first()

    if membership is None:
        return None

    return membership.business


def require_user_business(user):

    business = get_user_business(user)

    if business is None:
        raise PermissionDenied(
            "You do not have access to an active business."
        )

    return business


# =====================================
# PROFIT REPORT
# =====================================

@api_view(["GET"])
@permission_classes([IsAuthenticated, IsActiveBusinessMember])
def profit_report(request):

    business = require_user_business(request.user)

    # Only include completed and paid sales.
    sales = Sale.objects.filter(
        business=business,
        payment_status=Sale.PaymentStatus.PAID
    )

    revenue = sales.aggregate(
        total=Coalesce(
            Sum("total_amount"),
            Decimal("0.00"),
            output_field=DecimalField()
        )
    )["total"]

    cost = SaleItem.objects.filter(
        sale__in=sales
    ).aggregate(
        total=Coalesce(
            Sum(F("quantity") * F("buying_price")),
            Decimal("0.00"),
            output_field=DecimalField()
        )
    )["total"]

    expenses = Expense.objects.filter(
        business=business
    ).aggregate(
        total=Coalesce(
            Sum("amount"),
            Decimal("0.00"),
            output_field=DecimalField()
        )
    )["total"]

    gross_profit = revenue - cost
    net_profit = gross_profit - expenses

    return Response({
        "revenue": revenue,
        "cost_of_goods": cost,
        "expenses": expenses,
        "gross_profit": gross_profit,
        "net_profit": net_profit,
    })


# =====================================
# PRODUCT VIEWSET
# =====================================

class ProductViewSet(viewsets.ModelViewSet):

    serializer_class = ProductSerializer
    permission_classes = [IsActiveBusinessMember]

    def get_queryset(self):

        business = get_user_business(self.request.user)

        if business is None:
            return Product.objects.none()

        return Product.objects.filter(
            business=business
        ).prefetch_related("selling_options")

    def perform_create(self, serializer):

        business = require_user_business(self.request.user)

        serializer.save(business=business)

    def perform_update(self, serializer):

        business = require_user_business(self.request.user)

        serializer.save(business=business)


# =====================================
# PRODUCT UNIT VIEWSET
# =====================================

class ProductUnitViewSet(viewsets.ModelViewSet):

    serializer_class = ProductUnitSerializer
    permission_classes = [IsActiveBusinessMember]

    def get_queryset(self):

        business = get_user_business(self.request.user)

        if business is None:
            return ProductUnit.objects.none()

        return ProductUnit.objects.filter(
            product__business=business
        ).select_related("product")


# =====================================
# SALE VIEWSET
# =====================================

class SaleViewSet(viewsets.ModelViewSet):

    serializer_class = SaleSerializer
    permission_classes = [IsActiveBusinessMember]

    def get_queryset(self):

        business = get_user_business(self.request.user)

        if business is None:
            return Sale.objects.none()

        return Sale.objects.filter(
            business=business
        ).prefetch_related(
            "items",
            "items__product",
            "items__product_unit"
        )

    def get_serializer_context(self):

        context = super().get_serializer_context()

        context["business"] = require_user_business(
            self.request.user
        )

        context["user"] = self.request.user

        return context

    def perform_create(self, serializer):

        business = require_user_business(self.request.user)

        serializer.save(
            business=business,
            created_by=self.request.user,
        )


# =====================================
# EXPENSE VIEWSET
# =====================================

class ExpenseViewSet(viewsets.ModelViewSet):

    serializer_class = ExpenseSerializer
    permission_classes = [IsActiveBusinessMember]

    def get_queryset(self):

        business = get_user_business(self.request.user)

        if business is None:
            return Expense.objects.none()

        return Expense.objects.filter(
            business=business
        ).order_by("-date_recorded")

    def perform_create(self, serializer):

        business = require_user_business(self.request.user)

        serializer.save(business=business)

    def perform_update(self, serializer):

        business = require_user_business(self.request.user)

        serializer.save(business=business)


# =====================================
# CUSTOMER VIEWSET
# =====================================

class CustomerViewSet(viewsets.ModelViewSet):

    serializer_class = CustomerSerializer
    permission_classes = [IsActiveBusinessMember]

    def get_queryset(self):

        business = get_user_business(self.request.user)

        if business is None:
            return Customer.objects.none()

        return Customer.objects.filter(
            business=business
        ).order_by("-date_added")

    def perform_create(self, serializer):

        business = require_user_business(self.request.user)

        serializer.save(business=business)

    def perform_update(self, serializer):

        business = require_user_business(self.request.user)

        serializer.save(business=business)


# =====================================
# BUSINESS SETTINGS
# =====================================

@api_view(["GET", "PUT", "PATCH"])
@permission_classes([IsAuthenticated, IsActiveBusinessMember])
def business_settings(request):

    business = require_user_business(request.user)

    if request.method == "GET":

        serializer = BusinessSerializer(business)

        return Response(serializer.data)

    # Both OWNER and MANAGER can update settings.
    is_authorized = BusinessMembership.objects.filter(
        user=request.user,
        business=business,
        role__in=[
            BusinessMembership.Role.OWNER,
            BusinessMembership.Role.MANAGER,
        ],
        is_active=True,
    ).exists()

    if not is_authorized:

        raise PermissionDenied(
            "You do not have permission to update business settings."
        )

    serializer = BusinessSerializer(
        business,
        data=request.data,
        partial=request.method == "PATCH",
    )

    serializer.is_valid(raise_exception=True)
    serializer.save()

    return Response(serializer.data)


# =====================================
# M-PESA: INITIATE STK PUSH
# =====================================

@api_view(["POST"])
@permission_classes([IsAuthenticated, IsActiveBusinessMember])
def initiate_mpesa_payment(request):

    business = require_user_business(request.user)

    sale_id = request.data.get("sale_id")
    phone_number = request.data.get("phone_number")

    if not sale_id or not phone_number:

        return Response(
            {"error": "Sale ID and phone number are required."},
            status=status.HTTP_400_BAD_REQUEST
        )

    # Lock the sale to prevent simultaneous payment attempts.
    with transaction.atomic():

        sale = get_object_or_404(
            Sale.objects.select_for_update(),
            id=sale_id,
            business=business
        )

        if sale.payment_method != Sale.PaymentMethod.MPESA:

            return Response(
                {"error": "This sale is not an M-Pesa sale."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if sale.payment_status != Sale.PaymentStatus.PENDING:

            return Response(
                {"error": "This sale is not awaiting payment."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if sale.total_amount < 1:

            return Response(
                {"error": "Payment amount must be at least KSh 1."},
                status=status.HTTP_400_BAD_REQUEST
            )

        existing_payment = MpesaPayment.objects.filter(
            sale=sale,
            status=MpesaPayment.Status.PENDING
        ).first()

        if existing_payment:

            return Response(
                {
                    "message": "A payment attempt is already pending.",
                    "payment_id": existing_payment.id,
                    "checkout_request_id": (
                        existing_payment.checkout_request_id
                    ),
                    "status": existing_payment.status,
                },
                status=status.HTTP_409_CONFLICT
            )

        payment = MpesaPayment.objects.create(
            business=business,
            sale=sale,
            created_by=request.user,
            phone_number=phone_number,
            amount=sale.total_amount,
            status=MpesaPayment.Status.PENDING,
        )

    # Contact Safaricom outside the database transaction.
    try:

        response_data = initiate_stk_push(
            phone=phone_number,
            amount=sale.total_amount,
            account_reference=f"BF{sale.id}",
            transaction_desc="BizFlow Pay",
        )

        checkout_id = response_data.get("CheckoutRequestID")

        if not checkout_id:

            raise MpesaError(
                "Safaricom did not return a CheckoutRequestID."
            )

        payment.merchant_request_id = response_data.get(
            "MerchantRequestID"
        )

        payment.checkout_request_id = checkout_id

        payment.result_description = response_data.get(
            "CustomerMessage", ""
        )

        payment.save(update_fields=[
            "merchant_request_id",
            "checkout_request_id",
            "result_description",
            "updated_at",
        ])

        return Response(
            {
                "message": "STK Push sent successfully.",
                "payment_id": payment.id,
                "sale_id": sale.id,
                "checkout_request_id": payment.checkout_request_id,
                "customer_message": payment.result_description,
                "status": payment.status,
            },
            status=status.HTTP_200_OK
        )

    except MpesaError as exc:

        logger.exception(
            "M-Pesa initiation error for sale %s",
            sale.id
        )

        # Keep the payment pending because a network failure may
        # occur after Safaricom has already accepted the request.
        payment.result_description = str(exc)

        payment.save(update_fields=[
            "result_description",
            "updated_at",
        ])

        return Response(
            {
                "error": "We could not confirm the STK Push result.",
                "payment_id": payment.id,
                "status": payment.status,
            },
            status=status.HTTP_502_BAD_GATEWAY
        )


# =====================================
# M-PESA: CALLBACK
# =====================================

@api_view(["POST"])
@permission_classes([])
def mpesa_callback(request):

    payload = request.data

    try:

        callback = payload["Body"]["stkCallback"]

        checkout_id = callback["CheckoutRequestID"]

        result_code = str(callback["ResultCode"])

        result_description = callback.get("ResultDesc", "")

    except (KeyError, TypeError):

        return Response(
            {
                "ResultCode": 1,
                "ResultDesc": "Invalid callback payload."
            },
            status=status.HTTP_400_BAD_REQUEST
        )

    with transaction.atomic():

        payment = MpesaPayment.objects.select_for_update().filter(
            checkout_request_id=checkout_id
        ).first()

        if not payment:

            logger.warning(
                "Unknown M-Pesa checkout ID: %s",
                checkout_id
            )

            return Response({
                "ResultCode": 0,
                "ResultDesc": "Accepted"
            })

        # Prevent duplicate callback processing.
        if payment.status != MpesaPayment.Status.PENDING:

            return Response({
                "ResultCode": 0,
                "ResultDesc": "Already processed"
            })

        sale = Sale.objects.select_for_update().get(
            id=payment.sale_id
        )

        payment.callback_payload = payload
        payment.result_code = result_code
        payment.result_description = result_description

        if result_code == "0":

            metadata = callback.get(
                "CallbackMetadata", {}
            ).get("Item", [])

            values = {
                item.get("Name"): item.get("Value")
                for item in metadata
            }

            receipt = values.get("MpesaReceiptNumber")
            received_amount = values.get("Amount")

            # Require a receipt and an amount before confirming payment.
            if not receipt or received_amount is None:

                logger.warning(
                    "Incomplete successful callback for payment %s",
                    payment.id
                )

                payment.result_description = (
                    "Callback missing receipt or amount. "
                    "Payment requires reconciliation."
                )

                payment.save()

                return Response({
                    "ResultCode": 0,
                    "ResultDesc": "Accepted"
                })

            if Decimal(str(received_amount)) != payment.amount:

                logger.warning(
                    "M-Pesa amount mismatch for payment %s",
                    payment.id
                )

                payment.result_description = (
                    "Callback amount mismatch. "
                    "Payment requires reconciliation."
                )

                payment.save()

                return Response({
                    "ResultCode": 0,
                    "ResultDesc": "Accepted"
                })

            if payment.amount != sale.total_amount:

                logger.warning(
                    "Sale amount mismatch for payment %s",
                    payment.id
                )

                payment.result_description = (
                    "Payment amount does not match sale total. "
                    "Payment requires reconciliation."
                )

                payment.save()

                return Response({
                    "ResultCode": 0,
                    "ResultDesc": "Accepted"
                })

            # Do not reuse an M-Pesa receipt already assigned elsewhere.
            duplicate_receipt = MpesaPayment.objects.filter(
                mpesa_receipt_number=receipt
            ).exclude(id=payment.id).exists()

            if duplicate_receipt:

                logger.warning(
                    "Duplicate M-Pesa receipt received: %s",
                    receipt
                )

                payment.result_description = (
                    "Duplicate receipt detected. "
                    "Payment requires reconciliation."
                )

                payment.save()

                return Response({
                    "ResultCode": 0,
                    "ResultDesc": "Accepted"
                })

            payment.status = MpesaPayment.Status.SUCCESSFUL
            payment.mpesa_receipt_number = receipt
            payment.paid_at = timezone.now()

            sale.payment_status = Sale.PaymentStatus.PAID
            sale.paid_at = timezone.now()

            sale.save(update_fields=[
                "payment_status",
                "paid_at",
            ])

        else:

            # Safaricom result codes:
            # 1032 = customer cancelled the request.
            # Other unsuccessful results are recorded as FAILED.
            cancelled_codes = ["1032", "1037"]

            if result_code in cancelled_codes:

                payment.status = MpesaPayment.Status.CANCELLED

                sale.payment_status = Sale.PaymentStatus.CANCELLED

            else:

                payment.status = MpesaPayment.Status.FAILED

                sale.payment_status = Sale.PaymentStatus.FAILED

            # Restore reserved stock exactly once.
            # Aggregate quantities per product and lock products
            # in a consistent order.
            stock_to_restore = defaultdict(
                lambda: Decimal("0.000")
            )

            sale_items = sale.items.select_related(
                "product_unit"
            )

            for item in sale_items:

                base_quantity = item.quantity

                if item.product_unit_id:
                    base_quantity *= item.product_unit.quantity

                stock_to_restore[item.product_id] += base_quantity

            locked_products = Product.objects.select_for_update().filter(
                id__in=sorted(stock_to_restore.keys())
            ).order_by("id")

            for product in locked_products:

                product.quantity += stock_to_restore[product.id]

                product.save(update_fields=["quantity"])

            sale.save(update_fields=["payment_status"])

        payment.save()

    return Response(
        {
            "ResultCode": 0,
            "ResultDesc": "Accepted"
        },
        status=status.HTTP_200_OK
    )


# =====================================
# M-PESA: CHECK PAYMENT STATUS
# =====================================

@api_view(["GET"])
@permission_classes([IsAuthenticated, IsActiveBusinessMember])
def mpesa_payment_status(request):

    business = require_user_business(request.user)

    sale_id = request.query_params.get("sale_id")

    if not sale_id:

        return Response(
            {"error": "Sale ID is required."},
            status=status.HTTP_400_BAD_REQUEST
        )

    payment = MpesaPayment.objects.filter(
        sale__id=sale_id,
        business=business
    ).order_by("-created_at").first()

    if not payment:

        return Response(
            {"error": "Payment record not found."},
            status=status.HTTP_404_NOT_FOUND
        )

    return Response({
        "payment_id": payment.id,
        "sale_id": payment.sale_id,
        "amount": payment.amount,
        "phone_number": payment.phone_number,
        "status": payment.status,
        "receipt_number": payment.mpesa_receipt_number,
        "result_description": payment.result_description,
        "created_at": payment.created_at,
        "paid_at": payment.paid_at,
    })
