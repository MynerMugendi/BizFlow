
export default function Sidebar({ activePage, setActivePage }) {
    const menuItems = [
        { id: "dashboard", label: "Dashboard", icon: "bi-speedometer2" },
        { id: "products", label: "Products", icon: "bi-box-seam" },
        { id: "sales", label: "Sales", icon: "bi-cart3" },
        // { id: "customers", label: "Customers", icon: "bi-people" },
        { id: "expenses", label: "Expenses", icon: "bi-wallet2" },
        { id: "reports", label: "Reports", icon: "bi-bar-chart" },
        { id: "settings", label: "Settings", icon: "bi-gear" },
    ];

    return (
        <aside
            className="d-flex flex-column flex-shrink-0 p-3 text-white bg-primary"
            style={{ width: "250px", minHeight: "100vh" }}
        >
            <h3 className="text-white fw-bold mb-4">
                <i className="bi bi-shop me-2"></i>
                BizFlow
            </h3>

            <hr className="border-light" />

            <ul className="nav nav-pills flex-column mb-auto gap-2">
                {menuItems.map((item) => (
                    <li className="nav-item" key={item.id}>
                        <button
                            className={`nav-link text-white w-100 text-start ${
                                activePage === item.id
                                    ? "active bg-white text-primary fw-bold"
                                    : ""
                            }`}
                            onClick={() => setActivePage(item.id)}
                        >
                            <i className={`bi ${item.icon} me-3`}></i>
                            {item.label}
                        </button>
                    </li>
                ))}
            </ul>

            <hr className="border-light" />

            <div className="small text-white-50">
                BizFlow Management System
            </div>
        </aside>
    );
}
