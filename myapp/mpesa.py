
import base64
import re
from datetime import datetime
from decimal import Decimal, InvalidOperation
from zoneinfo import ZoneInfo

import requests
from django.conf import settings
from django.core.exceptions import ImproperlyConfigured
from requests.auth import HTTPBasicAuth


TIMEZONE = ZoneInfo("Africa/Nairobi")


class MpesaError(Exception):
    """Raised when an M-Pesa operation fails."""


def get_mpesa_config():
    """Read and validate the active Daraja configuration."""

    config = {
        "environment": settings.MPESA_ENVIRONMENT,
        "consumer_key": settings.MPESA_CONSUMER_KEY,
        "consumer_secret": settings.MPESA_CONSUMER_SECRET,
        "shortcode": settings.MPESA_SHORTCODE,
        "passkey": settings.MPESA_PASSKEY,
    }

    missing = [
        key for key, value in config.items()
        if not value
    ]

    if missing:
        raise ImproperlyConfigured(
            "Missing M-Pesa configuration: "
            + ", ".join(missing)
        )

    if config["environment"] not in ("sandbox", "production"):
        raise ImproperlyConfigured(
            "MPESA_ENVIRONMENT must be sandbox or production."
        )

    return config


def get_access_token():
    """Generate an OAuth access token from Safaricom."""

    config = get_mpesa_config()

    url = (
        f"{settings.MPESA_BASE_URL}"
        "/oauth/v1/generate"
    )

    try:
        response = requests.get(
            url,
            params={"grant_type": "client_credentials"},
            auth=HTTPBasicAuth(
                config["consumer_key"],
                config["consumer_secret"]
            ),
            timeout=20
        )

        response.raise_for_status()
        data = response.json()

        access_token = data.get("access_token")

        if not access_token:
            raise MpesaError(
                "Safaricom did not return an access token."
            )

        return access_token

    except requests.RequestException as error:
        raise MpesaError(
            "Could not authenticate with Safaricom."
        ) from error

    except ValueError as error:
        raise MpesaError(
            "Invalid authentication response from Safaricom."
        ) from error


def generate_password(shortcode, passkey, timestamp):
    """Generate the Base64 STK Push password."""

    raw_password = f"{shortcode}{passkey}{timestamp}"

    return base64.b64encode(
        raw_password.encode("utf-8")
    ).decode("utf-8")


def format_phone_number(phone):
    """Normalize Kenyan phone numbers to 254XXXXXXXXX."""

    phone = re.sub(r"[\s\-()]", "", str(phone))

    if phone.startswith("+254"):
        phone = phone[1:]

    elif phone.startswith("0"):
        phone = "254" + phone[1:]

    elif phone.startswith(("7", "1")):
        phone = "254" + phone

    if not re.fullmatch(r"254[17]\d{8}", phone):
        raise ValueError(
            "Enter a valid Kenyan Safaricom number, "
            "for example 0712345678."
        )

    return phone


def initiate_stk_push(
    phone,
    amount,
    account_reference,
    transaction_desc="BizFlow Pay"
):
    """Initiate an M-Pesa STK Push request."""

    config = get_mpesa_config()

    callback_url = getattr(
        settings,
        "MPESA_CALLBACK_URL",
        ""
    )

    if not callback_url.startswith("https://"):
        raise ImproperlyConfigured(
            "A public HTTPS MPESA_CALLBACK_URL is required."
        )

    phone = format_phone_number(phone)

    try:
        amount = Decimal(str(amount))
    except (InvalidOperation, ValueError, TypeError):
        raise ValueError("Invalid payment amount.")

    if not amount.is_finite() or amount < 1:
        raise ValueError("Payment amount must be at least KSh 1.")

    if amount != amount.to_integral_value():
        raise ValueError(
            "M-Pesa STK Push accepts whole Kenyan shillings only."
        )

    if amount > Decimal("250000"):
        raise ValueError("Payment exceeds the permitted STK amount.")

    account_reference = str(account_reference).strip()
    transaction_desc = str(transaction_desc).strip()

    if not re.fullmatch(r"[A-Za-z0-9]{1,12}", account_reference):
        raise ValueError(
            "Account reference must contain 1-12 letters or numbers."
        )

    if not re.fullmatch(r"[A-Za-z0-9 ]{1,13}", transaction_desc):
        raise ValueError(
            "Transaction description must contain 1-13 "
            "letters, numbers or spaces."
        )

    timestamp = datetime.now(TIMEZONE).strftime(
        "%Y%m%d%H%M%S"
    )

    password = generate_password(
        config["shortcode"],
        config["passkey"],
        timestamp
    )

    access_token = get_access_token()

    payload = {
        "BusinessShortCode": config["shortcode"],
        "Password": password,
        "Timestamp": timestamp,
        "TransactionType": getattr(
            settings,
            "MPESA_TRANSACTION_TYPE",
            "CustomerPayBillOnline"
        ),
        "Amount": int(amount),
        "PartyA": phone,
        "PartyB": config["shortcode"],
        "PhoneNumber": phone,
        "CallBackURL": callback_url,
        "AccountReference": account_reference,
        "TransactionDesc": transaction_desc,
    }

    url = (
        f"{settings.MPESA_BASE_URL}"
        "/mpesa/stkpush/v1/processrequest"
    )

    try:
        response = requests.post(
            url,
            json=payload,
            headers={
                "Authorization": f"Bearer {access_token}",
                "Content-Type": "application/json",
            },
            timeout=30
        )

        response.raise_for_status()
        data = response.json()

        if data.get("ResponseCode") != "0":
            raise MpesaError(
                data.get(
                    "ResponseDescription",
                    "Safaricom rejected the STK Push request."
                )
            )

        if not data.get("CheckoutRequestID"):
            raise MpesaError(
                "Safaricom did not return a checkout request ID."
            )

        return data

    except requests.Timeout as error:
        raise MpesaError(
            "Safaricom request timed out. "
            "Check the transaction status before retrying."
        ) from error

    except requests.HTTPError as error:
        status_code = (
            error.response.status_code
            if error.response is not None
            else "Unknown"
        )

        response_text = (
            error.response.text[:500]
            if error.response is not None
            else "No response body received."
        )

        raise MpesaError(
            f"Safaricom HTTP error {status_code}: {response_text}"
        ) from error

    except requests.RequestException as error:
        raise MpesaError(
            f"Safaricom connection error: "
            f"{type(error).__name__}: {error}"
        ) from error

    except ValueError as error:
        raise MpesaError(
            f"Invalid STK Push response: {error}"
        ) from error