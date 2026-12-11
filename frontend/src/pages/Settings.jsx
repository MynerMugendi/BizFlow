
import { useState } from "react";
import "../CSS/Settings.css";

export default function Settings() {
    const [business, setBusiness] = useState({
        name: "My Business",
        phone: "",
        email: "",
        location: "",
        currency: "KSh",
        lowStock: 5,
    });

    const [message, setMessage] = useState("");

    const handleChange = (e) => {
        const { name, value } = e.target;

        setBusiness((previous) => ({
            ...previous,
            [name]: value,
        }));
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        setMessage("Settings saved successfully.");
    };

    return (
        <div className="settings-page">

            {/* Page Header */}
            <div className="settings-heading">
                <div>
                    <div className="settings-breadcrumb">
                        <span>BizFlow</span>
                        <i className="bi bi-chevron-right"></i>
                        <span>Settings</span>
                    </div>

                    <h2>Settings</h2>

                    <p>
                        Manage your business information and application preferences.
                    </p>
                </div>

                <div className="settings-header-icon">
                    <i className="bi bi-gear"></i>
                </div>
            </div>

            {/* Success Message */}
            {message && (
                <div className="alert alert-success alert-dismissible fade show settings-alert">
                    <i className="bi bi-check-circle-fill me-2"></i>
                    {message}

                    <button
                        type="button"
                        className="btn-close"
                        onClick={() => setMessage("")}
                        aria-label="Close"
                    ></button>
                </div>
            )}

            <form onSubmit={handleSubmit}>

                {/* Business Profile */}
                <div className="settings-panel">

                    <div className="settings-panel-heading">
                        <div className="settings-panel-icon settings-profile-icon">
                            <i className="bi bi-shop"></i>
                        </div>

                        <div>
                            <h5>Business Profile</h5>
                            <p>
                                Your business identity and contact information.
                            </p>
                        </div>
                    </div>

                    <div className="settings-panel-body">
                        <div className="row g-4">

                            <div className="col-md-6">
                                <label className="settings-label">
                                    Business Name
                                </label>

                                <div className="settings-input-wrapper">
                                    <i className="bi bi-building"></i>

                                    <input
                                        type="text"
                                        name="name"
                                        className="form-control settings-input"
                                        placeholder="Enter business name"
                                        value={business.name}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>

                                <small className="settings-hint">
                                    The name displayed for your business.
                                </small>
                            </div>

                            <div className="col-md-6">
                                <label className="settings-label">
                                    Phone Number
                                </label>

                                <div className="settings-input-wrapper">
                                    <i className="bi bi-telephone"></i>

                                    <input
                                        type="tel"
                                        name="phone"
                                        className="form-control settings-input"
                                        placeholder="e.g. 07XXXXXXXX"
                                        value={business.phone}
                                        onChange={handleChange}
                                    />
                                </div>
                            </div>

                            <div className="col-md-6">
                                <label className="settings-label">
                                    Email Address
                                </label>

                                <div className="settings-input-wrapper">
                                    <i className="bi bi-envelope"></i>

                                    <input
                                        type="email"
                                        name="email"
                                        className="form-control settings-input"
                                        placeholder="business@example.com"
                                        value={business.email}
                                        onChange={handleChange}
                                    />
                                </div>
                            </div>

                            <div className="col-md-6">
                                <label className="settings-label">
                                    Business Location
                                </label>

                                <div className="settings-input-wrapper">
                                    <i className="bi bi-geo-alt"></i>

                                    <input
                                        type="text"
                                        name="location"
                                        className="form-control settings-input"
                                        placeholder="Enter business location"
                                        value={business.location}
                                        onChange={handleChange}
                                    />
                                </div>
                            </div>

                        </div>
                    </div>
                </div>

                {/* Business Preferences */}
                <div className="settings-panel">

                    <div className="settings-panel-heading">
                        <div className="settings-panel-icon settings-preference-icon">
                            <i className="bi bi-sliders"></i>
                        </div>

                        <div>
                            <h5>Business Preferences</h5>
                            <p>
                                Configure how BizFlow handles your business records.
                            </p>
                        </div>
                    </div>

                    <div className="settings-panel-body">
                        <div className="row g-4">

                            <div className="col-md-6">
                                <label className="settings-label">
                                    Business Currency
                                </label>

                                <div className="settings-input-wrapper">
                                    <i className="bi bi-currency-exchange"></i>

                                    <select
                                        name="currency"
                                        className="form-select settings-input"
                                        value={business.currency}
                                        onChange={handleChange}
                                    >
                                        <option value="KSh">
                                            Kenyan Shilling (KSh)
                                        </option>

                                        <option value="USD">
                                            US Dollar ($)
                                        </option>
                                    </select>
                                </div>

                                <small className="settings-hint">
                                    Select the currency used for your business.
                                </small>
                            </div>

                            <div className="col-md-6">
                                <label className="settings-label">
                                    Low Stock Alert Threshold
                                </label>

                                <div className="settings-input-wrapper">
                                    <i className="bi bi-box-seam"></i>

                                    <input
                                        type="number"
                                        name="lowStock"
                                        className="form-control settings-input"
                                        min="1"
                                        value={business.lowStock}
                                        onChange={handleChange}
                                    />
                                </div>

                                <small className="settings-hint">
                                    Receive a low-stock warning when product
                                    quantity reaches this number.
                                </small>
                            </div>

                        </div>

                        <div className="settings-info">
                            <i className="bi bi-info-circle"></i>

                            <span>
                                These preferences currently apply to the
                                settings form only. Persistent storage and
                                application-wide currency configuration have
                                not yet been connected.
                            </span>
                        </div>
                    </div>
                </div>

                {/* Save Settings */}
                <div className="settings-save-area">
                    <div>
                        <h6>Ready to save your changes?</h6>
                        <p>
                            Review your information before saving.
                        </p>
                    </div>

                    <button
                        type="submit"
                        className="settings-save-btn"
                    >
                        <i className="bi bi-check2-circle me-2"></i>
                        Save Settings
                    </button>
                </div>

            </form>
        </div>
    );
}
