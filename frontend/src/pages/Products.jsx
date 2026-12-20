
import { useEffect, useMemo, useState } from "react";
import API from "../services/api";
import AddProduct from "./AddProduct";
import "../CSS/Products.css";

const emptyForm = {
    name: "",
    category: "",
    base_unit: "piece",
    buying_price: "",
    selling_price: "",
    quantity: "",
};

export default function Products() {
    const [products, setProducts] = useState([]);
    const [lowStockThreshold, setLowStockThreshold] = useState(5);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const [showForm, setShowForm] = useState(false);
    const [editingProduct, setEditingProduct] = useState(null);
    const [formData, setFormData] = useState(emptyForm);
    const [sellingOptions, setSellingOptions] = useState([]);
    const [saving, setSaving] = useState(false);

    const [deletingProduct, setDeletingProduct] = useState(null);
    const [deleting, setDeleting] = useState(false);

    async function fetchProducts() {
        try {
            setLoading(true);
            setError("");

            const [productsResponse, settingsResponse] = await Promise.all([
                API.get("products/"),
                API.get("settings/"),
            ]);

            const productData = productsResponse.data;

            setProducts(
                Array.isArray(productData)
                    ? productData
                    : productData?.results || []
            );

            setLowStockThreshold(
                Number(settingsResponse.data.low_stock_threshold ?? 5)
            );
        } catch (err) {
            console.error(err);
            setError("Could not load products or business settings.");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        fetchProducts();
    }, []);

    const totalStock = useMemo(
        () => products.reduce(
            (total, product) => total + Number(product.quantity || 0),
            0
        ),
        [products]
    );

    const lowStockCount = useMemo(
        () => products.filter((product) => {
            const quantity = Number(product.quantity || 0);
            return quantity > 0 && quantity <= lowStockThreshold;
        }).length,
        [products, lowStockThreshold]
    );

    const outOfStockCount = useMemo(
        () => products.filter(
            (product) => Number(product.quantity || 0) <= 0
        ).length,
        [products]
    );

    const inventoryValue = useMemo(
        () => products.reduce(
            (total, product) =>
                total +
                Number(product.buying_price || 0) *
                Number(product.quantity || 0),
            0
        ),
        [products]
    );

    function handleEdit(product) {
        setEditingProduct(product);

        setFormData({
            name: product.name || "",
            category: product.category || "",
            base_unit: product.base_unit || "piece",
            buying_price: product.buying_price ?? "",
            selling_price: product.selling_price ?? "",
            quantity: product.quantity ?? "",
        });

        setSellingOptions(
            (product.selling_options || []).map((option) => ({
                id: option.id,
                name: option.name,
                quantity: option.quantity,
                selling_price: option.selling_price,
            }))
        );

        setShowForm(false);
        setDeletingProduct(null);
        setMessage("");
        setError("");
    }

    function handleChange(e) {
        const { name, value } = e.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value,
        }));
    }

    function addSellingOption() {
        setSellingOptions((previous) => [
            ...previous,
            {
                name: "",
                quantity: "",
                selling_price: "",
            },
        ]);
    }

    function handleOptionChange(index, field, value) {
        setSellingOptions((previous) =>
            previous.map((option, i) =>
                i === index
                    ? { ...option, [field]: value }
                    : option
            )
        );
    }

    function removeSellingOption(index) {
        setSellingOptions((previous) =>
            previous.filter((_, i) => i !== index)
        );
    }

    function cancelEdit() {
        setEditingProduct(null);
        setFormData(emptyForm);
        setSellingOptions([]);
        setError("");
    }

    async function handleUpdate(e) {
        e.preventDefault();

        setError("");
        setMessage("");

        if (
            !formData.name.trim() ||
            !formData.category.trim() ||
            formData.buying_price === "" ||
            formData.selling_price === "" ||
            formData.quantity === ""
        ) {
            setError("Please complete all required product fields.");
            return;
        }

        if (
            Number(formData.buying_price) < 0 ||
            Number(formData.selling_price) < 0 ||
            Number(formData.quantity) < 0
        ) {
            setError("Prices and stock quantity cannot be negative.");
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
                    `Complete all fields in Selling Option ${i + 1}, or remove it.`
                );
                return;
            }

            if (Number(option.quantity) <= 0) {
                setError(
                    `Selling Option ${i + 1} must have a quantity greater than zero.`
                );
                return;
            }

            if (Number(option.selling_price) < 0) {
                setError(
                    `Selling Option ${i + 1} cannot have a negative price.`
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
                ...(option.id ? { id: option.id } : {}),
                name: option.name.trim(),
                quantity: Number(option.quantity),
                selling_price: Number(option.selling_price),
            })),
        };

        try {
            setSaving(true);

            await API.put(
                `products/${editingProduct.id}/`,
                payload
            );

            setMessage("Product updated successfully!");
            cancelEdit();
            await fetchProducts();
        } catch (err) {
            console.error(err);

            const data = err.response?.data;

            if (data) {
                const details = Object.entries(data)
                    .map(([field, value]) => {
                        const description = Array.isArray(value)
                            ? value.join(" ")
                            : typeof value === "object"
                                ? JSON.stringify(value)
                                : value;

                        return `${field}: ${description}`;
                    })
                    .join(" | ");

                setError(details || "Could not update product.");
            } else {
                setError("Could not update product. Check your connection.");
            }
        } finally {
            setSaving(false);
        }
    }

    async function handleDelete() {
        if (!deletingProduct) return;

        try {
            setDeleting(true);
            setError("");
            setMessage("");

            await API.delete(
                `products/${deletingProduct.id}/`
            );

            setMessage(
                `${deletingProduct.name} was deleted successfully.`
            );

            setDeletingProduct(null);
            await fetchProducts();
        } catch (err) {
            console.error(err);

            setError(
                err.response?.data?.detail ||
                "Could not delete product. It may be linked to existing sales."
            );
        } finally {
            setDeleting(false);
        }
    }

    function formatMoney(value) {
        return Number(value || 0).toLocaleString("en-KE", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        });
    }

    function formatQuantity(value) {
        return Number(value || 0).toLocaleString("en-KE", {
            maximumFractionDigits: 3,
        });
    }

    function openAddForm() {
        setShowForm((previous) => !previous);
        cancelEdit();
        setDeletingProduct(null);
        setError("");
        setMessage("");
    }

    function getStockStatus(quantity) {
        const stock = Number(quantity || 0);

        if (stock <= 0) {
            return {
                label: "Out of Stock",
                className: "out",
            };
        }

        if (stock <= lowStockThreshold) {
            return {
                label: "Low Stock",
                className: "low",
            };
        }

        return {
            label: "In Stock",
            className: "normal",
        };
    }

    return (
        <div className="container-fluid px-0 products-page">

            {/* Page header */}
            <div className="products-heading">
                <div>
                    <div className="products-breadcrumb">
                        <i className="bi bi-grid"></i>
                        <span>Inventory</span>
                        <i className="bi bi-chevron-right"></i>
                        <strong>Products</strong>
                    </div>

                    <h2>Product Management</h2>

                    <p>
                        Manage your products, monitor stock and organize
                        your selling options.
                    </p>
                </div>

                <button
                    className={`btn ${
                        showForm
                            ? "btn-outline-secondary"
                            : "btn-primary"
                    }`}
                    onClick={openAddForm}
                >
                    <i
                        className={`bi ${
                            showForm ? "bi-x-lg" : "bi-plus-lg"
                        } me-2`}
                    ></i>
                    {showForm ? "Close Form" : "Add New Product"}
                </button>
            </div>

            {/* Notifications */}
            {message && (
                <div className="alert alert-success d-flex align-items-center gap-2">
                    <i className="bi bi-check-circle-fill"></i>
                    <span>{message}</span>

                    <button
                        className="btn-close ms-auto"
                        onClick={() => setMessage("")}
                    ></button>
                </div>
            )}

            {error && (
                <div className="alert alert-danger d-flex align-items-center gap-2">
                    <i className="bi bi-exclamation-circle-fill"></i>
                    <span>{error}</span>

                    <button
                        className="btn-close ms-auto"
                        onClick={() => setError("")}
                    ></button>
                </div>
            )}

            {/* Inventory summary */}
            <div className="row g-3 mb-4">

                <div className="col-12 col-sm-6 col-xl-3">
                    <div className="product-stat-card">
                        <div className="product-stat-icon blue">
                            <i className="bi bi-box-seam"></i>
                        </div>

                        <div>
                            <span>Total Products</span>
                            <h3>{products.length}</h3>
                            <small>Registered products</small>
                        </div>
                    </div>
                </div>

                <div className="col-12 col-sm-6 col-xl-3">
                    <div className="product-stat-card">
                        <div className="product-stat-icon purple">
                            <i className="bi bi-boxes"></i>
                        </div>

                        <div>
                            <span>Total Stock</span>
                            <h3>{formatQuantity(totalStock)}</h3>
                            <small>Combined base-unit quantities</small>
                        </div>
                    </div>
                </div>

                <div className="col-12 col-sm-6 col-xl-3">
                    <div className="product-stat-card">
                        <div className="product-stat-icon orange">
                            <i className="bi bi-exclamation-triangle"></i>
                        </div>

                        <div>
                            <span>Low Stock</span>
                            <h3>{lowStockCount}</h3>
                            <small>
                                {lowStockThreshold} or fewer units
                                (excluding out-of-stock products)
                            </small>
                        </div>
                    </div>
                </div>

                <div className="col-12 col-sm-6 col-xl-3">
                    <div className="product-stat-card">
                        <div className="product-stat-icon green">
                            <i className="bi bi-cash-stack"></i>
                        </div>

                        <div>
                            <span>Stock Cost Value</span>
                            <h3 className="money-stat">
                                KSh {formatMoney(inventoryValue)}
                            </h3>
                            <small>Based on buying prices</small>
                        </div>
                    </div>
                </div>

            </div>

            {/* Additional stock summary */}
            {outOfStockCount > 0 && (
                <div className="alert alert-danger d-flex align-items-center gap-2 mb-4">
                    <i className="bi bi-exclamation-octagon-fill"></i>
                    <span>
                        {outOfStockCount} product(s) are currently out of stock.
                    </span>
                </div>
            )}

            {/* Add product */}
            {showForm && (
                <div className="product-form-panel mb-4">
                    <div className="product-panel-heading">
                        <div>
                            <h5>
                                <i className="bi bi-plus-circle me-2"></i>
                                Register New Product
                            </h5>
                            <p>Enter the product information below.</p>
                        </div>
                    </div>

                    <AddProduct
                        onProductAdded={() => {
                            fetchProducts();
                            setShowForm(false);
                            setMessage("Product added successfully!");
                        }}
                    />
                </div>
            )}

            {/* Edit product */}
            {editingProduct && (
                <div className="product-form-panel mb-4">
                    <div className="product-panel-heading">
                        <div>
                            <h5>
                                <i className="bi bi-pencil-square me-2"></i>
                                Edit {editingProduct.name}
                            </h5>
                            <p>Update product details and selling options.</p>
                        </div>

                        <button
                            className="btn btn-light btn-sm"
                            onClick={cancelEdit}
                            disabled={saving}
                        >
                            <i className="bi bi-x-lg"></i>
                        </button>
                    </div>

                    <form onSubmit={handleUpdate}>
                        <div className="product-form-section">
                            <h6>
                                <i className="bi bi-info-circle me-2"></i>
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
                                        value={formData.quantity}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>

                                <div className="col-md-6">
                                    <label className="form-label">
                                        Buying Price (KSh) *
                                    </label>
                                    <input
                                        type="number"
                                        name="buying_price"
                                        className="form-control"
                                        min="0"
                                        step="0.01"
                                        value={formData.buying_price}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>

                                <div className="col-md-6">
                                    <label className="form-label">
                                        Selling Price (KSh) *
                                    </label>
                                    <input
                                        type="number"
                                        name="selling_price"
                                        className="form-control"
                                        min="0"
                                        step="0.01"
                                        value={formData.selling_price}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="product-form-section">
                            <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-3">
                                <div>
                                    <h6>
                                        <i className="bi bi-tags me-2"></i>
                                        Selling Options
                                    </h6>
                                    <p className="text-muted small mb-0">
                                        Configure different quantities and
                                        prices for this product.
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    className="btn btn-outline-primary btn-sm"
                                    onClick={addSellingOption}
                                >
                                    <i className="bi bi-plus-lg me-1"></i>
                                    Add Option
                                </button>
                            </div>

                            {sellingOptions.length === 0 && (
                                <div className="product-empty-options">
                                    <i className="bi bi-tags"></i>
                                    <p>No selling options added yet.</p>
                                </div>
                            )}

                            {sellingOptions.map((option, index) => (
                                <div
                                    className="selling-option-card"
                                    key={option.id ?? `new-${index}`}
                                >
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
                            ))}
                        </div>

                        <div className="d-flex justify-content-end gap-2 pt-3">
                            <button
                                type="button"
                                className="btn btn-light"
                                onClick={cancelEdit}
                                disabled={saving}
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                className="btn btn-primary"
                                disabled={saving}
                            >
                                {saving ? (
                                    <>
                                        <span className="spinner-border spinner-border-sm me-2"></span>
                                        Saving...
                                    </>
                                ) : (
                                    <>
                                        <i className="bi bi-check2-circle me-2"></i>
                                        Save Changes
                                    </>
                                )}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Delete confirmation */}
            {deletingProduct && (
                <div className="product-delete-panel mb-4">
                    <div className="d-flex align-items-start gap-3">
                        <div className="delete-icon">
                            <i className="bi bi-trash3"></i>
                        </div>

                        <div className="flex-grow-1">
                            <h5>Delete Product?</h5>
                            <p>
                                Are you sure you want to delete{" "}
                                <strong>{deletingProduct.name}</strong>?
                                This action cannot be undone.
                            </p>

                            <div className="d-flex gap-2">
                                <button
                                    className="btn btn-light btn-sm"
                                    onClick={() => setDeletingProduct(null)}
                                    disabled={deleting}
                                >
                                    Cancel
                                </button>

                                <button
                                    className="btn btn-danger btn-sm"
                                    onClick={handleDelete}
                                    disabled={deleting}
                                >
                                    {deleting ? "Deleting..." : "Confirm Delete"}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Inventory table */}
            <div className="product-table-panel">
                <div className="product-table-heading">
                    <div>
                        <h5>
                            <i className="bi bi-box-seam me-2"></i>
                            Inventory Overview
                        </h5>
                        <p>All registered products in your shop.</p>
                    </div>

                    <span className="product-count">
                        {products.length} Products
                    </span>
                </div>

                {loading ? (
                    <div className="product-loading">
                        <div className="spinner-border text-primary"></div>
                        <p>Loading your inventory...</p>
                    </div>
                ) : products.length === 0 ? (
                    <div className="product-empty">
                        <i className="bi bi-inbox"></i>
                        <h5>Your inventory is empty</h5>
                        <p>Add your first product to get started.</p>

                        <button
                            className="btn btn-primary"
                            onClick={() => setShowForm(true)}
                        >
                            <i className="bi bi-plus-lg me-2"></i>
                            Add Product
                        </button>
                    </div>
                ) : (
                    <div className="table-responsive">
                        <table className="table products-table">
                            <thead>
                            <tr>
                                <th>Product</th>
                                <th>Category</th>
                                <th>Base Unit</th>
                                <th>Buying Price</th>
                                <th>Selling Price</th>
                                <th>Available Stock</th>
                                <th>Options</th>
                                <th className="text-center">Actions</th>
                            </tr>
                            </thead>

                            <tbody>
                            {products.map((product) => {
                                const quantity = Number(product.quantity || 0);
                                const stockStatus = getStockStatus(quantity);

                                return (
                                    <tr key={product.id}>
                                        <td>
                                            <div className="product-name-cell">
                                                <div className="product-row-icon">
                                                    <i className="bi bi-box"></i>
                                                </div>

                                                <div>
                                                    <strong>{product.name}</strong>
                                                    <small>Product #{product.id}</small>
                                                </div>
                                            </div>
                                        </td>

                                        <td>
                                                <span className="category-pill">
                                                    {product.category}
                                                </span>
                                        </td>

                                        <td>
                                            {product.base_unit || "piece"}
                                        </td>

                                        <td>
                                            KSh {formatMoney(product.buying_price)}
                                        </td>

                                        <td className="selling-price">
                                            KSh {formatMoney(product.selling_price)}
                                        </td>

                                        <td>
                                            <div className="stock-cell">
                                                    <span
                                                        className={`stock-indicator ${stockStatus.className}`}
                                                    >
                                                        {stockStatus.label}
                                                    </span>

                                                <strong>
                                                    {formatQuantity(quantity)}
                                                </strong>

                                                <small>
                                                    {product.base_unit || "piece"}
                                                </small>
                                            </div>
                                        </td>

                                        <td>
                                                <span className="options-count">
                                                    <i className="bi bi-tags me-1"></i>
                                                    {(product.selling_options || []).length}
                                                </span>
                                        </td>

                                        <td>
                                            <div className="d-flex justify-content-center gap-2">
                                                <button
                                                    className="product-action-btn edit"
                                                    title="Edit Product"
                                                    onClick={() => handleEdit(product)}
                                                >
                                                    <i className="bi bi-pencil"></i>
                                                </button>

                                                <button
                                                    className="product-action-btn delete"
                                                    title="Delete Product"
                                                    onClick={() => {
                                                        setDeletingProduct(product);
                                                        setEditingProduct(null);
                                                        setShowForm(false);
                                                    }}
                                                >
                                                    <i className="bi bi-trash"></i>
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
