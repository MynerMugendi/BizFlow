
import { useEffect, useState } from "react";
import API from "../services/api";
import AddProduct from "./AddProduct";
import "./Products.css";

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
        <div className="products-page">
            <h1>Products</h1>


            <button onClick={() => setShowForm(!showForm)}>
                {showForm ? "Close Form" : "Add Product"}
            </button>

            {showForm && (
                <AddProduct
                    onProductAdded={() => {
                        fetchProducts();
                        setShowForm(false);
                    }}
                />
            )}

            {loading && <p>Loading products...</p>}

            {error && <p>{error}</p>}

            {!loading && !error && (
                <table className="products-table">
                    <thead>
                    <tr>
                        <th>Name</th>
                        <th>Category</th>
                        <th>Buying Price</th>
                        <th>Selling Price</th>
                        <th>Quantity</th>
                    </tr>
                    </thead>

                    <tbody>
                    {products.map((product) => (
                        <tr key={product.id}>
                            <td>{product.name}</td>
                            <td>{product.category}</td>
                            <td>Ksh {product.buying_price}</td>
                            <td>Ksh {product.selling_price}</td>
                            <td>{product.quantity}</td>
                        </tr>
                    ))}
                    </tbody>
                </table>
            )}
        </div>
    );
}
