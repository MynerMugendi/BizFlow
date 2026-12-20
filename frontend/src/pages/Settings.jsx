
import { useEffect, useState } from "react";
import API from "../services/api";
import "../CSS/Settings.css";

export default function Settings() {
    const [business, setBusiness] = useState({
        name: "",
        phone: "",
        email: "",
        location: "",
        low_stock_threshold: 5,
    });

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState("");
    const [messageType, setMessageType] = useState("success");

    useEffect(() => {
        const fetchSettings = async () => {
            try {
                const response = await API.get("settings/");

                setBusiness({
                    name: response.data.name || "",
                    phone: response.data.phone || "",
                    email: response.data.email || "",
                    location: response.data.location || "",
                    low_stock_threshold:
                        response.data.low_stock_threshold ?? 5,
                });
            } catch (error) {
                console.error("Settings loading error:", error);

                setMessage(
                    error.response?.data?.detail ||
                    "Could not load business settings."
                );
                setMessageType("danger");
            } finally {
                setLoading(false);
            }
        };

        fetchSettings();
    }, []);

    const handleChange = (e) => {
        const { name, value } = e.target;

        setBusiness((previous) => ({
            ...previous,
            [name]: value,
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        const threshold = Number(business.low_stock_threshold);

        if (!Number.isInteger(threshold) || threshold < 1) {
            setMessage("Low-stock threshold must be a whole number greater than zero.");
            setMessageType("danger");
            return;
        }

        setSaving(true);
        setMessage("");

        try {
            const response = await API.put("settings/", {
                name: business.name,
                phone: business.phone,
                email: business.email,
                location: business.location,
                low_stock_threshold: threshold,
            });

            setBusiness({
                name: response.data.name || "",
                phone: response.data.phone || "",
                email: response.data.email || "",
                location: response.data.location || "",
                low_stock_threshold:
                    response.data.low_stock_threshold ?? threshold,
            });

            setMessage("Business settings saved successfully.");
            setMessageType("success");
        } catch (error) {
            console.error("Settings saving error:", error);

            if (error.response?.status === 403) {
                setMessage("Only the business owner can update settings. You can still view them.");
            } else {
                setMessage(
                    error.response?.data?.detail ||
                    "Unable to save settings. Please try again."
                );
            }

            setMessageType("danger");
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="settings-page">
                <div className="text-center py-5">
                    <div
                        className="spinner-border text-primary"
                        role="status"
                    >
                        <span className="visually-hidden">Loading...</span>
                    </div>

                    <p className="mt-3">
                        Loading business settings...
                    </p>
                </div>
            </div>
        );
    }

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
                        Manage your business information and stock preferences.
                    </p>
                </div>

                <div className="settings-header-icon">
                    <i className="bi bi-gear"></i>
                </div>
            </div>

            {/* Feedback Message */}
            {message && (
                <div
                    className={`alert alert-${messageType} alert-dismissible fade show settings-alert`}
                    role="alert"
                >
                    <i
                        className={`bi ${
                            messageType === "success"
                                ? "bi-check-circle-fill"
                                : "bi-exclamation-triangle-fill"
                        } me-2`}
                    ></i>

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

                            {/* Business Name */}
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

                            {/* Phone */}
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

                            {/* Email */}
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

                            {/* Location */}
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

                {/* Stock Preferences */}
                <div className="settings-panel">

                    <div className="settings-panel-heading">
                        <div className="settings-panel-icon settings-preference-icon">
                            <i className="bi bi-sliders"></i>
                        </div>

                        <div>
                            <h5>Stock Preferences</h5>

                            <p>
                                Configure your business stock warning level.
                            </p>
                        </div>
                    </div>

                    <div className="settings-panel-body">
                        <div className="row g-4">

                            <div className="col-md-6">
                                <label className="settings-label">
                                    Low Stock Alert Threshold
                                </label>

                                <div className="settings-input-wrapper">
                                    <i className="bi bi-box-seam"></i>

                                    <input
                                        type="number"
                                        name="low_stock_threshold"
                                        className="form-control settings-input"
                                        min="1"
                                        step="1"
                                        value={business.low_stock_threshold}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>

                                <small className="settings-hint">
                                    A product is considered low in stock when
                                    its quantity reaches this number or below.
                                </small>
                            </div>

                        </div>

                        <div className="settings-info mt-4">
                            <i className="bi bi-info-circle"></i>

                            <span>
                                This threshold is stored for your business.
                                Stock alerts will use this value once connected
                                to the inventory alert logic.
                            </span>
                        </div>
                    </div>
                </div>

                {/* Save Settings */}
                <div className="settings-save-area">
                    <div>
                        <h6>Ready to save your changes?</h6>

                        <p>
                            Review your business information before saving.
                        </p>
                    </div>

                    <button
                        type="submit"
                        className="settings-save-btn"
                        disabled={saving}
                    >
                        <i className="bi bi-check2-circle me-2"></i>

                        {saving ? "Saving..." : "Save Settings"}
                    </button>
                </div>

            </form>
        </div>
    );
}
