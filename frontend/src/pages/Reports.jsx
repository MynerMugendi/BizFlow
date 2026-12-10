
import { useEffect, useState } from "react";
import API from "../services/api";

export default function Reports() {
    const [report, setReport] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchReport = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await API.get("reports/profit/");
            setReport(response.data);
        } catch (err) {
            console.error("Error loading report:", err);
            setError("Could not load financial report. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchReport();
    }, []);

    const formatCurrency = (amount) =>
        Number(amount || 0).toLocaleString("en-KE", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });

    const reportCards = report ? [
        {
            title: "Total Revenue",
            value: report.total_revenue,
            description: "Money generated from sales",
            icon: "bi-cash-stack",
            color: "primary"
        },
        {
            title: "Cost of Goods Sold",
            value: report.cost_of_goods_sold,
            description: "Cost of products sold",
            icon: "bi-box-seam",
            color: "warning"
        },
        {
            title: "Gross Profit",
            value: report.gross_profit,
            description: "Revenue minus product costs",
            icon: "bi-graph-up-arrow",
            color: "info"
        },
        {
            title: "Total Expenses",
            value: report.total_expenses,
            description: "Business operating expenses",
            icon: "bi-wallet2",
            color: "danger"
        },
        {
            title: "Net Profit",
            value: report.net_profit,
            description: "Profit after expenses",
            icon: "bi-piggy-bank",
            color: Number(report.net_profit) >= 0 ? "success" : "danger"
        }
    ] : [];

    return (
        <div className="container-fluid">

            {/* Header */}
            <div className="d-flex justify-content-between align-items-center mb-4">
                <div>
                    <h2 className="fw-bold">Business Reports</h2>
                    <p className="text-muted mb-0">
                        Monitor your business financial performance.
                    </p>
                </div>

                <button
                    className="btn btn-outline-primary"
                    onClick={fetchReport}
                    disabled={loading}
                >
                    <i className="bi bi-arrow-clockwise me-2"></i>
                    Refresh Report
                </button>
            </div>

            {/* Loading */}
            {loading && (
                <div className="text-center py-5">
                    <div className="spinner-border text-primary"></div>
                    <p className="text-muted mt-2">
                        Loading financial report...
                    </p>
                </div>
            )}

            {/* Error */}
            {!loading && error && (
                <div className="alert alert-danger d-flex justify-content-between align-items-center">
                    {error}

                    <button
                        className="btn btn-sm btn-outline-danger"
                        onClick={fetchReport}
                    >
                        Retry
                    </button>
                </div>
            )}

            {/* Report Cards */}
            {!loading && report && (
                <>
                    <div className="row g-3 mb-4">
                        {reportCards.map((card) => (
                            <div className="col-md-6 col-xl-4" key={card.title}>
                                <div className="card shadow-sm border-0 h-100">
                                    <div className="card-body">
                                        <div className="d-flex justify-content-between align-items-start">
                                            <div>
                                                <p className="text-muted mb-2">
                                                    {card.title}
                                                </p>

                                                <h4 className={`fw-bold text-${card.color}`}>
                                                    Ksh {formatCurrency(card.value)}
                                                </h4>

                                                <small className="text-muted">
                                                    {card.description}
                                                </small>
                                            </div>

                                            <div className={`bg-${card.color} bg-opacity-10 rounded p-3`}>
                                                <i className={`bi ${card.icon} fs-4 text-${card.color}`}></i>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Financial Summary */}
                    <div className="card shadow-sm border-0">
                        <div className="card-header bg-white py-3">
                            <h5 className="mb-0 fw-bold">
                                Financial Summary
                            </h5>
                        </div>

                        <div className="card-body">
                            <div className="table-responsive">
                                <table className="table table-hover align-middle">
                                    <tbody>
                                    <tr>
                                        <td>Total Revenue</td>
                                        <td className="text-end fw-semibold">
                                            Ksh {formatCurrency(report.total_revenue)}
                                        </td>
                                    </tr>

                                    <tr>
                                        <td>Cost of Goods Sold</td>
                                        <td className="text-end">
                                            Ksh {formatCurrency(report.cost_of_goods_sold)}
                                        </td>
                                    </tr>

                                    <tr className="table-light">
                                        <td className="fw-bold">Gross Profit</td>
                                        <td className="text-end fw-bold">
                                            Ksh {formatCurrency(report.gross_profit)}
                                        </td>
                                    </tr>

                                    <tr>
                                        <td>Total Expenses</td>
                                        <td className="text-end">
                                            Ksh {formatCurrency(report.total_expenses)}
                                        </td>
                                    </tr>

                                    <tr className="table-light">
                                        <td className="fw-bold">Net Profit</td>
                                        <td className={`text-end fw-bold ${Number(report.net_profit) >= 0 ? "text-success" : "text-danger"}`}>
                                            Ksh {formatCurrency(report.net_profit)}
                                        </td>
                                    </tr>
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>

                    <div className="text-muted small mt-3">
                        <i className="bi bi-info-circle me-2"></i>
                        Figures are calculated from all recorded sales and expenses.
                    </div>
                </>
            )}

        </div>
    );
}
