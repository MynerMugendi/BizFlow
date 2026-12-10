
import { useState } from "react";
import API from "../services/api";

const initialFormData = {
    name: "",
    category: "",
    base_unit: "piece",
    buying_price: "",
    selling_price: "",
    quantity: ""
};

export default function AddProduct({ onProductAdded }) {
    const [formData, setFormData] = useState(initialFormData);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);

    const expectedProfit =
        Number(formData.selling_price || 0) -
        Number(formData.buying_price || 0);

    function handleChange(e) {
        const { name, value } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: value
        }));

        setMessage("");
        setError("");
    }

    async function handleSubmit(e) {
        e.preventDefault();

        setMessage("");
        setError("");

        if (
            Number(formData.buying_price) < 0 ||
            Number(formData.selling_price) < 0 ||
            Number(formData.quantity) < 0
        ) {
            setError("Please enter valid positive values.");
            return;
        }

        try {
            setSubmitting(true);

            await API.post("products/", {
                ...formData,
                buying_price: Number(formData.buying_price),
                selling_price: Number(formData.selling_price),
                quantity: Number(formData.quantity)
            });

            setMessage("Product added successfully!");
            setFormData(initialFormData);

            if (onProductAdded) {
                onProductAdded();
            }
        } catch (err) {
            console.error(err);

            const responseData = err.response?.data;

            setError(
                typeof responseData === "string"
                    ? responseData
                    : responseData
                        ? Object.entries(responseData)
                            .map(([field, errors]) =>
                                `${field}: ${
                                    Array.isArray(errors)
                                        ? errors.join(", ")
                                        : errors
                                }`
                            ).join(" | ")
                        : "Failed to add product. Please try again."
            );
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div className="card border-0 shadow-sm">
            <div className="card-header bg-white border-bottom p-4">
                <h5 className="fw-bold text-primary mb-1">
                    <i className="bi bi-plus-circle me-2"></i>
                    Add New Product - TEST
                </h5>
                <p className="text-secondary mb-0">
                    Enter the details of the product you want to add.
                </p>
            </div>

            <div className="card-body p-4">
                {message && (
                    <div className="alert alert-success">
                        <i className="bi bi-check-circle me-2"></i>
                        {message}
                    </div>
                )}

                {error && (
                    <div className="alert alert-danger">
                        <i className="bi bi-exclamation-triangle me-2"></i>
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit}>
                    <div className="row g-3">

                        <div className="col-12 col-md-6">
                            <label className="form-label fw-semibold">
                                Product Name
                            </label>
                            <input
                                type="text"
                                name="name"
                                className="form-control"
                                placeholder="e.g. Sugar"
                                value={formData.name}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="col-12 col-md-6">
                            <label className="form-label fw-semibold">
                                Category
                            </label>
                            <input
                                type="text"
                                name="category"
                                className="form-control"
                                placeholder="e.g. Groceries"
                                value={formData.category}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="col-12 col-md-6">
                            <label className="form-label fw-semibold">
                                Base Unit
                            </label>
                            <select
                                name="base_unit"
                                className="form-select"
                                value={formData.base_unit}
                                onChange={handleChange}
                                required
                            >
                                <option value="piece">Piece</option>
                                <option value="kg">Kilogram (kg)</option>
                                <option value="g">Gram (g)</option>
                                <option value="litre">Litre (L)</option>
                                <option value="ml">Millilitre (ml)</option>
                                <option value="metre">Metre (m)</option>
                                <option value="pack">Pack</option>
                                <option value="bottle">Bottle</option>
                                <option value="carton">Carton</option>
                            </select>
                            <small className="text-muted">
                                Choose the unit used to measure your available stock.
                            </small>
                        </div>

                        <div className="col-12 col-md-6">
                            <label className="form-label fw-semibold">
                                Available Quantity
                            </label>
                            <input
                                type="number"
                                name="quantity"
                                className="form-control"
                                placeholder="e.g. 50 or 50.5"
                                value={formData.quantity}
                                onChange={handleChange}
                                min="0"
                                step="0.001"
                                required
                            />
                        </div>

                        <div className="col-12 col-md-6">
                            <label className="form-label fw-semibold">
                                Buying Price per Base Unit (KSh)
                            </label>
                            <div className="input-group">
                                <span className="input-group-text">KSh</span>
                                <input
                                    type="number"
                                    name="buying_price"
                                    className="form-control"
                                    placeholder="0.00"
                                    value={formData.buying_price}
                                    onChange={handleChange}
                                    min="0"
                                    step="0.01"
                                    required
                                />
                            </div>
                        </div>

                        <div className="col-12 col-md-6">
                            <label className="form-label fw-semibold">
                                Selling Price per Base Unit (KSh)
                            </label>
                            <div className="input-group">
                                <span className="input-group-text">KSh</span>
                                <input
                                    type="number"
                                    name="selling_price"
                                    className="form-control"
                                    placeholder="0.00"
                                    value={formData.selling_price}
                                    onChange={handleChange}
                                    min="0"
                                    step="0.01"
                                    required
                                />
                            </div>
                        </div>

                        <div className="col-12">
                            <div className="alert alert-primary d-flex justify-content-between align-items-center mb-0">
                                <span className="fw-semibold">
                                    <i className="bi bi-calculator me-2"></i>
                                    Expected Profit per Base Unit
                                </span>
                                <strong className="fs-5">
                                    KSh {expectedProfit.toFixed(2)}
                                </strong>
                            </div>
                        </div>

                        <div className="col-12">
                            <button
                                type="submit"
                                className="btn btn-primary px-4"
                                disabled={submitting}
                            >
                                {submitting ? (
                                    <>
                                        <span className="spinner-border spinner-border-sm me-2"></span>
                                        Saving...
                                    </>
                                ) : (
                                    <>
                                        <i className="bi bi-save me-2"></i>
                                        Save Product
                                    </>
                                )}
                            </button>
                        </div>

                    </div>
                </form>
            </div>
        </div>
    );
}
