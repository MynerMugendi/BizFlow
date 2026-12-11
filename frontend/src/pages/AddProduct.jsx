
import { useState } from "react";
import API from "../services/api";

const initialFormData = {
    name: "",
    category: "",
    base_unit: "piece",
    buying_price: "",
    selling_price: "",
    quantity: "",
};

const emptyOption = {
    name: "",
    quantity: "",
    selling_price: "",
};

function AddProduct({ onProductAdded = () => {} }) {
    const [formData, setFormData] = useState(initialFormData);
    const [sellingOptions, setSellingOptions] = useState([]);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value,
        }));
    };

    const handleOptionChange = (index, field, value) => {
        setSellingOptions((previous) =>
            previous.map((option, i) =>
                i === index
                    ? { ...option, [field]: value }
                    : option
            )
        );
    };

    const addSellingOption = () => {
        setSellingOptions((previous) => [
            ...previous,
            { ...emptyOption },
        ]);
    };

    const removeSellingOption = (index) => {
        setSellingOptions((previous) =>
            previous.filter((_, i) => i !== index)
        );
    };

    const formatMoney = (value) =>
        Number(value || 0).toLocaleString("en-KE", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        });

    const expectedProfit =
        Number(formData.selling_price || 0) -
        Number(formData.buying_price || 0);

    const handleSubmit = async (e) => {
        e.preventDefault();

        setMessage("");
        setError("");

        if (
            !formData.name.trim() ||
            !formData.category.trim() ||
            formData.buying_price === "" ||
            formData.selling_price === "" ||
            formData.quantity === ""
        ) {
            setError("Please fill in all required product fields.");
            return;
        }

        if (
            Number(formData.buying_price) < 0 ||
            Number(formData.selling_price) < 0 ||
            Number(formData.quantity) < 0
        ) {
            setError("Prices and quantity cannot be negative.");
            return;
        }

        for (let i = 0; i < sellingOptions.length; i++) {
            const option = sellingOptions[i];

            if (
                !option.name.trim() ||
                option.quantity === "" ||
                option.selling_price === ""
            ) {
                setError(
                    `Please complete all fields for Selling Option ${i + 1}, or remove that option.`
                );
                return;
            }

            if (Number(option.quantity) <= 0) {
                setError(
                    `Selling Option ${i + 1}: quantity must be greater than zero.`
                );
                return;
            }

            if (Number(option.selling_price) < 0) {
                setError(
                    `Selling Option ${i + 1}: price cannot be negative.`
                );
                return;
            }
        }

        const payload = {
            ...formData,
            buying_price: Number(formData.buying_price),
            selling_price: Number(formData.selling_price),
            quantity: Number(formData.quantity),
            selling_options: sellingOptions.map((option) => ({
                name: option.name.trim(),
                quantity: Number(option.quantity),
                selling_price: Number(option.selling_price),
            })),
        };

        try {
            setLoading(true);

            await API.post("products/", payload);

            setMessage("Product added successfully!");

            setFormData({ ...initialFormData });
            setSellingOptions([]);

            onProductAdded();
        } catch (err) {
            const responseData = err.response?.data;

            if (responseData) {
                const details = Object.entries(responseData)
                    .map(([field, value]) => {
                        const description = Array.isArray(value)
                            ? value.join(" ")
                            : typeof value === "object"
                                ? JSON.stringify(value)
                                : value;

                        return `${field}: ${description}`;
                    })
                    .join(" | ");

                setError(details || "Unable to add product.");
            } else {
                setError(
                    "Unable to add product. Please check your connection and try again."
                );
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="container-fluid py-3">
            <div className="card shadow-sm border-0">
                <div className="card-header bg-primary text-white py-3">
                    <h5 className="mb-0">
                        <i className="bi bi-box-seam me-2"></i>
                        Add New Product
                    </h5>
                </div>

                <div className="card-body p-4">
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

                    {error && (
                        <div className="alert alert-danger alert-dismissible fade show">
                            {error}
                            <button
                                type="button"
                                className="btn-close"
                                onClick={() => setError("")}
                            ></button>
                        </div>
                    )}

                    <form onSubmit={handleSubmit}>
                        <h6 className="text-primary mb-3">
                            Product Information
                        </h6>

                        <div className="row g-3">
                            <div className="col-md-6">
                                <label className="form-label">
                                    Product Name *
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

                            <div className="col-md-6">
                                <label className="form-label">
                                    Category *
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

                            <div className="col-md-6">
                                <label className="form-label">
                                    Base Unit *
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
                                    <option value="litre">Litre</option>
                                    <option value="ml">Millilitre (ml)</option>
                                    <option value="metre">Metre</option>
                                    <option value="pack">Pack</option>
                                    <option value="bottle">Bottle</option>
                                    <option value="carton">Carton</option>
                                </select>
                                <small className="text-muted">
                                    The unit in which your stock is stored.
                                </small>
                            </div>

                            <div className="col-md-6">
                                <label className="form-label">
                                    Available Stock *
                                </label>
                                <input
                                    type="number"
                                    name="quantity"
                                    className="form-control"
                                    min="0"
                                    step="0.001"
                                    placeholder="e.g. 100"
                                    value={formData.quantity}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                            <div className="col-md-6">
                                <label className="form-label">
                                    Buying Price per Base Unit (KSh) *
                                </label>
                                <input
                                    type="number"
                                    name="buying_price"
                                    className="form-control"
                                    min="0"
                                    step="0.01"
                                    placeholder="e.g. 120"
                                    value={formData.buying_price}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                            <div className="col-md-6">
                                <label className="form-label">
                                    Selling Price per Base Unit (KSh) *
                                </label>
                                <input
                                    type="number"
                                    name="selling_price"
                                    className="form-control"
                                    min="0"
                                    step="0.01"
                                    placeholder="e.g. 150"
                                    value={formData.selling_price}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>

                        <div className="alert alert-light border mt-3 mb-4">
                            <strong>Estimated profit per base unit: </strong>
                            <span
                                className={
                                    expectedProfit >= 0
                                        ? "text-success fw-bold"
                                        : "text-danger fw-bold"
                                }
                            >
                                KSh {formatMoney(expectedProfit)}
                            </span>
                        </div>

                        <hr />

                        <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
                            <div>
                                <h6 className="text-primary mb-1">
                                    Selling Options
                                </h6>
                                <small className="text-muted">
                                    Add alternative quantities and prices for
                                    selling this product.
                                </small>
                            </div>

                            <button
                                type="button"
                                className="btn btn-outline-primary btn-sm"
                                onClick={addSellingOption}
                            >
                                <i className="bi bi-plus-circle me-1"></i>
                                Add Selling Option
                            </button>
                        </div>

                        {sellingOptions.length === 0 && (
                            <div className="border rounded p-3 text-muted text-center mb-3">
                                No additional selling options added.
                                <br />
                                You can add them if the product is sold in
                                different quantities.
                            </div>
                        )}

                        {sellingOptions.map((option, index) => (
                            <div
                                className="card bg-light mb-3"
                                key={index}
                            >
                                <div className="card-body">
                                    <div className="d-flex justify-content-between align-items-center mb-3">
                                        <strong>
                                            Selling Option {index + 1}
                                        </strong>

                                        <button
                                            type="button"
                                            className="btn btn-outline-danger btn-sm"
                                            onClick={() =>
                                                removeSellingOption(index)
                                            }
                                        >
                                            <i className="bi bi-trash me-1"></i>
                                            Remove
                                        </button>
                                    </div>

                                    <div className="row g-3">
                                        <div className="col-md-4">
                                            <label className="form-label">
                                                Option Name *
                                            </label>
                                            <input
                                                type="text"
                                                className="form-control"
                                                placeholder="e.g. Half Kg"
                                                value={option.name}
                                                onChange={(e) =>
                                                    handleOptionChange(
                                                        index,
                                                        "name",
                                                        e.target.value
                                                    )
                                                }
                                            />
                                        </div>

                                        <div className="col-md-4">
                                            <label className="form-label">
                                                Quantity in Base Units *
                                            </label>
                                            <input
                                                type="number"
                                                className="form-control"
                                                min="0.001"
                                                step="0.001"
                                                placeholder="e.g. 0.5"
                                                value={option.quantity}
                                                onChange={(e) =>
                                                    handleOptionChange(
                                                        index,
                                                        "quantity",
                                                        e.target.value
                                                    )
                                                }
                                            />
                                            <small className="text-muted">
                                                Example: 0.5 kg for half a
                                                kilogram.
                                            </small>
                                        </div>

                                        <div className="col-md-4">
                                            <label className="form-label">
                                                Selling Price (KSh) *
                                            </label>
                                            <input
                                                type="number"
                                                className="form-control"
                                                min="0"
                                                step="0.01"
                                                placeholder="e.g. 80"
                                                value={option.selling_price}
                                                onChange={(e) =>
                                                    handleOptionChange(
                                                        index,
                                                        "selling_price",
                                                        e.target.value
                                                    )
                                                }
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}

                        <hr />

                        <div className="d-flex justify-content-end">
                            <button
                                type="submit"
                                className="btn btn-primary px-4"
                                disabled={loading}
                            >
                                {loading ? (
                                    <>
                                        <span className="spinner-border spinner-border-sm me-2"></span>
                                        Saving Product...
                                    </>
                                ) : (
                                    <>
                                        <i className="bi bi-save me-2"></i>
                                        Save Product
                                    </>
                                )}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}

export default AddProduct;
