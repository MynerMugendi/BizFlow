
import { useEffect, useState } from "react";
import API from "../services/api";
import "../CSS/Expenses.css";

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

    const formatDate = (date) => {
        if (!date) return "—";

        return new Date(date).toLocaleDateString("en-KE", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    };

    const categoryCount = categories.reduce((count, category) => {
        count[category] = expenses.filter(
            expense => expense.category === category
        ).length;

        return count;
    }, {});

    return (
        <div className="expenses-page">

            {/* Page Header */}
            <div className="expenses-heading">
                <div>
                    <div className="expenses-breadcrumb">
                        <span>BizFlow</span>
                        <i className="bi bi-chevron-right"></i>
                        <span>Expenses</span>
                    </div>

                    <h2>Expenses</h2>

                    <p>
                        Monitor, record and manage your business expenses.
                    </p>
                </div>

                <button
                    className="expenses-add-btn"
                    onClick={() => {
                        resetForm();
                        setShowForm(true);
                    }}
                >
                    <i className="bi bi-plus-lg"></i>
                    Add Expense
                </button>
            </div>

            {/* Notifications */}
            {message && (
                <div
                    className={`alert alert-${messageType} alert-dismissible fade show expenses-alert`}
                    role="alert"
                >
                    <i className={`bi ${
                        messageType === "success"
                            ? "bi-check-circle-fill"
                            : "bi-exclamation-triangle-fill"
                    } me-2`}></i>

                    {message}

                    <button
                        type="button"
                        className="btn-close"
                        onClick={() => setMessage("")}
                        aria-label="Close"
                    ></button>
                </div>
            )}

            {/* Expense Overview */}
            <div className="expenses-overview">

                <div className="expenses-stat-card">
                    <div className="expenses-stat-top">
                        <div className="expenses-stat-icon expenses-icon-red">
                            <i className="bi bi-wallet2"></i>
                        </div>

                        <span className="expenses-stat-label">
                            All recorded expenses
                        </span>
                    </div>

                    <h3>KSh {formatCurrency(totalExpenses)}</h3>

                    <div className="expenses-stat-footer">
                        <span>Total expenditure</span>
                        <span className="expenses-stat-indicator">
                            <i className="bi bi-receipt"></i>
                            {expenses.length} records
                        </span>
                    </div>
                </div>

                <div className="expenses-stat-card">
                    <div className="expenses-stat-top">
                        <div className="expenses-stat-icon expenses-icon-blue">
                            <i className="bi bi-list-check"></i>
                        </div>

                        <span className="expenses-stat-label">
                            Expense records
                        </span>
                    </div>

                    <h3>{expenses.length}</h3>

                    <div className="expenses-stat-footer">
                        <span>All recorded transactions</span>
                        <span className="expenses-stat-indicator">
                            <i className="bi bi-clipboard-data"></i>
                            Records
                        </span>
                    </div>
                </div>

                <div className="expenses-stat-card">
                    <div className="expenses-stat-top">
                        <div className="expenses-stat-icon expenses-icon-purple">
                            <i className="bi bi-tags"></i>
                        </div>

                        <span className="expenses-stat-label">
                            Expense categories
                        </span>
                    </div>

                    <h3>
                        {categories.filter(
                            category => categoryCount[category] > 0
                        ).length}
                    </h3>

                    <div className="expenses-stat-footer">
                        <span>Categories in use</span>
                        <span className="expenses-stat-indicator">
                            <i className="bi bi-grid"></i>
                            Categories
                        </span>
                    </div>
                </div>

            </div>

            {/* Add/Edit Form */}
            {showForm && (
                <div className="expenses-form-panel">

                    <div className="expenses-panel-heading">
                        <div className="d-flex align-items-center gap-3">
                            <div className="expenses-panel-icon">
                                <i className={`bi ${
                                    editingExpense
                                        ? "bi-pencil-square"
                                        : "bi-plus-circle"
                                }`}></i>
                            </div>

                            <div>
                                <h5>
                                    {editingExpense
                                        ? "Edit Expense"
                                        : "Add New Expense"}
                                </h5>

                                <p>
                                    Enter the details of your business expense.
                                </p>
                            </div>
                        </div>

                        <button
                            type="button"
                            className="expenses-close-btn"
                            onClick={resetForm}
                            aria-label="Close form"
                        >
                            <i className="bi bi-x-lg"></i>
                        </button>
                    </div>

                    <form
                        className="expenses-form-body"
                        onSubmit={handleSubmit}
                    >
                        <div className="row g-3">

                            <div className="col-md-4">
                                <label className="form-label">
                                    Expense Description
                                </label>

                                <input
                                    type="text"
                                    name="description"
                                    className="form-control expenses-input"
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
                                    className="form-select expenses-input"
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
                                    Amount (KSh)
                                </label>

                                <input
                                    type="number"
                                    name="amount"
                                    className="form-control expenses-input"
                                    placeholder="0.00"
                                    min="0.01"
                                    step="0.01"
                                    value={formData.amount}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                        </div>

                        <div className="expenses-form-actions">
                            <button
                                type="submit"
                                className="expenses-save-btn"
                            >
                                <i className={`bi ${
                                    editingExpense
                                        ? "bi-check-lg"
                                        : "bi-plus-lg"
                                } me-2`}></i>

                                {editingExpense
                                    ? "Update Expense"
                                    : "Save Expense"}
                            </button>

                            <button
                                type="button"
                                className="expenses-cancel-btn"
                                onClick={resetForm}
                            >
                                Cancel
                            </button>
                        </div>
                    </form>

                </div>
            )}

            {/* Expense Records */}
            <div className="expenses-records-panel">

                <div className="expenses-records-heading">
                    <div>
                        <h5>Expense Records</h5>
                        <p>View and manage your recorded expenses.</p>
                    </div>

                    <div className="expenses-filter">
                        <i className="bi bi-funnel"></i>

                        <select
                            className="form-select"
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
                </div>

                <div className="expenses-table-container">

                    {loading ? (
                        <div className="expenses-loading">
                            <div className="spinner-border text-primary"></div>
                            <p>Loading expenses...</p>
                        </div>
                    ) : filteredExpenses.length === 0 ? (
                        <div className="expenses-empty-state">
                            <div className="expenses-empty-icon">
                                <i className="bi bi-wallet2"></i>
                            </div>

                            <h5>No expenses found</h5>

                            <p>
                                {filterCategory === "All"
                                    ? "Start by recording your first business expense."
                                    : `There are no recorded ${filterCategory.toLowerCase()} expenses.`}
                            </p>

                            {filterCategory === "All" && (
                                <button
                                    className="expenses-add-btn"
                                    onClick={() => {
                                        resetForm();
                                        setShowForm(true);
                                    }}
                                >
                                    <i className="bi bi-plus-lg"></i>
                                    Add First Expense
                                </button>
                            )}
                        </div>
                    ) : (
                        <div className="table-responsive">
                            <table className="table expenses-table align-middle">
                                <thead>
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
                                        <td className="expenses-row-number">
                                            {index + 1}
                                        </td>

                                        <td>
                                            <div className="expenses-description">
                                                <div className="expenses-description-icon">
                                                    <i className="bi bi-receipt"></i>
                                                </div>

                                                <span>
                                                        {expense.description}
                                                    </span>
                                            </div>
                                        </td>

                                        <td>
                                                <span className={`expenses-category expenses-category-${expense.category.toLowerCase()}`}>
                                                    {expense.category}
                                                </span>
                                        </td>

                                        <td className="expenses-amount">
                                            KSh {formatCurrency(expense.amount)}
                                        </td>

                                        <td className="expenses-date">
                                            {formatDate(expense.date_recorded)}
                                        </td>

                                        <td>
                                            <div className="expenses-actions">
                                                <button
                                                    className="expenses-edit-btn"
                                                    onClick={() =>
                                                        handleEdit(expense)
                                                    }
                                                    title="Edit expense"
                                                >
                                                    <i className="bi bi-pencil-square"></i>
                                                </button>

                                                <button
                                                    className="expenses-delete-btn"
                                                    onClick={() =>
                                                        setDeleteId(expense.id)
                                                    }
                                                    title="Delete expense"
                                                >
                                                    <i className="bi bi-trash3"></i>
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                </div>

                {!loading && filteredExpenses.length > 0 && (
                    <div className="expenses-table-footer">
                        <span>
                            Showing {filteredExpenses.length} expense
                            {filteredExpenses.length !== 1 ? "s" : ""}
                        </span>

                        <strong>
                            Filtered total: KSh{" "}
                            {formatCurrency(
                                filteredExpenses.reduce(
                                    (total, expense) =>
                                        total + Number(expense.amount),
                                    0
                                )
                            )}
                        </strong>
                    </div>
                )}

            </div>

            {/* Delete Confirmation Modal */}
            {deleteId !== null && (
                <div className="expenses-modal-backdrop">
                    <div
                        className="expenses-modal-content"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="delete-expense-title"
                    >
                        <div className="expenses-delete-icon">
                            <i className="bi bi-trash3"></i>
                        </div>

                        <h5 id="delete-expense-title">
                            Delete Expense?
                        </h5>

                        <p>
                            Are you sure you want to delete this expense?
                            This action cannot be undone.
                        </p>

                        <div className="expenses-modal-actions">
                            <button
                                className="expenses-cancel-btn"
                                onClick={() => setDeleteId(null)}
                                disabled={deleting}
                            >
                                Cancel
                            </button>

                            <button
                                className="expenses-confirm-delete-btn"
                                onClick={handleDelete}
                                disabled={deleting}
                            >
                                {deleting ? (
                                    <>
                                        <span className="spinner-border spinner-border-sm me-2"></span>
                                        Deleting...
                                    </>
                                ) : (
                                    <>
                                        <i className="bi bi-trash3 me-2"></i>
                                        Delete Expense
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
}
