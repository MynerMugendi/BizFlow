
import { useEffect, useState } from "react";
import API from "../services/api";

export default function Expenses() {
    const [expenses, setExpenses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [editingExpense, setEditingExpense] = useState(null);
    const [filterCategory, setFilterCategory] = useState("All");

    const [message, setMessage] = useState("");
    const [messageType, setMessageType] = useState("success");

    const [deleteId, setDeleteId] = useState(null);
    const [deleting, setDeleting] = useState(false);

    const [formData, setFormData] = useState({
        description: "",
        category: "Other",
        amount: ""
    });

    const categories = [
        "Rent",
        "Electricity",
        "Transport",
        "Wages",
        "Packaging",
        "Other"
    ];

    const showMessage = (text, type = "success") => {
        setMessage(text);
        setMessageType(type);
    };

    const fetchExpenses = async () => {
        try {
            const response = await API.get("expenses/");
            setExpenses(response.data);
        } catch (error) {
            console.error("Error loading expenses:", error);
            showMessage("Could not load expenses.", "danger");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchExpenses();
    }, []);

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const resetForm = () => {
        setFormData({
            description: "",
            category: "Other",
            amount: ""
        });
        setEditingExpense(null);
        setShowForm(false);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            if (editingExpense) {
                await API.put(
                    `expenses/${editingExpense.id}/`,
                    formData
                );

                showMessage("Expense updated successfully!");
            } else {
                await API.post("expenses/", formData);

                showMessage("Expense added successfully!");
            }

            resetForm();
            await fetchExpenses();

        } catch (error) {
            console.error("Error saving expense:", error);
            showMessage(
                "Could not save expense. Please check the details.",
                "danger"
            );
        }
    };

    const handleEdit = (expense) => {
        setEditingExpense(expense);

        setFormData({
            description: expense.description,
            category: expense.category,
            amount: expense.amount
        });

        setShowForm(true);
    };

    const handleDelete = async () => {
        if (!deleteId) return;

        setDeleting(true);

        try {
            await API.delete(`expenses/${deleteId}/`);

            setDeleteId(null);
            showMessage("Expense deleted successfully!");

            await fetchExpenses();

        } catch (error) {
            console.error("Error deleting expense:", error);
            showMessage("Could not delete expense.", "danger");
            setDeleteId(null);
        } finally {
            setDeleting(false);
        }
    };

    const filteredExpenses =
        filterCategory === "All"
            ? expenses
            : expenses.filter(
                expense => expense.category === filterCategory
            );

    const totalExpenses = expenses.reduce(
        (total, expense) => total + Number(expense.amount),
        0
    );

    const formatCurrency = (amount) =>
        Number(amount).toLocaleString("en-KE", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });

    return (
        <div className="container-fluid">

            {/* Notifications */}
            {message && (
                <div
                    className={`alert alert-${messageType} alert-dismissible fade show`}
                    role="alert"
                >
                    {message}

                    <button
                        type="button"
                        className="btn-close"
                        onClick={() => setMessage("")}
                        aria-label="Close"
                    ></button>
                </div>
            )}

            {/* Page Header */}
            <div className="d-flex justify-content-between align-items-center mb-4">
                <div>
                    <h2 className="fw-bold">Expenses</h2>
                    <p className="text-muted mb-0">
                        Track and manage your business expenses.
                    </p>
                </div>

                <button
                    className="btn btn-primary"
                    onClick={() => {
                        resetForm();
                        setShowForm(true);
                    }}
                >
                    <i className="bi bi-plus-lg me-2"></i>
                    Add Expense
                </button>
            </div>

            {/* Total Expenses */}
            <div className="row mb-4">
                <div className="col-md-4">
                    <div className="card shadow-sm border-0">
                        <div className="card-body">
                            <p className="text-muted mb-1">
                                Total Expenses
                            </p>

                            <h3 className="fw-bold text-danger">
                                Ksh {formatCurrency(totalExpenses)}
                            </h3>

                            <small className="text-muted">
                                All recorded expenses
                            </small>
                        </div>
                    </div>
                </div>
            </div>

            {/* Add/Edit Expense Form */}
            {showForm && (
                <div className="card shadow-sm mb-4 border-0">
                    <div className="card-header bg-white py-3">
                        <h5 className="mb-0">
                            {editingExpense
                                ? "Edit Expense"
                                : "Add New Expense"}
                        </h5>
                    </div>

                    <div className="card-body">
                        <form onSubmit={handleSubmit}>
                            <div className="row g-3">

                                <div className="col-md-4">
                                    <label className="form-label">
                                        Description
                                    </label>

                                    <input
                                        type="text"
                                        name="description"
                                        className="form-control"
                                        placeholder="e.g. December shop rent"
                                        value={formData.description}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>

                                <div className="col-md-4">
                                    <label className="form-label">
                                        Category
                                    </label>

                                    <select
                                        name="category"
                                        className="form-select"
                                        value={formData.category}
                                        onChange={handleChange}
                                    >
                                        {categories.map(category => (
                                            <option
                                                key={category}
                                                value={category}
                                            >
                                                {category}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="col-md-4">
                                    <label className="form-label">
                                        Amount (Ksh)
                                    </label>

                                    <input
                                        type="number"
                                        name="amount"
                                        className="form-control"
                                        min="0.01"
                                        step="0.01"
                                        value={formData.amount}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>

                            </div>

                            <div className="mt-4">
                                <button
                                    type="submit"
                                    className="btn btn-success me-2"
                                >
                                    {editingExpense
                                        ? "Update Expense"
                                        : "Save Expense"}
                                </button>

                                <button
                                    type="button"
                                    className="btn btn-secondary"
                                    onClick={resetForm}
                                >
                                    Cancel
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Expense Records */}
            <div className="card shadow-sm border-0">
                <div className="card-header bg-white py-3 d-flex justify-content-between align-items-center">
                    <h5 className="mb-0">Expense Records</h5>

                    <select
                        className="form-select"
                        style={{ maxWidth: "180px" }}
                        value={filterCategory}
                        onChange={(e) =>
                            setFilterCategory(e.target.value)
                        }
                    >
                        <option value="All">All Categories</option>

                        {categories.map(category => (
                            <option key={category} value={category}>
                                {category}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="card-body">

                    {loading ? (
                        <div className="text-center py-4">
                            <div className="spinner-border text-primary"></div>
                            <p className="text-muted mt-2">
                                Loading expenses...
                            </p>
                        </div>
                    ) : filteredExpenses.length === 0 ? (
                        <div className="text-center py-5">
                            <i className="bi bi-wallet2 display-4 text-muted"></i>

                            <h5 className="mt-3">
                                No expenses found
                            </h5>

                            <p className="text-muted">
                                Add your first business expense.
                            </p>
                        </div>
                    ) : (
                        <div className="table-responsive">
                            <table className="table table-hover align-middle">
                                <thead className="table-light">
                                <tr>
                                    <th>#</th>
                                    <th>Description</th>
                                    <th>Category</th>
                                    <th>Amount</th>
                                    <th>Date Recorded</th>
                                    <th>Actions</th>
                                </tr>
                                </thead>

                                <tbody>
                                {filteredExpenses.map((expense, index) => (
                                    <tr key={expense.id}>
                                        <td>{index + 1}</td>

                                        <td className="fw-semibold">
                                            {expense.description}
                                        </td>

                                        <td>
                                                <span className="badge bg-light text-dark">
                                                    {expense.category}
                                                </span>
                                        </td>

                                        <td className="fw-semibold text-danger">
                                            Ksh {formatCurrency(expense.amount)}
                                        </td>

                                        <td>
                                            {new Date(
                                                expense.date_recorded
                                            ).toLocaleDateString()}
                                        </td>

                                        <td>
                                            <button
                                                className="btn btn-sm btn-outline-primary me-2"
                                                onClick={() =>
                                                    handleEdit(expense)
                                                }
                                            >
                                                Edit
                                            </button>

                                            <button
                                                className="btn btn-sm btn-outline-danger"
                                                onClick={() =>
                                                    setDeleteId(expense.id)
                                                }
                                            >
                                                Delete
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>

            {/* Delete Confirmation Modal */}
            {deleteId !== null && (
                <div
                    className="modal d-block"
                    tabIndex="-1"
                    role="dialog"
                    style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
                >
                    <div className="modal-dialog modal-dialog-centered">
                        <div className="modal-content">

                            <div className="modal-header">
                                <h5 className="modal-title">
                                    Confirm Deletion
                                </h5>

                                <button
                                    type="button"
                                    className="btn-close"
                                    onClick={() => setDeleteId(null)}
                                    disabled={deleting}
                                ></button>
                            </div>

                            <div className="modal-body">
                                Are you sure you want to delete this expense?
                                This action cannot be undone.
                            </div>

                            <div className="modal-footer">
                                <button
                                    className="btn btn-secondary"
                                    onClick={() => setDeleteId(null)}
                                    disabled={deleting}
                                >
                                    Cancel
                                </button>

                                <button
                                    className="btn btn-danger"
                                    onClick={handleDelete}
                                    disabled={deleting}
                                >
                                    {deleting ? "Deleting..." : "Delete Expense"}
                                </button>
                            </div>

                        </div>
                    </div>
                </div>
            )}

        </div>
    );
}
