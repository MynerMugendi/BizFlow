
import { useState } from "react";
import Sidebar from "./components/Sidebar";
import Dashboard from "./pages/Dashboard";
import Products from "./pages/Products";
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
            </main>
        </div>
    );
}
