
import "./Sidebar.css";

export default function Sidebar({ activePage, setActivePage }) {
    return (
        <aside className="sidebar">
            <h2 className="logo">Biz Flow</h2>

            <nav>
                <ul>
                    <li>
                        <button
                            className={activePage === "dashboard" ? "active" : ""}
                            onClick={() => setActivePage("dashboard")}
                        >
                            Dashboard
                        </button>
                    </li>

                    <li>
                        <button
                            className={activePage === "products" ? "active" : ""}
                            onClick={() => setActivePage("products")}


                        >
                            Products
                        </button>
                    </li>

                    <li><button>Sales</button></li>
                    <li><button>Expenses</button></li>
                    <li><button>Reports</button></li>
                    <li><button>Settings</button></li>
                </ul>
            </nav>
        </aside>
    );
}
