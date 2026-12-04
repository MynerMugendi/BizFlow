
import { useEffect, useState } from "react";
import API from "../services/api";
import "./Dashboard.css";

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

    if (loading) {
        return <p>Loading dashboard...</p>;
    }

    if (error) {
        return <p>{error}</p>;
    }

    return (
        <div className="dashboard">

            <h1>Dashboard Overview</h1>
            <p>Here is your business performance.</p>

            <div className="stats-container">

                <div className="stat-card">
                    <h3>Total Revenue</h3>
                    <h2>Ksh {report.total_revenue}</h2>
                </div>

                <div className="stat-card">
                    <h3>Cost of Goods Sold</h3>
                    <h2>Ksh {report.cost_of_goods_sold}</h2>
                </div>

                <div className="stat-card">
                    <h3>Gross Profit</h3>
                    <h2>Ksh {report.gross_profit}</h2>
                </div>

                <div className="stat-card">
                    <h3>Total Expenses</h3>
                    <h2>Ksh {report.total_expenses}</h2>
                </div>

                <div className="stat-card">
                    <h3>Net Profit</h3>
                    <h2>Ksh {report.net_profit}</h2>
                </div>

            </div>
        </div>
    );
}
