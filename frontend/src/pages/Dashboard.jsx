
import "../CSS/Dashboard.css";
import { useEffect, useState } from "react";
import API from "../services/api";

const KENYA_TIMEZONE = "Africa/Nairobi";

function getKenyaDate(date) {
    return new Intl.DateTimeFormat("en-CA", {
        timeZone: KENYA_TIMEZONE,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).format(date);
}

function formatMoney(value) {
    return `KSh ${Number(value || 0).toLocaleString("en-KE", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;
}

function getArray(data) {
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.results)) return data.results;
    return [];
}

function formatDate(date) {
    if (!date) return "—";

    return new Date(date).toLocaleString("en-KE", {
        timeZone: KENYA_TIMEZONE,
        dateStyle: "medium",
        timeStyle: "short",
    });
}

function formatQuantity(value) {
    return Number(value || 0).toLocaleString("en-KE", {
        maximumFractionDigits: 3,
    });
}

export default function Dashboard() {
    const [report, setReport] = useState(null);
    const [sales, setSales] = useState([]);
    const [products, setProducts] = useState([]);
    const [expenses, setExpenses] = useState([]);
    const [lowStockThreshold, setLowStockThreshold] = useState(5);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let mounted = true;

        async function loadDashboard() {
            try {
                const [
                    reportResponse,
                    salesResponse,
                    productsResponse,
                    expensesResponse,
                    settingsResponse,
                ] = await Promise.all([
                    API.get("reports/profit/"),
                    API.get("sales/"),
                    API.get("products/"),
                    API.get("expenses/"),
                    API.get("settings/"),
                ]);

                if (!mounted) return;

                setReport(reportResponse.data);
                setSales(getArray(salesResponse.data));
                setProducts(getArray(productsResponse.data));
                setExpenses(getArray(expensesResponse.data));

                setLowStockThreshold(
                    Number(settingsResponse.data.low_stock_threshold ?? 5)
                );
            } catch (err) {
                console.error("Dashboard loading error:", err);

                if (mounted) {
                    setError(
                        "Could not load dashboard data. Please check your connection and try again."
                    );
                }
            } finally {
                if (mounted) {
                    setLoading(false);
                }
            }
        }

        loadDashboard();

        return () => {
            mounted = false;
        };
    }, []);

    const today = getKenyaDate(new Date());

    const todaysSales = sales.filter(
        (sale) => getKenyaDate(new Date(sale.date_sold)) === today
    );

    const todaysExpenses = expenses.filter(
        (expense) =>
            getKenyaDate(new Date(expense.date_recorded)) === today
    );

    const todayRevenue = todaysSales.reduce(
        (total, sale) => total + Number(sale.total_amount || 0),
        0
    );

    const todayCost = todaysSales.reduce((total, sale) => {
        const saleCost = (sale.items || []).reduce(
            (itemTotal, item) =>
                itemTotal +
                Number(item.quantity || 0) *
                Number(item.buying_price || 0),
            0
        );

        return total + saleCost;
    }, 0);

    const todayGrossProfit = todayRevenue - todayCost;

    const todayExpenses = todaysExpenses.reduce(
        (total, expense) => total + Number(expense.amount || 0),
        0
    );

    const todayNetProfit = todayGrossProfit - todayExpenses;

    const lowStockProducts = products.filter(
        (product) =>
            Number(product.quantity || 0) <= lowStockThreshold
    );

    const recentSales = [...sales]
        .sort(
            (a, b) =>
                new Date(b.date_sold) - new Date(a.date_sold)
        )
        .slice(0, 5);

    const todayStatistics = [
        {
            title: "Today's Revenue",
            value: formatMoney(todayRevenue),
            icon: "bi-cash-stack",
            tone: "blue",
            description: "Money received from sales",
        },
        {
            title: "Today's Transactions",
            value: todaysSales.length.toLocaleString("en-KE"),
            icon: "bi-receipt",
            tone: "purple",
            description: "Sales recorded today",
        },
        {
            title: "Today's Expenses",
            value: formatMoney(todayExpenses),
            icon: "bi-wallet2",
            tone: "orange",
            description: "Expenses recorded today",
        },
        {
            title: "Today's Gross Profit",
            value: formatMoney(todayGrossProfit),
            icon: "bi-graph-up-arrow",
            tone: "green",
            description: "Revenue less cost of goods",
        },
    ];

    const businessStatistics = [
        {
            title: "Total Revenue",
            value: formatMoney(report?.total_revenue),
            icon: "bi-currency-exchange",
            tone: "blue",
        },
        {
            title: "Cost of Goods Sold",
            value: formatMoney(report?.cost_of_goods_sold),
            icon: "bi-box-seam",
            tone: "purple",
        },
        {
            title: "Total Expenses",
            value: formatMoney(report?.total_expenses),
            icon: "bi-credit-card",
            tone: "orange",
        },
        {
            title: "Net Profit",
            value: formatMoney(report?.net_profit),
            icon: "bi-piggy-bank",
            tone: "green",
        },
    ];

    if (loading) {
        return (
            <div className="dashboard-loading">
                <div className="spinner-border text-primary" role="status">
                    <span className="visually-hidden">Loading...</span>
                </div>
                <p>Preparing your business overview...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="dashboard-page">
                <div className="dashboard-error" role="alert">
                    <i className="bi bi-exclamation-triangle"></i>
                    <span>{error}</span>
                </div>
            </div>
        );
    }

    return (
        <div className="dashboard-page">
            {/* Page heading */}
            <div className="dashboard-heading">
                <div>
                    <div className="dashboard-eyebrow">
                        <span className="dashboard-eyebrow-dot"></span>
                        BUSINESS OVERVIEW
                    </div>

                    <h1>Dashboard</h1>

                    <p>
                        Welcome back. Here's what's happening in your business.
                    </p>
                </div>

                <div className="dashboard-date">
                    <span className="dashboard-date-icon">
                        <i className="bi bi-calendar3"></i>
                    </span>
                    <div>
                        <small>Today's date</small>
                        <strong>
                            {new Date().toLocaleDateString("en-KE", {
                                timeZone: KENYA_TIMEZONE,
                                dateStyle: "full",
                            })}
                        </strong>
                    </div>
                </div>
            </div>

            {/* Today's performance */}
            <section className="dashboard-section">
                <div className="dashboard-section-heading">
                    <div>
                        <h2>Today's Performance</h2>
                        <p>A snapshot of your business activity today.</p>
                    </div>
                    <span className="dashboard-period-label">
                        <i className="bi bi-calendar-check"></i>
                        Today
                    </span>
                </div>

                <div className="dashboard-stats-grid">
                    {todayStatistics.map((item) => (
                        <div className="dashboard-stat-card" key={item.title}>
                            <div className="dashboard-stat-top">
                                <span className="dashboard-stat-title">
                                    {item.title}
                                </span>
                                <span className={`dashboard-stat-icon ${item.tone}`}>
                                    <i className={`bi ${item.icon}`}></i>
                                </span>
                            </div>

                            <h3>{item.value}</h3>
                            <p>{item.description}</p>
                        </div>
                    ))}
                </div>
            </section>

            {/* Overall business performance */}
            <section className="dashboard-section">
                <div className="dashboard-section-heading">
                    <div>
                        <h2>Overall Business Performance</h2>
                        <p>
                            Your financial performance across recorded business activity.
                        </p>
                    </div>
                    <span className="dashboard-period-label">
                        <i className="bi bi-bar-chart-line"></i>
                        All time
                    </span>
                </div>

                <div className="dashboard-stats-grid">
                    {businessStatistics.map((item) => (
                        <div
                            className="dashboard-stat-card dashboard-stat-card-compact"
                            key={item.title}
                        >
                            <div className="dashboard-stat-top">
                                <span className="dashboard-stat-title">
                                    {item.title}
                                </span>
                                <span className={`dashboard-stat-icon ${item.tone}`}>
                                    <i className={`bi ${item.icon}`}></i>
                                </span>
                            </div>

                            <h3>{item.value}</h3>
                        </div>
                    ))}
                </div>
            </section>

            {/* Today's net profit */}
            <section className="dashboard-net-profit">
                <div className="dashboard-net-icon">
                    <i className="bi bi-graph-up-arrow"></i>
                </div>

                <div className="dashboard-net-copy">
                    <h2>Today's Net Profit</h2>
                    <p>
                        Today's gross profit after deducting today's expenses.
                    </p>
                </div>

                <div
                    className={`dashboard-net-value ${
                        todayNetProfit >= 0 ? "positive" : "negative"
                    }`}
                >
                    {formatMoney(todayNetProfit)}
                </div>
            </section>

            {/* Recent sales and low stock */}
            <div className="dashboard-bottom-grid">
                {/* Recent sales */}
                <section className="dashboard-panel dashboard-sales-panel">
                    <div className="dashboard-panel-heading">
                        <div className="dashboard-panel-title">
                            <span className="dashboard-panel-icon blue">
                                <i className="bi bi-clock-history"></i>
                            </span>
                            <div>
                                <h2>Recent Sales</h2>
                                <p>Your latest recorded transactions</p>
                            </div>
                        </div>

                        <span className="dashboard-count-label">
                            {recentSales.length} recent
                        </span>
                    </div>

                    {recentSales.length === 0 ? (
                        <div className="dashboard-empty-state">
                            <span>
                                <i className="bi bi-receipt"></i>
                            </span>
                            <h3>No sales yet</h3>
                            <p>Your recent transactions will appear here.</p>
                        </div>
                    ) : (
                        <div className="dashboard-table-wrapper">
                            <table className="dashboard-table">
                                <thead>
                                <tr>
                                    <th>Sale ID</th>
                                    <th>Date</th>
                                    <th>Items</th>
                                    <th className="text-end">Amount</th>
                                </tr>
                                </thead>

                                <tbody>
                                {recentSales.map((sale) => (
                                    <tr key={sale.id}>
                                        <td>
                                                <span className="dashboard-sale-id">
                                                    #{sale.id}
                                                </span>
                                        </td>

                                        <td className="dashboard-sale-date">
                                            {formatDate(sale.date_sold)}
                                        </td>

                                        <td>
                                                <span className="dashboard-item-count">
                                                    {(sale.items || []).length}
                                                </span>
                                        </td>

                                        <td className="text-end">
                                            <strong className="dashboard-sale-amount">
                                                {formatMoney(sale.total_amount)}
                                            </strong>
                                        </td>
                                    </tr>
                                ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>

                {/* Low stock */}
                <section className="dashboard-panel dashboard-stock-panel">
                    <div className="dashboard-panel-heading">
                        <div className="dashboard-panel-title">
                            <span className="dashboard-panel-icon orange">
                                <i className="bi bi-exclamation-triangle"></i>
                            </span>
                            <div>
                                <h2>Low Stock Alerts</h2>
                                <p>Products that need attention</p>
                            </div>
                        </div>

                        <span className="dashboard-stock-count">
                            {lowStockProducts.length}
                        </span>
                    </div>

                    {lowStockProducts.length === 0 ? (
                        <div className="dashboard-empty-state dashboard-stock-empty">
                            <span className="success">
                                <i className="bi bi-check-circle"></i>
                            </span>
                            <h3>Stock levels look good</h3>
                            <p>
                                All products have more than {lowStockThreshold} base units in stock.
                            </p>
                        </div>
                    ) : (
                        <div className="dashboard-stock-list">
                            {lowStockProducts.map((product) => (
                                <div className="dashboard-stock-item" key={product.id}>
                                    <div className="dashboard-stock-product">
                                        <span className="dashboard-product-icon">
                                            <i className="bi bi-box-seam"></i>
                                        </span>
                                        <div>
                                            <strong>{product.name}</strong>
                                            <small>{product.category}</small>
                                        </div>
                                    </div>

                                    <span className="dashboard-stock-quantity">
                                        {formatQuantity(product.quantity)}{" "}
                                        {product.base_unit}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}

                    <div className="dashboard-stock-note">
                        <i className="bi bi-info-circle"></i>
                        Low stock means {lowStockThreshold} or fewer base units.
                    </div>
                </section>
            </div>
        </div>
    );
}
