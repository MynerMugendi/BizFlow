
import { useEffect, useState } from "react";
import API from "../services/api";

export default function Dashboard() {
    const [report, setReport] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        API.get("reports/profit/")
            .then((response) => {
                setReport(response.data);
                setLoading(false);
            })
            .catch((error) => {
                console.error(error);
                setError("Could not load dashboard data.");
                setLoading(false);
            });
    }, []);

    const statistics = [
        {
            title: "Total Revenue",
            value: report?.total_revenue,
            icon: "bi-cash-stack",
            color: "primary",
        },
        {
            title: "Cost of Goods Sold",
            value: report?.cost_of_goods_sold,
            icon: "bi-box-seam",
            color: "info",
        },
        {
            title: "Gross Profit",
            value: report?.gross_profit,
            icon: "bi-graph-up-arrow",
            color: "success",
        },
        {
            title: "Total Expenses",
            value: report?.total_expenses,
            icon: "bi-wallet2",
            color: "warning",
        },
        {
            title: "Net Profit",
            value: report?.net_profit,
            icon: "bi-piggy-bank",
            color: "dark",
        },
    ];

    if (loading) {
        return (
            <div className="container-fluid py-5 text-center">
                <div className="spinner-border text-primary" role="status">
                    <span className="visually-hidden">Loading...</span>
                </div>
                <p className="mt-3 text-secondary">Loading dashboard...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="alert alert-danger m-4" role="alert">
                <i className="bi bi-exclamation-triangle me-2"></i>
                {error}
            </div>
        );
    }

    return (
        <div className="container-fluid p-4">
            <div className="mb-4">
                <h2 className="fw-bold text-primary">
                    Dashboard Overview
                </h2>
                <p className="text-secondary">
                    Here is your business performance.
                </p>
            </div>

            <div className="row g-4">
                {statistics.map((item) => (
                    <div className="col-12 col-sm-6 col-xl-4" key={item.title}>
                        <div className="card border-0 shadow-sm h-100">
                            <div className="card-body p-4">
                                <div className="d-flex justify-content-between align-items-center mb-3">
                                    <h6 className="text-secondary mb-0">
                                        {item.title}
                                    </h6>

                                    <span
                                        className={`bg-${item.color}-subtle text-${item.color} rounded-3 p-2`}
                                    >
                                        <i className={`bi ${item.icon} fs-4`}></i>
                                    </span>
                                </div>

                                <h3 className="fw-bold text-dark mb-0">
                                    Ksh {Number(item.value || 0).toLocaleString("en-KE")}
                                </h3>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
