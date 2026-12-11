
import "./Sidebar.css";

export default function Sidebar({ activePage, setActivePage, onLogout }) {
    const menuItems = [
        {
            id: "dashboard",
            label: "Dashboard",
            icon: "bi-speedometer2",
        },
        {
            id: "products",
            label: "Products",
            icon: "bi-box-seam",
        },
        {
            id: "sales",
            label: "Sales",
            icon: "bi-cart3",
        },
        {
            id: "expenses",
            label: "Expenses",
            icon: "bi-wallet2",
        },
        {
            id: "reports",
            label: "Reports",
            icon: "bi-bar-chart-line",
        },
        {
            id: "settings",
            label: "Settings",
            icon: "bi-gear",
        },
    ];

    return (
        <aside className="bizflow-sidebar">
            {/* Brand */}
            <div className="sidebar-brand">
                <div className="brand-icon">
                    <i className="bi bi-shop"></i>
                </div>

                <div>
                    <h3>BizFlow</h3>
                    <span>Business Management</span>
                </div>
            </div>

            {/* Navigation heading */}
            <div className="sidebar-section-title">
                MAIN MENU
            </div>

            {/* Navigation */}
            <nav className="sidebar-navigation">
                {menuItems.map((item) => (
                    <button
                        key={item.id}
                        type="button"
                        className={`sidebar-link ${
                            activePage === item.id ? "active" : ""
                        }`}
                        onClick={() => setActivePage(item.id)}
                    >
                        <i className={`bi ${item.icon}`}></i>
                        <span>{item.label}</span>

                        {activePage === item.id && (
                            <i className="bi bi-chevron-right active-arrow"></i>
                        )}
                    </button>
                ))}
            </nav>

            {/* Bottom section */}
            <div className="sidebar-bottom">
                <div className="sidebar-help">
                    <div className="help-icon">
                        <i className="bi bi-lightbulb"></i>
                    </div>

                    <div>
                        <strong>Manage smarter</strong>
                        <p>Keep your business organized.</p>
                    </div>
                </div>

                {/* Logout */}
                <button
                    type="button"
                    className="sidebar-logout"
                    onClick={onLogout}
                >
                    <i className="bi bi-box-arrow-right"></i>
                    <span>Logout</span>
                </button>

                <div className="sidebar-footer">
                    <div className="footer-indicator"></div>
                    <span>BizFlow Management System</span>
                </div>
            </div>
        </aside>
    );
}
