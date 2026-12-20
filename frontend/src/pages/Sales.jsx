
import { useEffect, useState } from "react";
import API from "../services/api";
import "../CSS/Sales.css";

const KENYA_TIMEZONE = "Africa/Nairobi";

function formatQuantity(value) {
    return Number(value || 0).toLocaleString("en-KE", {
        maximumFractionDigits: 3,
    });
}

function formatMoney(value) {
    return `KSh ${Number(value || 0).toLocaleString("en-KE", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;
}

function getKenyaDate(date) {
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: KENYA_TIMEZONE,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).formatToParts(date);

    const values = Object.fromEntries(
        parts.map((part) => [part.type, part.value])
    );

    return `${values.year}-${values.month}-${values.day}`;
}

function formatDateTime(value) {
    return new Date(value).toLocaleString("en-KE", {
        timeZone: KENYA_TIMEZONE,
        dateStyle: "medium",
        timeStyle: "short",
    });
}

function formatReportDate(date) {
    if (!date) return "";

    return new Date(`${date}T12:00:00`).toLocaleDateString("en-KE", {
        dateStyle: "full",
    });
}

function getPaymentStatusLabel(status) {
    const labels = {
        PAID: "Paid",
        PENDING: "Pending",
        FAILED: "Failed",
        CANCELLED: "Cancelled",
    };

    return labels[status] || status || "Unknown";
}

export default function Sales() {
    const [products, setProducts] = useState([]);
    const [sales, setSales] = useState([]);

    const [selectedProduct, setSelectedProduct] = useState("");
    const [selectedUnit, setSelectedUnit] = useState("");
    const [quantity, setQuantity] = useState("");

    const [paymentMethod, setPaymentMethod] = useState("CASH");
    const [phoneNumber, setPhoneNumber] = useState("");

    const [activePaymentSaleId, setActivePaymentSaleId] = useState(null);
    const [paymentStatus, setPaymentStatus] = useState("");

    const [selectedDate, setSelectedDate] = useState(
        getKenyaDate(new Date())
    );

    const [selectedSale, setSelectedSale] = useState(null);

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    // Load products and sales.
    async function fetchData() {
        try {
            const [productsResponse, salesResponse] = await Promise.all([
                API.get("products/"),
                API.get("sales/"),
            ]);

            setProducts(
                Array.isArray(productsResponse.data)
                    ? productsResponse.data
                    : productsResponse.data.results || []
            );

            setSales(
                Array.isArray(salesResponse.data)
                    ? salesResponse.data
                    : salesResponse.data.results || []
            );

            setError("");
        } catch (err) {
            console.error(err);
            setError("Could not load sales or product data.");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        fetchData();
    }, []);

    // Automatically check an active M-Pesa payment.
    useEffect(() => {
        if (!activePaymentSaleId) return;

        let stopped = false;
        let timeoutId;

        async function checkPayment() {
            try {
                const response = await API.get("mpesa/status/", {
                    params: {
                        sale_id: activePaymentSaleId,
                    },
                });

                if (stopped) return;

                const currentStatus = response.data.status;

                setPaymentStatus(currentStatus);

                if (currentStatus === "SUCCESSFUL") {
                    setActivePaymentSaleId(null);
                    setMessage(
                        `M-Pesa payment successful for Sale #${activePaymentSaleId}. Receipt: ${
                            response.data.receipt_number || "Confirmed"
                        }`
                    );
                    await fetchData();
                    return;
                }

                if (
                    currentStatus === "FAILED" ||
                    currentStatus === "CANCELLED"
                ) {
                    setActivePaymentSaleId(null);

                    setError(
                        currentStatus === "CANCELLED"
                            ? "The customer cancelled the M-Pesa payment."
                            : "M-Pesa payment failed. The sale was not completed."
                    );

                    await fetchData();
                    return;
                }

                timeoutId = setTimeout(checkPayment, 3000);
            } catch (err) {
                console.error("Payment status check failed:", err);

                if (!stopped) {
                    timeoutId = setTimeout(checkPayment, 5000);
                }
            }
        }

        checkPayment();

        return () => {
            stopped = true;
            clearTimeout(timeoutId);
        };
    }, [activePaymentSaleId]);

    // Selected product.
    const product = products.find(
        (item) => item.id === Number(selectedProduct)
    );

    // Selling options.
    const sellingOptions = product?.selling_options || [];

    const isBaseUnitSelected = selectedUnit === "base";

    const selectedSellingOption = sellingOptions.find(
        (option) => option.id === Number(selectedUnit)
    );

    const unitPrice = isBaseUnitSelected
        ? Number(product?.selling_price || 0)
        : selectedSellingOption
            ? Number(selectedSellingOption.selling_price)
            : 0;

    const stockPerPortion = isBaseUnitSelected
        ? 1
        : selectedSellingOption
            ? Number(selectedSellingOption.quantity)
            : 0;

    const maximumPortions =
        product && stockPerPortion > 0
            ? Math.floor(
                (Number(product.quantity) + 0.000000001) /
                stockPerPortion
            )
            : 0;

    const total = unitPrice * Number(quantity || 0);

    // Product name lookup.
    function getProductName(productId) {
        const found = products.find(
            (item) => item.id === Number(productId)
        );

        return found ? found.name : `Product #${productId}`;
    }

    // Describe sold product.
    function getSaleItemDescription(item) {
        const foundProduct = products.find(
            (productItem) => productItem.id === Number(item.product)
        );

        const unitId =
            typeof item.product_unit === "object"
                ? item.product_unit?.id
                : item.product_unit;

        if (unitId && foundProduct) {
            const option = foundProduct.selling_options?.find(
                (unit) => unit.id === Number(unitId)
            );

            if (option) {
                return `${formatQuantity(item.quantity)} × ${option.name}`;
            }
        }

        const baseUnit = foundProduct?.base_unit || "";

        return `${formatQuantity(item.quantity)} ${baseUnit}`.trim();
    }

    // Daily sales include all transactions.
    const dailySales = sales.filter(
        (sale) =>
            getKenyaDate(new Date(sale.date_sold)) === selectedDate
    );

    // Only paid transactions contribute to revenue.
    const completedDailySales = dailySales.filter(
        (sale) => sale.payment_status === "PAID"
    );

    const dailyRevenue = completedDailySales.reduce(
        (sum, sale) => sum + Number(sale.total_amount),
        0
    );

    const dailyItems = completedDailySales.reduce(
        (sum, sale) =>
            sum +
            sale.items.reduce(
                (itemSum, item) => itemSum + Number(item.quantity),
                0
            ),
        0
    );

    const sortedDailySales = [...dailySales].sort(
        (a, b) => new Date(b.date_sold) - new Date(a.date_sold)
    );

    // Record sale.
    async function handleSubmit(e) {
        e.preventDefault();

        setError("");
        setMessage("");

        if (!product) {
            setError("Please select a product.");
            return;
        }

        if (!selectedUnit) {
            setError("Please select a selling unit.");
            return;
        }

        if (!isBaseUnitSelected && !selectedSellingOption) {
            setError("Please select a valid selling option.");
            return;
        }

        const saleQuantity = Number(quantity);

        if (!Number.isInteger(saleQuantity) || saleQuantity <= 0) {
            setError("Enter a valid whole number of portions.");
            return;
        }

        if (saleQuantity > maximumPortions) {
            setError("The quantity exceeds available stock.");
            return;
        }

        if (paymentMethod === "MPESA" && !phoneNumber.trim()) {
            setError("Enter the customer's M-Pesa phone number.");
            return;
        }

        try {
            setSubmitting(true);

            const saleItem = {
                product: product.id,
                quantity: saleQuantity,
            };

            if (selectedSellingOption) {
                saleItem.product_unit = selectedSellingOption.id;
            }

            // Create the sale with the selected payment method.
            const response = await API.post("sales/", {
                items: [saleItem],
                payment_method: paymentMethod,
            });

            const saleId = response.data.id;

            setQuantity("");
            setSelectedProduct("");
            setSelectedUnit("");

            setSelectedDate(getKenyaDate(new Date()));

            if (paymentMethod === "CASH") {
                setMessage(
                    `Cash sale recorded successfully! Sale ID: ${saleId}`
                );

                await fetchData();
                return;
            }

            // Start tracking payment before making the STK request.
            setActivePaymentSaleId(saleId);
            setPaymentStatus("PENDING");

            try {
                const mpesaResponse = await API.post(
                    "mpesa/initiate/",
                    {
                        sale_id: saleId,
                        phone_number: phoneNumber.trim(),
                    }
                );

                setMessage(
                    mpesaResponse.data.customer_message ||
                    `STK Push sent for Sale #${saleId}. Ask the customer to check their phone and enter their M-Pesa PIN.`
                );

                setPhoneNumber("");
                await fetchData();

            } catch (mpesaError) {
                console.error("M-Pesa initiation error:", mpesaError);

                // Keep checking because a network failure does not
                // necessarily mean Safaricom rejected the request.
                setMessage(
                    `Sale #${saleId} has been recorded. We could not confirm the STK Push response. Checking payment status...`
                );

                setError(
                    "The STK Push response could not be confirmed. Do not create another sale or retry payment yet."
                );

                await fetchData();
            }

        } catch (err) {
            console.error(err);

            const responseData = err.response?.data;

            setError(
                typeof responseData === "string"
                    ? responseData
                    : responseData
                        ? JSON.stringify(responseData)
                        : "Could not record sale. Please try again."
            );

        } finally {
            setSubmitting(false);
        }
    }

    if (loading) {
        return (
            <div className="sales-loading">
                <div className="spinner-border text-primary"></div>
                <p>Loading sales information...</p>
            </div>
        );
    }

    return (
        <div className="container-fluid px-0 sales-page">

            <style>{`
                .daily-print-report {
                    display: none;
                }

                @media print {
                    @page {
                        size: A4;
                        margin: 15mm;
                    }

                    body * {
                        visibility: hidden !important;
                    }

                    .daily-print-report,
                    .daily-print-report * {
                        visibility: visible !important;
                    }

                    .daily-print-report {
                        display: block !important;
                        position: absolute;
                        left: 0;
                        top: 0;
                        width: 100%;
                        color: #000 !important;
                        background: #fff !important;
                        font-size: 12px;
                    }

                    .no-print {
                        display: none !important;
                    }

                    .daily-print-report table {
                        width: 100%;
                        border-collapse: collapse;
                    }

                    .daily-print-report th,
                    .daily-print-report td {
                        border: 1px solid #999;
                        padding: 7px;
                        text-align: left;
                    }

                    .daily-print-report th {
                        background: #eee !important;
                    }

                    .daily-print-report h2,
                    .daily-print-report h3 {
                        color: #000 !important;
                    }
                }
            `}</style>

            {/* PRINTABLE DAILY REPORT */}
            <div className="daily-print-report">
                <div className="text-center mb-4">
                    <h2 className="fw-bold">BIZFLOW</h2>
                    <h3>DAILY SALES SUMMARY</h3>
                    <p>Business Date: {formatReportDate(selectedDate)}</p>
                    <p>
                        Generated: {formatDateTime(new Date().toISOString())}
                    </p>
                    <hr />
                </div>

                <h5 className="fw-bold mb-3">Daily Performance</h5>

                <table className="mb-4">
                    <tbody>
                    <tr>
                        <th>Total Paid Revenue</th>
                        <td>{formatMoney(dailyRevenue)}</td>
                    </tr>
                    <tr>
                        <th>Completed Transactions</th>
                        <td>{completedDailySales.length}</td>
                    </tr>
                    <tr>
                        <th>Total Portions Sold</th>
                        <td>{formatQuantity(dailyItems)}</td>
                    </tr>
                    </tbody>
                </table>

                <h5 className="fw-bold mb-3">
                    Individual Sales Transactions
                </h5>

                {sortedDailySales.length === 0 ? (
                    <p>No sales were recorded on this date.</p>
                ) : (
                    sortedDailySales.map((sale) => (
                        <div key={sale.id} className="mb-4">
                            <h6 className="fw-bold">Sale #{sale.id}</h6>
                            <p>Date & Time: {formatDateTime(sale.date_sold)}</p>
                            <p>
                                Payment: {sale.payment_method} —{" "}
                                {getPaymentStatusLabel(sale.payment_status)}
                            </p>

                            <table>
                                <thead>
                                <tr>
                                    <th>Product</th>
                                    <th>Quantity / Selling Option</th>
                                    <th>Unit Price</th>
                                    <th>Subtotal</th>
                                </tr>
                                </thead>

                                <tbody>
                                {sale.items.map((item, index) => (
                                    <tr key={index}>
                                        <td>{getProductName(item.product)}</td>
                                        <td>{getSaleItemDescription(item)}</td>
                                        <td>{formatMoney(item.selling_price)}</td>
                                        <td>
                                            {formatMoney(
                                                Number(item.quantity) *
                                                Number(item.selling_price)
                                            )}
                                        </td>
                                    </tr>
                                ))}
                                </tbody>

                                <tfoot>
                                <tr>
                                    <th colSpan="3">Transaction Total</th>
                                    <th>{formatMoney(sale.total_amount)}</th>
                                </tr>
                                </tfoot>
                            </table>
                        </div>
                    ))
                )}

                <hr />

                <div className="text-end">
                    <h4 className="fw-bold">
                        TOTAL PAID REVENUE: {formatMoney(dailyRevenue)}
                    </h4>
                </div>

                <div className="mt-5">
                    <p>Prepared by: __________________________</p>
                    <p>Signature: ______________________________</p>
                </div>

                <div className="text-center mt-4">
                    <small>
                        Generated by BizFlow Business Management System
                    </small>
                </div>
            </div>

            {/* PAGE HEADER */}
            <div className="sales-heading no-print">
                <div>
                    <div className="sales-breadcrumb">
                        <i className="bi bi-grid"></i>
                        <span>Business</span>
                        <i className="bi bi-chevron-right"></i>
                        <strong>Sales</strong>
                    </div>

                    <h2>Sales Management</h2>
                    <p>
                        Record transactions and monitor your daily sales
                        performance.
                    </p>
                </div>

                <button
                    className="btn btn-outline-primary sales-refresh-btn"
                    onClick={fetchData}
                >
                    <i className="bi bi-arrow-clockwise me-2"></i>
                    Refresh Sales
                </button>
            </div>

            {/* NOTIFICATIONS */}
            {message && (
                <div className="alert alert-success d-flex align-items-center gap-2 no-print">
                    <i className="bi bi-check-circle-fill"></i>
                    <span>{message}</span>
                    <button
                        type="button"
                        className="btn-close ms-auto"
                        onClick={() => setMessage("")}
                    ></button>
                </div>
            )}

            {error && (
                <div className="alert alert-danger d-flex align-items-center gap-2 no-print">
                    <i className="bi bi-exclamation-triangle-fill"></i>
                    <span>{error}</span>
                    <button
                        type="button"
                        className="btn-close ms-auto"
                        onClick={() => setError("")}
                    ></button>
                </div>
            )}

            {/* PAYMENT STATUS */}
            {activePaymentSaleId && (
                <div className="alert alert-info no-print">
                    <div className="d-flex align-items-center gap-2">
                        <div className="spinner-border spinner-border-sm"></div>
                        <strong>M-Pesa payment awaiting confirmation</strong>
                    </div>

                    <p className="mb-1 mt-2">
                        Sale #{activePaymentSaleId} —{" "}
                        {getPaymentStatusLabel(paymentStatus)}
                    </p>

                    <small>
                        Ask the customer to check their phone and complete
                        the M-Pesa prompt. This page is checking the payment
                        status automatically.
                    </small>
                </div>
            )}

            {/* DAILY SALES OVERVIEW */}
            <section className="sales-overview-panel no-print">
                <div className="sales-section-heading">
                    <div>
                        <h5>Daily Sales Overview</h5>
                        <p>Review your business performance by date.</p>
                    </div>

                    <div className="sales-date-control">
                        <label htmlFor="sales-date">Business Date</label>
                        <input
                            id="sales-date"
                            type="date"
                            className="form-control"
                            value={selectedDate}
                            onChange={(e) => setSelectedDate(e.target.value)}
                        />
                    </div>
                </div>

                <div className="row g-3">
                    <div className="col-12 col-md-4">
                        <div className="sales-stat-card revenue">
                            <div className="sales-stat-icon">
                                <i className="bi bi-cash-stack"></i>
                            </div>
                            <div>
                                <span>Total Paid Revenue</span>
                                <h3>{formatMoney(dailyRevenue)}</h3>
                                <small>Completed payments only</small>
                            </div>
                        </div>
                    </div>

                    <div className="col-12 col-md-4">
                        <div className="sales-stat-card transactions">
                            <div className="sales-stat-icon">
                                <i className="bi bi-receipt"></i>
                            </div>
                            <div>
                                <span>Completed Transactions</span>
                                <h3>{completedDailySales.length}</h3>
                                <small>Successfully paid sales</small>
                            </div>
                        </div>
                    </div>

                    <div className="col-12 col-md-4">
                        <div className="sales-stat-card portions">
                            <div className="sales-stat-icon">
                                <i className="bi bi-box-seam"></i>
                            </div>
                            <div>
                                <span>Portions Sold</span>
                                <h3>{formatQuantity(dailyItems)}</h3>
                                <small>From completed sales</small>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="sales-overview-footer">
                    <div>
                        <i className="bi bi-calendar-check me-2"></i>
                        {formatReportDate(selectedDate)}
                    </div>

                    <button
                        className="btn btn-success"
                        onClick={() => window.print()}
                    >
                        <i className="bi bi-printer me-2"></i>
                        Print Daily Summary
                    </button>
                </div>
            </section>

            {/* RECORD NEW SALE */}
            <section className="sales-entry-panel no-print">
                <div className="sales-panel-heading">
                    <div className="sales-panel-icon">
                        <i className="bi bi-cart-plus"></i>
                    </div>

                    <div>
                        <h5>Record a New Sale</h5>
                        <p>Choose a product, selling unit, quantity and payment method.</p>
                    </div>
                </div>

                <div className="sales-entry-body">
                    <form onSubmit={handleSubmit}>
                        <div className="row g-3">

                            <div className="col-12 col-lg-4">
                                <label className="form-label">
                                    Select Product
                                </label>

                                <select
                                    className="form-select sales-input"
                                    value={selectedProduct}
                                    onChange={(e) => {
                                        setSelectedProduct(e.target.value);
                                        setSelectedUnit("");
                                        setQuantity("");
                                        setError("");
                                    }}
                                    required
                                >
                                    <option value="">Choose a product</option>

                                    {products.map((item) => (
                                        <option
                                            key={item.id}
                                            value={item.id}
                                            disabled={Number(item.quantity) <= 0}
                                        >
                                            {item.name} — Stock:{" "}
                                            {formatQuantity(item.quantity)}{" "}
                                            {item.base_unit}
                                        </option>
                                    ))}
                                </select>

                                <small className="sales-field-hint">
                                    Select the product being sold.
                                </small>
                            </div>

                            <div className="col-12 col-lg-3">
                                <label className="form-label">
                                    Selling Unit
                                </label>

                                <select
                                    className="form-select sales-input"
                                    value={selectedUnit}
                                    onChange={(e) => {
                                        setSelectedUnit(e.target.value);
                                        setQuantity("");
                                        setError("");
                                    }}
                                    disabled={!product}
                                    required
                                >
                                    <option value="">Choose selling unit</option>

                                    {product && (
                                        <option value="base">
                                            {product.base_unit} (Base Unit) —{" "}
                                            {formatMoney(product.selling_price)}
                                        </option>
                                    )}

                                    {sellingOptions.map((option) => (
                                        <option
                                            key={option.id}
                                            value={option.id}
                                        >
                                            {option.name} —{" "}
                                            {formatMoney(option.selling_price)}
                                        </option>
                                    ))}
                                </select>

                                <small className="sales-field-hint">
                                    {product
                                        ? sellingOptions.length > 0
                                            ? "Choose a configured selling option."
                                            : "No custom options configured."
                                        : "Select a product first."}
                                </small>
                            </div>

                            <div className="col-12 col-lg-2">
                                <label className="form-label">
                                    Portions Sold
                                </label>

                                <input
                                    type="number"
                                    className="form-control sales-input"
                                    placeholder="Quantity"
                                    value={quantity}
                                    onChange={(e) => {
                                        setQuantity(e.target.value);
                                        setError("");
                                    }}
                                    min="1"
                                    max={maximumPortions}
                                    step="1"
                                    required
                                    disabled={!product || !selectedUnit}
                                />

                                <small className="sales-field-hint">
                                    {selectedUnit
                                        ? `Maximum: ${maximumPortions}`
                                        : "Select a selling unit first."}
                                </small>
                            </div>

                            <div className="col-12 col-lg-3">
                                <div className="sales-total-box">
                                    <span>Expected Sale Total</span>
                                    <h3>{formatMoney(total)}</h3>
                                    <small>Calculated automatically</small>
                                </div>
                            </div>
                        </div>

                        {/* PAYMENT METHOD */}
                        <div className="row g-3 mt-2">
                            <div className="col-12 col-md-4">
                                <label className="form-label">
                                    Payment Method
                                </label>

                                <select
                                    className="form-select sales-input"
                                    value={paymentMethod}
                                    onChange={(e) => {
                                        setPaymentMethod(e.target.value);
                                        setError("");
                                    }}
                                    required
                                >
                                    <option value="CASH">Cash</option>
                                    <option value="MPESA">M-Pesa</option>
                                </select>
                            </div>

                            {paymentMethod === "MPESA" && (
                                <div className="col-12 col-md-5">
                                    <label className="form-label">
                                        Customer M-Pesa Phone Number
                                    </label>

                                    <input
                                        type="tel"
                                        className="form-control sales-input"
                                        placeholder="e.g. 07XXXXXXXX"
                                        value={phoneNumber}
                                        onChange={(e) => {
                                            setPhoneNumber(e.target.value);
                                            setError("");
                                        }}
                                        required
                                    />

                                    <small className="sales-field-hint">
                                        Enter the number that should receive
                                        the STK Push.
                                    </small>
                                </div>
                            )}
                        </div>

                        {/* STOCK INFORMATION */}
                        {product && (
                            <div className="sales-stock-panel">
                                <div className="sales-stock-title">
                                    <i className="bi bi-box-seam"></i>
                                    <strong>Product Stock Information</strong>
                                </div>

                                <div className="row g-3">
                                    <div className="col-12 col-sm-4">
                                        <span>Available Stock</span>
                                        <strong>
                                            {formatQuantity(product.quantity)}{" "}
                                            {product.base_unit}
                                        </strong>
                                    </div>

                                    <div className="col-12 col-sm-4">
                                        <span>Selected Selling Unit</span>
                                        <strong>
                                            {isBaseUnitSelected
                                                ? product.base_unit
                                                : selectedSellingOption?.name || "Not selected"}
                                        </strong>
                                    </div>

                                    <div className="col-12 col-sm-4">
                                        <span>Maximum Portions</span>
                                        <strong>
                                            {selectedUnit
                                                ? maximumPortions
                                                : "—"}
                                        </strong>
                                    </div>
                                </div>

                                {selectedSellingOption && (
                                    <div className="sales-conversion-note">
                                        <i className="bi bi-info-circle me-2"></i>
                                        One {selectedSellingOption.name} uses{" "}
                                        {formatQuantity(selectedSellingOption.quantity)}{" "}
                                        {product.base_unit} of stock.
                                    </div>
                                )}
                            </div>
                        )}

                        <div className="sales-submit-row">
                            <button
                                type="submit"
                                className="btn btn-primary sales-submit-btn"
                                disabled={
                                    submitting ||
                                    !product ||
                                    !selectedUnit ||
                                    Boolean(activePaymentSaleId)
                                }
                            >
                                {submitting ? (
                                    <>
                                        <span className="spinner-border spinner-border-sm me-2"></span>
                                        Recording Sale...
                                    </>
                                ) : paymentMethod === "MPESA" ? (
                                    <>
                                        <i className="bi bi-phone me-2"></i>
                                        Record Sale & Send STK Push
                                    </>
                                ) : (
                                    <>
                                        <i className="bi bi-check-circle me-2"></i>
                                        Complete Cash Sale
                                    </>
                                )}
                            </button>
                        </div>
                    </form>
                </div>
            </section>

            {/* INDIVIDUAL SALES HISTORY */}
            <section className="sales-history-panel no-print">
                <div className="sales-history-heading">
                    <div>
                        <h5>
                            <i className="bi bi-clock-history me-2"></i>
                            Sales History
                        </h5>
                        <p>
                            Individual transactions for {selectedDate}.
                        </p>
                    </div>

                    <span className="sales-transaction-count">
                        {dailySales.length} Transactions
                    </span>
                </div>

                {sortedDailySales.length === 0 ? (
                    <div className="sales-empty-state">
                        <div className="sales-empty-icon">
                            <i className="bi bi-receipt"></i>
                        </div>
                        <h6>No sales recorded</h6>
                        <p>
                            There are no transactions for the selected date.
                        </p>
                    </div>
                ) : (
                    <div className="table-responsive">
                        <table className="table sales-table">
                            <thead>
                            <tr>
                                <th>Sale ID</th>
                                <th>Date & Time</th>
                                <th>Payment</th>
                                <th>Status</th>
                                <th>Portions</th>
                                <th>Total Amount</th>
                                <th className="text-center">Action</th>
                            </tr>
                            </thead>

                            <tbody>
                            {sortedDailySales.map((sale) => {
                                const itemCount = sale.items.reduce(
                                    (sum, item) =>
                                        sum + Number(item.quantity),
                                    0
                                );

                                return (
                                    <tr key={sale.id}>
                                        <td>
                                            <strong className="sale-id">
                                                #{sale.id}
                                            </strong>
                                        </td>

                                        <td>
                                            <div className="sale-date-cell">
                                                <i className="bi bi-calendar3"></i>
                                                {formatDateTime(sale.date_sold)}
                                            </div>
                                        </td>

                                        <td>{sale.payment_method || "CASH"}</td>

                                        <td>
                                                <span className={`badge ${
                                                    sale.payment_status === "PAID"
                                                        ? "bg-success"
                                                        : sale.payment_status === "PENDING"
                                                            ? "bg-warning text-dark"
                                                            : "bg-danger"
                                                }`}>
                                                    {getPaymentStatusLabel(sale.payment_status)}
                                                </span>
                                        </td>

                                        <td>
                                            {formatQuantity(itemCount)}
                                        </td>

                                        <td className="sale-amount">
                                            {formatMoney(sale.total_amount)}
                                        </td>

                                        <td className="text-center">
                                            <button
                                                className="btn btn-sm btn-outline-primary sales-view-btn"
                                                onClick={() => setSelectedSale(sale)}
                                            >
                                                <i className="bi bi-eye me-1"></i>
                                                View Details
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>

            {/* SALE DETAILS MODAL */}
            {selectedSale && (
                <div
                    className="modal d-block no-print sales-modal-backdrop"
                    tabIndex="-1"
                    onClick={(e) => {
                        if (e.target === e.currentTarget) {
                            setSelectedSale(null);
                        }
                    }}
                >
                    <div className="modal-dialog modal-lg modal-dialog-centered">
                        <div className="modal-content sales-modal-content">
                            <div className="modal-header">
                                <div>
                                    <span className="sales-modal-label">
                                        TRANSACTION DETAILS
                                    </span>

                                    <h5 className="modal-title fw-bold">
                                        Sale #{selectedSale.id}
                                    </h5>

                                    <small className="text-secondary">
                                        {formatDateTime(selectedSale.date_sold)}
                                    </small>
                                </div>

                                <button
                                    type="button"
                                    className="btn-close"
                                    onClick={() => setSelectedSale(null)}
                                ></button>
                            </div>

                            <div className="modal-body">
                                <div className="mb-3">
                                    <p className="mb-1">
                                        <strong>Payment method:</strong>{" "}
                                        {selectedSale.payment_method || "CASH"}
                                    </p>

                                    <p className="mb-0">
                                        <strong>Payment status:</strong>{" "}
                                        {getPaymentStatusLabel(selectedSale.payment_status)}
                                    </p>
                                </div>

                                <h6 className="fw-bold mb-3">
                                    Products Purchased
                                </h6>

                                <div className="table-responsive">
                                    <table className="table table-bordered align-middle sales-detail-table">
                                        <thead>
                                        <tr>
                                            <th>Product</th>
                                            <th>Quantity / Option</th>
                                            <th>Unit Price</th>
                                            <th>Subtotal</th>
                                        </tr>
                                        </thead>

                                        <tbody>
                                        {selectedSale.items.map((item, index) => (
                                            <tr key={index}>
                                                <td>
                                                    {getProductName(item.product)}
                                                </td>

                                                <td>
                                                    {getSaleItemDescription(item)}
                                                </td>

                                                <td>
                                                    {formatMoney(item.selling_price)}
                                                </td>

                                                <td>
                                                    {formatMoney(
                                                        Number(item.quantity) *
                                                        Number(item.selling_price)
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                        </tbody>
                                    </table>
                                </div>

                                <div className="sales-modal-total">
                                    <span>Transaction Total</span>
                                    <strong>
                                        {formatMoney(selectedSale.total_amount)}
                                    </strong>
                                </div>
                            </div>

                            <div className="modal-footer">
                                <button
                                    className="btn btn-light"
                                    onClick={() => setSelectedSale(null)}
                                >
                                    Close
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
