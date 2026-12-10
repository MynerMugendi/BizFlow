
import { useState } from "react";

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
        <div className="container-fluid">
            <div className="mb-4">
                <h2 className="fw-bold">Settings</h2>
                <p className="text-muted">
                    Manage your business information and preferences.
                </p>
            </div>

            {message && (
                <div className="alert alert-success alert-dismissible fade show">
                    {message}
                    <button
                        type="button"
                        className="btn-close"
                        onClick={() => setMessage("")}
                    ></button>
                </div>
            )}

            <form onSubmit={handleSubmit}>
                <div className="card shadow-sm border-0 mb-4">
                    <div className="card-header bg-white py-3">
                        <h5 className="mb-0">Business Profile</h5>
                    </div>

                    <div className="card-body">
                        <div className="row g-3">
                            <div className="col-md-6">
                                <label className="form-label">Business Name</label>
                                <input
                                    type="text"
                                    name="name"
                                    className="form-control"
                                    value={business.name}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                            <div className="col-md-6">
                                <label className="form-label">Phone Number</label>
                                <input
                                    type="tel"
                                    name="phone"
                                    className="form-control"
                                    value={business.phone}
                                    onChange={handleChange}
                                />
                            </div>

                            <div className="col-md-6">
                                <label className="form-label">Email Address</label>
                                <input
                                    type="email"
                                    name="email"
                                    className="form-control"
                                    value={business.email}
                                    onChange={handleChange}
                                />
                            </div>

                            <div className="col-md-6">
                                <label className="form-label">Business Location</label>
                                <input
                                    type="text"
                                    name="location"
                                    className="form-control"
                                    value={business.location}
                                    onChange={handleChange}
                                />
                            </div>
                        </div>
                    </div>
                </div>

                <div className="card shadow-sm border-0 mb-4">
                    <div className="card-header bg-white py-3">
                        <h5 className="mb-0">Business Preferences</h5>
                    </div>

                    <div className="card-body">
                        <div className="row g-3">
                            <div className="col-md-6">
                                <label className="form-label">Currency</label>
                                <select
                                    name="currency"
                                    className="form-select"
                                    value={business.currency}
                                    onChange={handleChange}
                                >
                                    <option value="KSh">Kenyan Shilling (KSh)</option>
                                    <option value="USD">US Dollar ($)</option>
                                </select>
                            </div>

                            <div className="col-md-6">
                                <label className="form-label">
                                    Low Stock Alert Threshold
                                </label>
                                <input
                                    type="number"
                                    name="lowStock"
                                    className="form-control"
                                    min="1"
                                    value={business.lowStock}
                                    onChange={handleChange}
                                />
                                <small className="text-muted">
                                    Alert when product quantity reaches this number.
                                </small>
                            </div>
                        </div>
                    </div>
                </div>

                <button type="submit" className="btn btn-primary px-4">
                    Save Settings
                </button>
            </form>
        </div>
    );
}

