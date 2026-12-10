
import { useEffect, useState } from "react";
import API from "../services/api";
import AddProduct from "./AddProduct";

export default function Products() {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [showForm, setShowForm] = useState(false);

    function fetchProducts() {
        API.get("products/")
            .then((response) => {
                setProducts(response.data);
                setLoading(false);
                setError("");
            })
            .catch((error) => {
                console.error(error);
                setError("Could not load products.");
                setLoading(false);
            });
    }

    useEffect(() => {
        fetchProducts();
    }, []);

    return (
        <div className="container-fluid p-4">

            {/* Page heading */}
            <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3">
                <div>
                    <h2 className="fw-bold text-primary mb-1">
                        Products
                    </h2>
                    <p className="text-secondary mb-0">
                        Manage your shop inventory.
                    </p>
                </div>

                <button
                    className={`btn ${showForm ? "btn-outline-danger" : "btn-primary"}`}
                    onClick={() => setShowForm(!showForm)}
                >
                    <i className={`bi ${showForm ? "bi-x-circle" : "bi-plus-circle"} me-2`}></i>
                    {showForm ? "Close Form" : "Add Product"}
                </button>
            </div>

            {/* Add product form */}
            {showForm && (
                <div className="mb-4">
                    <AddProduct
                        onProductAdded={() => {
                            fetchProducts();
                            setShowForm(false);
                        }}
                    />
                </div>
            )}

            {/* Loading */}
            {loading && (
                <div className="text-center py-5">
                    <div className="spinner-border text-primary" role="status">
                        <span className="visually-hidden">Loading...</span>
                    </div>
                    <p className="text-secondary mt-2">
                        Loading products...
                    </p>
                </div>
            )}

            {/* Error */}
            {error && (
                <div className="alert alert-danger" role="alert">
                    <i className="bi bi-exclamation-triangle me-2"></i>
                    {error}
                </div>
            )}

            {/* Products table */}
            {!loading && !error && (
                <div className="card border-0 shadow-sm">
                    <div className="card-header bg-white py-3">
                        <h5 className="fw-bold mb-0">
                            <i className="bi bi-box-seam text-primary me-2"></i>
                            Inventory List
                        </h5>
                    </div>

                    <div className="table-responsive">
                        <table className="table table-hover align-middle mb-0">
                            <thead className="table-primary">
                            <tr>
                                <th className="px-3 py-3">Name</th>
                                <th className="py-3">Category</th>
                                <th className="py-3">Buying Price</th>
                                <th className="py-3">Selling Price</th>
                                <th className="py-3">Quantity</th>
                            </tr>
                            </thead>

                            <tbody>
                            {products.map((product) => (
                                <tr key={product.id}>
                                    <td className="px-3 fw-semibold">
                                        {product.name}
                                    </td>
                                    <td>{product.category}</td>
                                    <td>
                                        Ksh {Number(product.buying_price).toLocaleString("en-KE")}
                                    </td>
                                    <td>
                                        Ksh {Number(product.selling_price).toLocaleString("en-KE")}
                                    </td>
                                    <td>
                                            <span className={`badge ${
                                                product.quantity <= 5
                                                    ? "text-bg-danger"
                                                    : "text-bg-success"
                                            }`}>
                                                {product.quantity}
                                            </span>
                                    </td>
                                </tr>
                            ))}

                            {products.length === 0 && (
                                <tr>
                                    <td colSpan="5" className="text-center py-5 text-secondary">
                                        <i className="bi bi-inbox fs-2 d-block mb-2"></i>
                                        No products found. Add your first product.
                                    </td>
                                </tr>
                            )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
}
