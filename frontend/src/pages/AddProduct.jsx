
import { useState } from "react";
import API from "../services/api";

export default function AddProduct({ onProductAdded }) {
    const [formData, setFormData] = useState({
        name: "",
        category: "",
        buying_price: "",
        selling_price: "",
        quantity: ""
    });

    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    function handleChange(e) {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    }

    async function handleSubmit(e) {
        e.preventDefault();

        setMessage("");
        setError("");

        try {
            await API.post("products/", {
                ...formData,
                buying_price: Number(formData.buying_price),
                selling_price: Number(formData.selling_price),
                quantity: Number(formData.quantity)
            });

            setMessage("Product added successfully!");

            setFormData({
                name: "",
                category: "",
                buying_price: "",
                selling_price: "",
                quantity: ""
            });

            onProductAdded();

        } catch (err) {
            console.error(err);
            setError("Failed to add product. Please check your details.");
        }
    }

    return (
        <div>
            <h2>Add New Product</h2>

            {message && <p>{message}</p>}
            {error && <p>{error}</p>}

            <form onSubmit={handleSubmit}>
                <input
                    type="text"
                    name="name"
                    placeholder="Product Name"
                    value={formData.name}
                    onChange={handleChange}
                    required
                />

                <input
                    type="text"
                    name="category"
                    placeholder="Category"
                    value={formData.category}
                    onChange={handleChange}
                    required
                />

                <input
                    type="number"
                    name="buying_price"
                    placeholder="Buying Price"
                    value={formData.buying_price}
                    onChange={handleChange}
                    min="0"
                    step="0.01"
                    required
                />

                <input
                    type="number"
                    name="selling_price"
                    placeholder="Selling Price"
                    value={formData.selling_price}
                    onChange={handleChange}
                    min="0"
                    step="0.01"
                    required
                />

                <input
                    type="number"
                    name="quantity"
                    placeholder="Quantity"
                    value={formData.quantity}
                    onChange={handleChange}
                    min="0"
                    step="1"
                    required
                />

                <button type="submit">Save Product</button>
            </form>
        </div>
    );
}
