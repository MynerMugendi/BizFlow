
import { useEffect, useMemo, useState } from "react";
import API from "../services/api";
import "../CSS/Reports.css";

const KENYA_TIMEZONE = "Africa/Nairobi";

function getKenyaDate(date = new Date()) {
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: KENYA_TIMEZONE,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).formatToParts(date);

    const values = {};
    parts.forEach((part) => {
        values[part.type] = part.value;
    });

    return `${values.year}-${values.month}-${values.day}`;
}

function formatCurrency(amount) {
    return `KSh ${Number(amount || 0).toLocaleString("en-KE", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;
}

function formatQuantity(value) {
    return Number(value || 0).toLocaleString("en-KE", {
        maximumFractionDigits: 3,
    });
}

function formatDateTime(value) {
    if (!value) return "—";

    return new Date(value).toLocaleString("en-KE", {
        timeZone: KENYA_TIMEZONE,
        dateStyle: "medium",
        timeStyle: "short",
    });
}

function getArray(data) {
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.results)) return data.results;
    return [];
}

export default function Reports() {
    const [report, setReport] = useState(null);
    const [sales, setSales] = useState([]);
    const [expenses, setExpenses] = useState([]);
    const [products, setProducts] = useState([]);

    const [selectedDate, setSelectedDate] = useState(
        getKenyaDate()
    );

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchReport = async () => {
        try {
            setLoading(true);
            setError("");

            const [
                reportResponse,
                salesResponse,
                expensesResponse,
                productsResponse,
            ] = await Promise.all([
                API.get("reports/profit/"),
                API.get("sales/"),
                API.get("expenses/"),
                API.get("products/"),
            ]);

            setReport(reportResponse.data);
            setSales(getArray(salesResponse.data));
            setExpenses(getArray(expensesResponse.data));
            setProducts(getArray(productsResponse.data));

        } catch (err) {
            console.error("Error loading reports:", err);
            setError(
                "Could not load business reports. Please check your connection and try again."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchReport();
    }, []);

    // Filter sales for the selected date.
    const dailySales = useMemo(() => {
        return sales
            .filter(
                (sale) =>
                    getKenyaDate(new Date(sale.date_sold)) === selectedDate
            )
            .sort(
                (a, b) =>
                    new Date(a.date_sold) - new Date(b.date_sold)
            );
    }, [sales, selectedDate]);

    // Filter expenses for the selected date.
    const dailyExpenses = useMemo(() => {
        return expenses
            .filter(
                (expense) =>
                    getKenyaDate(new Date(expense.date_recorded)) ===
                    selectedDate
            )
            .sort(
                (a, b) =>
                    new Date(a.date_recorded) -
                    new Date(b.date_recorded)
            );
    }, [expenses, selectedDate]);

    // Calculate daily financial figures.
    const dailyRevenue = dailySales.reduce(
        (total, sale) =>
            total + Number(sale.total_amount || 0),
        0
    );

    const dailyCost = dailySales.reduce(
        (total, sale) => {
            const saleCost = (sale.items || []).reduce(
                (itemTotal, item) =>
                    itemTotal +
                    Number(item.quantity || 0) *
                    Number(item.buying_price || 0),
                0
            );

            return total + saleCost;
        },
        0
    );

    const dailyGrossProfit = dailyRevenue - dailyCost;

    const dailyExpenseTotal = dailyExpenses.reduce(
        (total, expense) =>
            total + Number(expense.amount || 0),
        0
    );

    const dailyNetProfit = dailyGrossProfit - dailyExpenseTotal;

    const dailyItemsSold = dailySales.reduce(
        (total, sale) =>
            total +
            (sale.items || []).reduce(
                (itemTotal, item) =>
                    itemTotal + Number(item.quantity || 0),
                0
            ),
        0
    );

    // Product lookup for transaction details.
    const productMap = useMemo(() => {
        const map = {};

        products.forEach((product) => {
            map[product.id] = product;
        });

        return map;
    }, [products]);

    const getItemName = (item) => {
        const product = productMap[item.product];

        return product?.name || `Product #${item.product}`;
    };

    const getUnitName = (item) => {
        if (!item.product_unit) {
            const product = productMap[item.product];
            return product?.base_unit || "Base unit";
        }

        const product = productMap[item.product];

        const option = product?.selling_options?.find(
            (unit) => unit.id === item.product_unit
        );

        return option?.name || "Selling option";
    };

    // Group expenses by category.
    const expenseBreakdown = useMemo(() => {
        const grouped = {};

        dailyExpenses.forEach((expense) => {
            const category = expense.category || "Other";

            grouped[category] =
                (grouped[category] || 0) +
                Number(expense.amount || 0);
        });

        return Object.entries(grouped);
    }, [dailyExpenses]);

    const reportCards = report
        ? [
            {
                title: "Total Revenue",
                value: report.total_revenue,
                description: "Revenue from all recorded sales",
                icon: "bi-cash-stack",
                color: "primary",
            },
            {
                title: "Cost of Goods Sold",
                value: report.cost_of_goods_sold,
                description: "Total cost of products sold",
                icon: "bi-box-seam",
                color: "warning",
            },
            {
                title: "Gross Profit",
                value: report.gross_profit,
                description: "Revenue minus product costs",
                icon: "bi-graph-up-arrow",
                color: "info",
            },
            {
                title: "Total Expenses",
                value: report.total_expenses,
                description: "All recorded business expenses",
                icon: "bi-wallet2",
                color: "danger",
            },
            {
                title: "Net Profit",
                value: report.net_profit,
                description: "Profit after all expenses",
                icon: "bi-piggy-bank",
                color:
                    Number(report.net_profit) >= 0
                        ? "success"
                        : "danger",
            },
        ]
        : [];

    const printReport = () => {
        window.print();
    };

    if (loading) {
        return (
            <div className="container-fluid text-center py-5">
                <div
                    className="spinner-border text-primary"
                    role="status"
                >
                    <span className="visually-hidden">
                        Loading...
                    </span>
                </div>

                <p className="text-muted mt-3">
                    Loading business reports...
                </p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="container-fluid p-4">
                <div className="alert alert-danger">
                    <i className="bi bi-exclamation-triangle me-2"></i>
                    {error}

                    <button
                        className="btn btn-sm btn-outline-danger ms-3"
                        onClick={fetchReport}
                    >
                        Retry
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="container-fluid p-4">

            {/* Page heading */}
            <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-4 no-print">
                <div>
                    <h2 className="fw-bold text-primary">
                        Business Reports
                    </h2>

                    <p className="text-muted mb-0">
                        Monitor daily sales, expenses and business profits.
                    </p>
                </div>

                <button
                    className="btn btn-outline-primary"
                    onClick={fetchReport}
                    disabled={loading}
                >
                    <i className="bi bi-arrow-clockwise me-2"></i>
                    Refresh Reports
                </button>
            </div>

            {/* Daily report */}
            <div className="card border-0 shadow-sm mb-4">

                {/* Daily report heading */}
                <div className="card-header bg-white p-4 no-print">
                    <div className="d-flex justify-content-between align-items-center flex-wrap gap-3">
                        <div>
                            <h4 className="fw-bold mb-1">
                                <i className="bi bi-calendar-day text-primary me-2"></i>
                                Daily Business Report
                            </h4>

                            <p className="text-muted mb-0">
                                Review your business performance for any day.
                            </p>
                        </div>

                        <button
                            className="btn btn-primary"
                            onClick={printReport}
                        >
                            <i className="bi bi-printer me-2"></i>
                            Print Daily Report
                        </button>
                    </div>
                </div>

                <div className="card-body p-4">

                    {/* Printable heading */}
                    <div className="print-only text-center mb-4">
                        <h2 className="fw-bold">BIZFLOW</h2>
                        <h4>DAILY BUSINESS REPORT</h4>
                        <p className="mb-0">
                            Business performance summary
                        </p>
                    </div>

                    {/* Date selector */}
                    <div className="row align-items-end g-3 mb-4 no-print">
                        <div className="col-md-4">
                            <label className="form-label fw-semibold">
                                Select Report Date
                            </label>

                            <input
                                type="date"
                                className="form-control"
                                value={selectedDate}
                                max={getKenyaDate()}
                                onChange={(e) =>
                                    setSelectedDate(e.target.value)
                                }
                            />
                        </div>

                        <div className="col-md-8 d-flex gap-2 flex-wrap">
                            <button
                                className="btn btn-outline-primary"
                                onClick={() =>
                                    setSelectedDate(getKenyaDate())
                                }
                            >
                                Today
                            </button>

                            <button
                                className="btn btn-outline-secondary"
                                onClick={() => {
                                    const yesterday = new Date();
                                    yesterday.setDate(
                                        yesterday.getDate() - 1
                                    );
                                    setSelectedDate(
                                        getKenyaDate(yesterday)
                                    );
                                }}
                            >
                                Yesterday
                            </button>
                        </div>
                    </div>

                    <div className="mb-4">
                        <h5 className="fw-bold">
                            Report for: {selectedDate}
                        </h5>

                        <small className="text-muted">
                            All times are in East Africa Time (EAT).
                        </small>
                    </div>

                    {/* Daily statistics */}
                    <div className="row g-3 mb-4">
                        {[
                            {
                                title: "Total Revenue",
                                value: formatCurrency(dailyRevenue),
                                icon: "bi-cash-stack",
                                color: "primary",
                            },
                            {
                                title: "Transactions",
                                value: dailySales.length,
                                icon: "bi-receipt",
                                color: "info",
                            },
                            {
                                title: "Items Sold",
                                value: formatQuantity(dailyItemsSold),
                                icon: "bi-box-seam",
                                color: "warning",
                            },
                            {
                                title: "Gross Profit",
                                value: formatCurrency(dailyGrossProfit),
                                icon: "bi-graph-up-arrow",
                                color: "success",
                            },
                        ].map((card) => (
                            <div
                                className="col-12 col-sm-6 col-xl-3"
                                key={card.title}
                            >
                                <div className="card border-0 bg-light h-100">
                                    <div className="card-body">
                                        <div className="d-flex justify-content-between align-items-center">
                                            <div>
                                                <p className="text-muted mb-2">
                                                    {card.title}
                                                </p>

                                                <h5 className="fw-bold mb-0">
                                                    {card.value}
                                                </h5>
                                            </div>

                                            <i
                                                className={`bi ${card.icon} fs-3 text-${card.color}`}
                                            ></i>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Daily financial summary */}
                    <h5 className="fw-bold mb-3">
                        Daily Profit and Loss
                    </h5>

                    <div className="table-responsive mb-4">
                        <table className="table table-bordered align-middle">
                            <tbody>
                            <tr>
                                <td>Total Revenue</td>
                                <td className="text-end fw-semibold">
                                    {formatCurrency(dailyRevenue)}
                                </td>
                            </tr>

                            <tr>
                                <td>Cost of Goods Sold</td>
                                <td className="text-end">
                                    {formatCurrency(dailyCost)}
                                </td>
                            </tr>

                            <tr className="table-light">
                                <td className="fw-bold">
                                    Gross Profit
                                </td>
                                <td className="text-end fw-bold">
                                    {formatCurrency(dailyGrossProfit)}
                                </td>
                            </tr>

                            <tr>
                                <td>Operating Expenses</td>
                                <td className="text-end">
                                    {formatCurrency(dailyExpenseTotal)}
                                </td>
                            </tr>

                            <tr className="table-light">
                                <td className="fw-bold">
                                    Net Profit
                                </td>
                                <td
                                    className={`text-end fw-bold ${
                                        dailyNetProfit >= 0
                                            ? "text-success"
                                            : "text-danger"
                                    }`}
                                >
                                    {formatCurrency(dailyNetProfit)}
                                </td>
                            </tr>
                            </tbody>
                        </table>
                    </div>

                    {/* Sales transactions */}
                    <h5 className="fw-bold mb-3">
                        <i className="bi bi-receipt me-2 text-primary"></i>
                        Daily Sales Transactions
                    </h5>

                    {dailySales.length === 0 ? (
                        <div className="alert alert-light border">
                            No sales were recorded on this date.
                        </div>
                    ) : (
                        dailySales.map((sale) => (
                            <div
                                className="card border mb-3"
                                key={sale.id}
                            >
                                <div className="card-header bg-light d-flex justify-content-between flex-wrap gap-2">
                                    <span className="fw-semibold">
                                        Sale #{sale.id}
                                    </span>

                                    <span className="text-muted">
                                        {formatDateTime(sale.date_sold)}
                                    </span>

                                    <span className="fw-bold text-success">
                                        {formatCurrency(sale.total_amount)}
                                    </span>
                                </div>

                                <div className="table-responsive">
                                    <table className="table table-sm mb-0">
                                        <thead>
                                        <tr>
                                            <th>Product</th>
                                            <th>Selling Unit</th>
                                            <th className="text-end">
                                                Quantity
                                            </th>
                                            <th className="text-end">
                                                Unit Price
                                            </th>
                                            <th className="text-end">
                                                Subtotal
                                            </th>
                                        </tr>
                                        </thead>

                                        <tbody>
                                        {(sale.items || []).map(
                                            (item, index) => (
                                                <tr key={`${sale.id}-${index}`}>
                                                    <td>
                                                        {getItemName(item)}
                                                    </td>

                                                    <td>
                                                        {getUnitName(item)}
                                                    </td>

                                                    <td className="text-end">
                                                        {formatQuantity(item.quantity)}
                                                    </td>

                                                    <td className="text-end">
                                                        {formatCurrency(item.selling_price)}
                                                    </td>

                                                    <td className="text-end">
                                                        {formatCurrency(
                                                            Number(item.quantity || 0) *
                                                            Number(item.selling_price || 0)
                                                        )}
                                                    </td>
                                                </tr>
                                            )
                                        )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        ))
                    )}

                    {/* Expense breakdown */}
                    <h5 className="fw-bold mt-4 mb-3">
                        <i className="bi bi-wallet2 me-2 text-warning"></i>
                        Daily Expense Breakdown
                    </h5>

                    {dailyExpenses.length === 0 ? (
                        <div className="alert alert-light border">
                            No expenses were recorded on this date.
                        </div>
                    ) : (
                        <div className="table-responsive mb-4">
                            <table className="table table-hover table-bordered align-middle">
                                <thead className="table-light">
                                <tr>
                                    <th>Description</th>
                                    <th>Category</th>
                                    <th>Date Recorded</th>
                                    <th className="text-end">
                                        Amount
                                    </th>
                                </tr>
                                </thead>

                                <tbody>
                                {dailyExpenses.map((expense) => (
                                    <tr key={expense.id}>
                                        <td>{expense.description}</td>
                                        <td>{expense.category}</td>
                                        <td>
                                            {formatDateTime(
                                                expense.date_recorded
                                            )}
                                        </td>
                                        <td className="text-end fw-semibold">
                                            {formatCurrency(expense.amount)}
                                        </td>
                                    </tr>
                                ))}
                                </tbody>

                                <tfoot className="table-light">
                                <tr>
                                    <td
                                        colSpan="3"
                                        className="fw-bold"
                                    >
                                        Total Expenses
                                    </td>

                                    <td className="text-end fw-bold">
                                        {formatCurrency(dailyExpenseTotal)}
                                    </td>
                                </tr>
                                </tfoot>
                            </table>
                        </div>
                    )}

                    {/* Expense categories */}
                    {expenseBreakdown.length > 0 && (
                        <>
                            <h6 className="fw-bold mb-3">
                                Expenses by Category
                            </h6>

                            <div className="table-responsive mb-4">
                                <table className="table table-sm table-bordered">
                                    <thead className="table-light">
                                    <tr>
                                        <th>Category</th>
                                        <th className="text-end">
                                            Amount
                                        </th>
                                    </tr>
                                    </thead>

                                    <tbody>
                                    {expenseBreakdown.map(
                                        ([category, amount]) => (
                                            <tr key={category}>
                                                <td>{category}</td>
                                                <td className="text-end">
                                                    {formatCurrency(amount)}
                                                </td>
                                            </tr>
                                        )
                                    )}
                                    </tbody>
                                </table>
                            </div>
                        </>
                    )}

                    {/* Printable footer */}
                    <div className="print-only mt-5">
                        <div className="row">
                            <div className="col-6">
                                <p>Prepared by: __________________</p>
                            </div>

                            <div className="col-6 text-end">
                                <p>Signature: __________________</p>
                            </div>
                        </div>

                        <p className="text-center mt-4">
                            Generated by BizFlow Business Management System
                        </p>
                    </div>
                </div>
            </div>

            {/* All-time financial report */}
            <div className="no-print">
                <div className="mb-3">
                    <h4 className="fw-bold">
                        Overall Financial Performance
                    </h4>

                    <p className="text-muted">
                        Financial figures from all recorded sales and expenses.
                    </p>
                </div>

                <div className="row g-3 mb-4">
                    {reportCards.map((card) => (
                        <div
                            className="col-md-6 col-xl-4"
                            key={card.title}
                        >
                            <div className="card shadow-sm border-0 h-100">
                                <div className="card-body">
                                    <div className="d-flex justify-content-between align-items-start">
                                        <div>
                                            <p className="text-muted mb-2">
                                                {card.title}
                                            </p>

                                            <h4
                                                className={`fw-bold text-${card.color}`}
                                            >
                                                {formatCurrency(card.value)}
                                            </h4>

                                            <small className="text-muted">
                                                {card.description}
                                            </small>
                                        </div>

                                        <div
                                            className={`bg-${card.color} bg-opacity-10 rounded p-3`}
                                        >
                                            <i
                                                className={`bi ${card.icon} fs-4 text-${card.color}`}
                                            ></i>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                <div className="card shadow-sm border-0">
                    <div className="card-header bg-white py-3">
                        <h5 className="mb-0 fw-bold">
                            Overall Financial Summary
                        </h5>
                    </div>

                    <div className="card-body">
                        <div className="table-responsive">
                            <table className="table table-hover align-middle">
                                <tbody>
                                <tr>
                                    <td>Total Revenue</td>
                                    <td className="text-end fw-semibold">
                                        {formatCurrency(report?.total_revenue)}
                                    </td>
                                </tr>

                                <tr>
                                    <td>Cost of Goods Sold</td>
                                    <td className="text-end">
                                        {formatCurrency(report?.cost_of_goods_sold)}
                                    </td>
                                </tr>

                                <tr className="table-light">
                                    <td className="fw-bold">
                                        Gross Profit
                                    </td>
                                    <td className="text-end fw-bold">
                                        {formatCurrency(report?.gross_profit)}
                                    </td>
                                </tr>

                                <tr>
                                    <td>Total Expenses</td>
                                    <td className="text-end">
                                        {formatCurrency(report?.total_expenses)}
                                    </td>
                                </tr>

                                <tr className="table-light">
                                    <td className="fw-bold">
                                        Net Profit
                                    </td>
                                    <td
                                        className={`text-end fw-bold ${
                                            Number(report?.net_profit) >= 0
                                                ? "text-success"
                                                : "text-danger"
                                        }`}
                                    >
                                        {formatCurrency(report?.net_profit)}
                                    </td>
                                </tr>
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>

            {/* Print styles */}
            <style>{`
                .print-only {
                    display: none;
                }

                @media print {
                    @page {
                        size: A4;
                        margin: 12mm;
                    }

                    body {
                        background: white !important;
                    }

                    body * {
                        visibility: hidden;
                    }

                    .card,
                    .card * {
                        visibility: visible;
                    }

                    .container-fluid {
                        padding: 0 !important;
                    }

                    .container-fluid > .card {
                        box-shadow: none !important;
                        border: none !important;
                    }

                    .no-print {
                        display: none !important;
                    }

                    .print-only {
                        display: block !important;
                    }

                    .card {
                        break-inside: avoid;
                    }

                    table {
                        font-size: 11px;
                    }

                    .table-responsive {
                        overflow: visible !important;
                    }

                    .text-muted {
                        color: #555 !important;
                    }
                }
            `}</style>
        </div>
    );
}
