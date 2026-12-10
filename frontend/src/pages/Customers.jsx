//
// import { useEffect, useState } from "react";
// import API from "../services/api";
//
// export default function Customers() {
//     const [customers, setCustomers] = useState([]);
//     const [loading, setLoading] = useState(true);
//     const [showForm, setShowForm] = useState(false);
//     const [editingCustomer, setEditingCustomer] = useState(null);
//
//     const [formData, setFormData] = useState({
//         name: "",
//         phone: "",
//         email: "",
//         address: ""
//     });
//
//     const fetchCustomers = async () => {
//         try {
//             const response = await API.get("customers/");
//             setCustomers(response.data);
//         } catch (error) {
//             console.error("Error loading customers:", error);
//             alert("Could not load customers.");
//         } finally {
//             setLoading(false);
//         }
//     };
//
//     useEffect(() => {
//         fetchCustomers();
//     }, []);
//
//     const handleChange = (e) => {
//         setFormData({
//             ...formData,
//             [e.target.name]: e.target.value
//         });
//     };
//
//     const resetForm = () => {
//         setFormData({
//             name: "",
//             phone: "",
//             email: "",
//             address: ""
//         });
//         setEditingCustomer(null);
//         setShowForm(false);
//     };
//
//     const handleSubmit = async (e) => {
//         e.preventDefault();
//
//         try {
//             if (editingCustomer) {
//                 await API.put(
//                     `customers/${editingCustomer.id}/`,
//                     formData
//                 );
//                 alert("Customer updated successfully!");
//             } else {
//                 await API.post("customers/", formData);
//                 alert("Customer added successfully!");
//             }
//
//             resetForm();
//             fetchCustomers();
//         } catch (error) {
//             console.error("Error saving customer:", error);
//             alert("Could not save customer. Please check the details.");
//         }
//     };
//
//     const handleEdit = (customer) => {
//         setEditingCustomer(customer);
//         setFormData({
//             name: customer.name,
//             phone: customer.phone,
//             email: customer.email || "",
//             address: customer.address || ""
//         });
//         setShowForm(true);
//     };
//
//     const handleDelete = async (id) => {
//         if (!window.confirm("Are you sure you want to delete this customer?")) {
//             return;
//         }
//
//         try {
//             await API.delete(`customers/${id}/`);
//             alert("Customer deleted successfully!");
//             fetchCustomers();
//         } catch (error) {
//             console.error("Error deleting customer:", error);
//             alert("Could not delete customer.");
//         }
//     };
//
//     return (
//         <div className="container-fluid">
//             <div className="d-flex justify-content-between align-items-center mb-4">
//                 <div>
//                     <h2 className="fw-bold">Customers</h2>
//                     <p className="text-muted mb-0">
//                         Manage your business customers.
//                     </p>
//                 </div>
//
//                 <button
//                     className="btn btn-primary"
//                     onClick={() => {
//                         resetForm();
//                         setShowForm(true);
//                     }}
//                 >
//                     <i className="bi bi-plus-lg me-2"></i>
//                     Add Customer
//                 </button>
//             </div>
//
//             {showForm && (
//                 <div className="card shadow-sm mb-4">
//                     <div className="card-header bg-white py-3">
//                         <h5 className="mb-0">
//                             {editingCustomer ? "Edit Customer" : "Add New Customer"}
//                         </h5>
//                     </div>
//
//                     <div className="card-body">
//                         <form onSubmit={handleSubmit}>
//                             <div className="row g-3">
//                                 <div className="col-md-6">
//                                     <label className="form-label">Full Name</label>
//                                     <input
//                                         type="text"
//                                         name="name"
//                                         className="form-control"
//                                         value={formData.name}
//                                         onChange={handleChange}
//                                         required
//                                     />
//                                 </div>
//
//                                 <div className="col-md-6">
//                                     <label className="form-label">Phone Number</label>
//                                     <input
//                                         type="tel"
//                                         name="phone"
//                                         className="form-control"
//                                         value={formData.phone}
//                                         onChange={handleChange}
//                                         required
//                                     />
//                                 </div>
//
//                                 <div className="col-md-6">
//                                     <label className="form-label">Email (Optional)</label>
//                                     <input
//                                         type="email"
//                                         name="email"
//                                         className="form-control"
//                                         value={formData.email}
//                                         onChange={handleChange}
//                                     />
//                                 </div>
//
//                                 <div className="col-md-6">
//                                     <label className="form-label">Address</label>
//                                     <input
//                                         type="text"
//                                         name="address"
//                                         className="form-control"
//                                         value={formData.address}
//                                         onChange={handleChange}
//                                     />
//                                 </div>
//                             </div>
//
//                             <div className="mt-4">
//                                 <button type="submit" className="btn btn-success me-2">
//                                     {editingCustomer ? "Update Customer" : "Save Customer"}
//                                 </button>
//
//                                 <button
//                                     type="button"
//                                     className="btn btn-secondary"
//                                     onClick={resetForm}
//                                 >
//                                     Cancel
//                                 </button>
//                             </div>
//                         </form>
//                     </div>
//                 </div>
//             )}
//
//             <div className="card shadow-sm">
//                 <div className="card-header bg-white py-3">
//                     <h5 className="mb-0">Customer Records</h5>
//                 </div>
//
//                 <div className="card-body">
//                     {loading ? (
//                         <p className="text-muted">Loading customers...</p>
//                     ) : customers.length === 0 ? (
//                         <div className="text-center py-5">
//                             <i className="bi bi-people display-4 text-muted"></i>
//                             <h5 className="mt-3">No customers yet</h5>
//                             <p className="text-muted">
//                                 Add your first customer to get started.
//                             </p>
//                         </div>
//                     ) : (
//                         <div className="table-responsive">
//                             <table className="table table-hover align-middle">
//                                 <thead className="table-light">
//                                 <tr>
//                                     <th>#</th>
//                                     <th>Name</th>
//                                     <th>Phone</th>
//                                     <th>Email</th>
//                                     <th>Address</th>
//                                     <th>Date Added</th>
//                                     <th>Actions</th>
//                                 </tr>
//                                 </thead>
//
//                                 <tbody>
//                                 {customers.map((customer, index) => (
//                                     <tr key={customer.id}>
//                                         <td>{index + 1}</td>
//                                         <td className="fw-semibold">{customer.name}</td>
//                                         <td>{customer.phone}</td>
//                                         <td>{customer.email || "—"}</td>
//                                         <td>{customer.address || "—"}</td>
//                                         <td>
//                                             {new Date(customer.date_added).toLocaleDateString()}
//                                         </td>
//                                         <td>
//                                             <button
//                                                 className="btn btn-sm btn-outline-primary me-2"
//                                                 onClick={() => handleEdit(customer)}
//                                             >
//                                                 Edit
//                                             </button>
//
//                                             <button
//                                                 className="btn btn-sm btn-outline-danger"
//                                                 onClick={() => handleDelete(customer.id)}
//                                             >
//                                                 Delete
//                                             </button>
//                                         </td>
//                                     </tr>
//                                 ))}
//                                 </tbody>
//                             </table>
//                         </div>
//                     )}
//                 </div>
//             </div>
//         </div>
//     );
// }
