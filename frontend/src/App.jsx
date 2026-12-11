
import { useState, useEffect } from "react";

import Sidebar from "./components/Sidebar";
import Dashboard from "./pages/Dashboard";
import Products from "./pages/Products";
import Sales from "./pages/Sales";
import Expenses from "./pages/Expenses";
import Reports from "./pages/Reports";
import Settings from "./pages/Settings";
import Login from "./pages/Login";


import "./App.css";

export default function App() {
    const [activePage, setActivePage] = useState("dashboard");

    const [token, setToken] = useState(
        () => localStorage.getItem("bizflow_token")
    );

    function handleLogin(newToken) {
        localStorage.setItem("bizflow_token", newToken);
        setToken(newToken);
        setActivePage("dashboard");
    }

    function handleLogout() {
        localStorage.removeItem("bizflow_token");
        setToken(null);
        setActivePage("dashboard");
    }

    // Automatically log out when the server rejects the token.
    useEffect(() => {
        function handleUnauthorized() {
            handleLogout();
        }

        window.addEventListener(
            "bizflow:unauthorized",
            handleUnauthorized
        );

        return () => {
            window.removeEventListener(
                "bizflow:unauthorized",
                handleUnauthorized
            );
        };
    }, []);

    if (!token) {
        return <Login onLogin={handleLogin} />;
    }

    return (
        <div className="app-container">
            <Sidebar
                activePage={activePage}
                setActivePage={setActivePage}
                onLogout={handleLogout}
            />

            <main className="main-content">
                {activePage === "dashboard" && <Dashboard />}
                {activePage === "products" && <Products />}
                {activePage === "sales" && <Sales />}
                {activePage === "expenses" && <Expenses />}
                {activePage === "reports" && <Reports />}
                {activePage === "settings" && <Settings />}
            </main>
        </div>
    );
}
