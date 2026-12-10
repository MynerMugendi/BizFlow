
import { useState } from "react";
import Sidebar from "./components/Sidebar";
import Dashboard from "./pages/Dashboard";
import Products from "./pages/Products";
import Sales from "./pages/Sales";
// import Customers from "./pages/Customers";
import Expenses from "./pages/Expenses";
import Reports from "./pages/Reports";
import Settings from "./pages/Settings";
import "./App.css";

export default function App() {
    const [activePage, setActivePage] = useState("dashboard");

    return (
        <div className="app-container">
            <Sidebar
                activePage={activePage}
                setActivePage={setActivePage}
            />

            <main className="main-content">
                {activePage === "dashboard" && <Dashboard />}
                {activePage === "products" && <Products />}
                {activePage === "sales" && <Sales />}
                {/*{activePage === "customers" && <Customers />}*/}
                {activePage === "expenses" && <Expenses />}
                {activePage === "reports" && <Reports />}
                {activePage === "settings" && <Settings />}

            </main>
        </div>
    );
}
