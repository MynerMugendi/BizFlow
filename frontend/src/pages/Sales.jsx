
import { useEffect, useState } from "react";
import API from "../services/api";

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

export default function Sales() {
    const [products, setProducts] = useState([]);
    const [sales, setSales] = useState([]);

    const [selectedProduct, setSelectedProduct] = useState("");
    const [selectedUnit, setSelectedUnit] = useState("");
    const [quantity, setQuantity] = useState("");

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

            setProducts(Array.isArray(productsResponse.data)
                ? productsResponse.data
                : productsResponse.data.results || []);

            setSales(Array.isArray(salesResponse.data)
                ? salesResponse.data
                : salesResponse.data.results || []);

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

    // Selected product.
    const product = products.find(
        (item) => item.id === Number(selectedProduct)
    );

    // Selling options.
    const sellingOptions = product?.selling_options || [];

    // Base unit selection.
    const isBaseUnitSelected = selectedUnit === "base";

    // Selected selling option.
    const selectedSellingOption = sellingOptions.find(
        (option) => option.id === Number(selectedUnit)
    );

    // Price per portion.
    const unitPrice = isBaseUnitSelected
        ? Number(product?.selling_price || 0)
        : selectedSellingOption
            ? Number(selectedSellingOption.selling_price)
            : 0;

    // Stock consumed by one portion.
    const stockPerPortion = isBaseUnitSelected
        ? 1
        : selectedSellingOption
            ? Number(selectedSellingOption.quantity)
            : 0;

    // Maximum portions available.
    const maximumPortions =
        product && stockPerPortion > 0
            ? Math.floor(
                (Number(product.quantity) + 0.000000001) /
                stockPerPortion
            )
            : 0;

    // Expected total.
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

    // Daily sales.
    const dailySales = sales.filter(
        (sale) =>
            getKenyaDate(new Date(sale.date_sold)) === selectedDate
    );

    // Daily revenue.
    const dailyRevenue = dailySales.reduce(
        (sum, sale) => sum + Number(sale.total_amount),
        0
    );

    // Daily portions sold.
    const dailyItems = dailySales.reduce(
        (sum, sale) =>
            sum +
            sale.items.reduce(
                (itemSum, item) => itemSum + Number(item.quantity),
                0
            ),
        0
    );

    // Sort sales newest first.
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

        try {
            setSubmitting(true);

            const saleItem = {
                product: product.id,
                quantity: saleQuantity,
            };

            // Attach product_unit for configured selling options.
            if (selectedSellingOption) {
                saleItem.product_unit = selectedSellingOption.id;
            }

            const response = await API.post("sales/", {
                items: [saleItem],
            });

            setMessage(
                `Sale recorded successfully! Sale ID: ${response.data.id}`
            );

            setQuantity("");
            setSelectedProduct("");
            setSelectedUnit("");

            setSelectedDate(getKenyaDate(new Date()));

            await fetchData();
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
            <div className="text-center py-5">
                <div className="spinner-border text-primary"></div>
                <p className="text-secondary mt-2">
                    Loading sales...
                </p>
            </div>
        );
    }

    return (
        <div className="container-fluid p-4">

            {/* PRINT STYLES */}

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

                    <p>
                        Business Date: {formatReportDate(selectedDate)}
                    </p>

                    <p>
                        Generated: {formatDateTime(new Date().toISOString())}
                    </p>

                    <hr />
                </div>

                <h5 className="fw-bold mb-3">
                    Daily Performance
                </h5>

                <table className="mb-4">
                    <tbody>
                    <tr>
                        <th>Total Revenue</th>
                        <td>{formatMoney(dailyRevenue)}</td>
                    </tr>

                    <tr>
                        <th>Number of Transactions</th>
                        <td>{dailySales.length}</td>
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

                            <h6 className="fw-bold">
                                Sale #{sale.id}
                            </h6>

                            <p>
                                Date & Time: {formatDateTime(sale.date_sold)}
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

                                <tfoot>
                                <tr>
                                    <th colSpan="3">
                                        Transaction Total
                                    </th>
                                    <th>
                                        {formatMoney(sale.total_amount)}
                                    </th>
                                </tr>
                                </tfoot>
                            </table>
                        </div>
                    ))
                )}

                <hr />

                <div className="text-end">
                    <h4 className="fw-bold">
                        TOTAL DAILY SALES: {formatMoney(dailyRevenue)}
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

            <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-3 no-print">
                <div>
                    <h2 className="fw-bold text-primary">
                        Sales Management
                    </h2>

                    <p className="text-secondary mb-0">
                        Record and monitor every business transaction.
                    </p>
                </div>

                <button
                    className="btn btn-outline-primary"
                    onClick={fetchData}
                >
                    <i className="bi bi-arrow-clockwise me-2"></i>
                    Refresh Sales
                </button>
            </div>

            {/* SUCCESS MESSAGE */}

            {message && (
                <div className="alert alert-success alert-dismissible fade show no-print">
                    <i className="bi bi-check-circle me-2"></i>
                    {message}

                    <button
                        type="button"
                        className="btn-close"
                        onClick={() => setMessage("")}
                    ></button>
                </div>
            )}

            {/* ERROR MESSAGE */}

            {error && (
                <div className="alert alert-danger alert-dismissible fade show no-print">
                    <i className="bi bi-exclamation-triangle me-2"></i>
                    {error}

                    <button
                        type="button"
                        className="btn-close"
                        onClick={() => setError("")}
                    ></button>
                </div>
            )}

            {/* DAILY SALES OVERVIEW */}

            <div className="card border-0 shadow-sm mb-4 no-print">
                <div className="card-body p-4">

                    <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-4">
                        <div>
                            <h5 className="fw-bold mb-1">
                                Daily Sales Overview
                            </h5>

                            <p className="text-secondary mb-0">
                                View sales performance for a particular day.
                            </p>
                        </div>

                        <div>
                            <label className="form-label fw-semibold">
                                Select Date
                            </label>

                            <input
                                type="date"
                                className="form-control"
                                value={selectedDate}
                                onChange={(e) => setSelectedDate(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="d-flex justify-content-end mb-3">
                        <button
                            className="btn btn-success"
                            onClick={() => window.print()}
                        >
                            <i className="bi bi-printer me-2"></i>
                            Print Daily Summary
                        </button>
                    </div>

                    <div className="row g-3">

                        <div className="col-12 col-md-4">
                            <div className="bg-primary bg-opacity-10 rounded p-3 h-100">
                                <div className="text-primary mb-2">
                                    <i className="bi bi-cash-stack fs-3"></i>
                                </div>

                                <p className="text-secondary mb-1">
                                    Total Sales
                                </p>

                                <h4 className="fw-bold text-primary">
                                    {formatMoney(dailyRevenue)}
                                </h4>
                            </div>
                        </div>

                        <div className="col-12 col-md-4">
                            <div className="bg-success bg-opacity-10 rounded p-3 h-100">
                                <div className="text-success mb-2">
                                    <i className="bi bi-receipt fs-3"></i>
                                </div>

                                <p className="text-secondary mb-1">
                                    Transactions
                                </p>

                                <h4 className="fw-bold text-success">
                                    {dailySales.length}
                                </h4>
                            </div>
                        </div>

                        <div className="col-12 col-md-4">
                            <div className="bg-warning bg-opacity-10 rounded p-3 h-100">
                                <div className="text-warning mb-2">
                                    <i className="bi bi-box-seam fs-3"></i>
                                </div>

                                <p className="text-secondary mb-1">
                                    Portions Sold
                                </p>

                                <h4 className="fw-bold text-dark">
                                    {formatQuantity(dailyItems)}
                                </h4>
                            </div>
                        </div>

                    </div>
                </div>
            </div>

            {/* RECORD NEW SALE */}

            <div className="card border-0 shadow-sm mb-4 no-print">

                <div className="card-header bg-white p-3">
                    <h5 className="fw-bold mb-0">
                        <i className="bi bi-cart-plus text-primary me-2"></i>
                        Record New Sale
                    </h5>
                </div>

                <div className="card-body p-4">

                    <form onSubmit={handleSubmit}>

                        <div className="row g-3 align-items-end">

                            {/* PRODUCT SELECTOR */}

                            <div className="col-12 col-md-4">
                                <label className="form-label fw-semibold">
                                    Select Product
                                </label>

                                <select
                                    className="form-select"
                                    value={selectedProduct}
                                    onChange={(e) => {
                                        setSelectedProduct(e.target.value);
                                        setSelectedUnit("");
                                        setQuantity("");
                                        setError("");
                                    }}
                                    required
                                >
                                    <option value="">
                                        Choose a product
                                    </option>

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
                            </div>

                            {/* DYNAMIC SELLING UNIT DROPDOWN */}

                            <div className="col-12 col-md-3">
                                <label className="form-label fw-semibold">
                                    Selling Unit
                                </label>

                                <select
                                    className="form-select"
                                    value={selectedUnit}
                                    onChange={(e) => {
                                        setSelectedUnit(e.target.value);
                                        setQuantity("");
                                        setError("");
                                    }}
                                    disabled={!product}
                                    required
                                >
                                    <option value="">
                                        Choose selling unit
                                    </option>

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

                                {product && sellingOptions.length === 0 && (
                                    <small className="text-muted">
                                        No custom selling options configured.
                                    </small>
                                )}
                            </div>

                            {/* QUANTITY */}

                            <div className="col-12 col-md-2">
                                <label className="form-label fw-semibold">
                                    Portions Sold
                                </label>

                                <input
                                    type="number"
                                    className="form-control"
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
                            </div>

                            {/* TOTAL */}

                            <div className="col-12 col-md-3">
                                <div className="alert alert-primary mb-0">
                                    <small>Total Sale Amount</small>

                                    <h4 className="fw-bold mb-0">
                                        {formatMoney(total)}
                                    </h4>
                                </div>
                            </div>

                            {/* STOCK INFORMATION */}

                            <div className="col-12">

                                {product && (
                                    <div className="alert alert-light border small mb-3">

                                        <div>
                                            <strong>Available stock:</strong>{" "}
                                            {formatQuantity(product.quantity)}{" "}
                                            {product.base_unit}
                                        </div>

                                        {isBaseUnitSelected && (
                                            <div className="mt-1">
                                                <strong>Selected unit:</strong>{" "}
                                                {product.base_unit} (Base Unit)
                                            </div>
                                        )}

                                        {selectedSellingOption && (
                                            <div className="mt-1">
                                                <strong>Selected option:</strong>{" "}
                                                {selectedSellingOption.name}
                                                {" — "}
                                                {formatQuantity(
                                                    selectedSellingOption.quantity
                                                )}{" "}
                                                {product.base_unit} per portion
                                            </div>
                                        )}

                                        {selectedUnit && (
                                            <div className="mt-1">
                                                <strong>Maximum portions available:</strong>{" "}
                                                {formatQuantity(maximumPortions)}
                                            </div>
                                        )}

                                    </div>
                                )}

                                <button
                                    type="submit"
                                    className="btn btn-primary"
                                    disabled={
                                        submitting ||
                                        !product ||
                                        !selectedUnit
                                    }
                                >
                                    {submitting ? (
                                        <>
                                            <span className="spinner-border spinner-border-sm me-2"></span>
                                            Recording Sale...
                                        </>
                                    ) : (
                                        <>
                                            <i className="bi bi-check-circle me-2"></i>
                                            Complete Sale
                                        </>
                                    )}
                                </button>
                            </div>

                        </div>
                    </form>
                </div>
            </div>

            {/* INDIVIDUAL SALES HISTORY */}

            <div className="card border-0 shadow-sm no-print">

                <div className="card-header bg-white p-3 d-flex justify-content-between align-items-center flex-wrap gap-2">

                    <div>
                        <h5 className="fw-bold mb-1">
                            Individual Sales History
                        </h5>

                        <small className="text-secondary">
                            Transactions for {selectedDate}
                        </small>
                    </div>

                    <span className="badge bg-primary">
                        {dailySales.length} Transactions
                    </span>

                </div>

                <div className="card-body p-0">

                    {sortedDailySales.length === 0 ? (
                        <div className="text-center py-5">

                            <i className="bi bi-receipt text-secondary fs-1"></i>

                            <h6 className="mt-3 fw-bold">
                                No sales recorded
                            </h6>

                            <p className="text-secondary mb-0">
                                There are no transactions for this date.
                            </p>

                        </div>
                    ) : (

                        <div className="table-responsive">

                            <table className="table table-hover align-middle mb-0">

                                <thead className="table-light">
                                <tr>
                                    <th>Sale ID</th>
                                    <th>Date & Time</th>
                                    <th>Portions</th>
                                    <th>Total Amount</th>
                                    <th>Action</th>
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

                                            <td className="fw-semibold">
                                                #{sale.id}
                                            </td>

                                            <td>
                                                {formatDateTime(sale.date_sold)}
                                            </td>

                                            <td>
                                                {formatQuantity(itemCount)}
                                            </td>

                                            <td className="fw-bold text-success">
                                                {formatMoney(sale.total_amount)}
                                            </td>

                                            <td>
                                                <button
                                                    className="btn btn-sm btn-outline-primary"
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

                </div>
            </div>

            {/* SALE DETAILS MODAL */}

            {selectedSale && (

                <div
                    className="modal d-block no-print"
                    tabIndex="-1"
                    style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
                >

                    <div className="modal-dialog modal-lg modal-dialog-centered">

                        <div className="modal-content">

                            <div className="modal-header">

                                <div>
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

                                <h6 className="fw-bold mb-3">
                                    Products Purchased
                                </h6>

                                <div className="table-responsive">

                                    <table className="table table-bordered align-middle">

                                        <thead className="table-light">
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

                                <div className="d-flex justify-content-between align-items-center bg-light p-3 rounded">

                                    <strong>Transaction Total</strong>

                                    <h5 className="fw-bold text-success mb-0">
                                        {formatMoney(selectedSale.total_amount)}
                                    </h5>

                                </div>
                            </div>

                            <div className="modal-footer">

                                <button
                                    className="btn btn-secondary"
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
