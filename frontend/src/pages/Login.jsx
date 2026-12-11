
import { useState } from "react";
import API from "../services/api";
import "../CSS/Login.css";

export default function Login({ onLogin }) {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    async function handleSubmit(e) {
        e.preventDefault();
        setError("");

        if (!username.trim() || !password) {
            setError("Enter your username and password.");
            return;
        }

        try {
            setLoading(true);

            const response = await API.post("login/", {
                username: username.trim(),
                password,
            });

            if (!response.data.token) {
                throw new Error("The server did not return an authentication token.");
            }

            localStorage.setItem("bizflow_token", response.data.token);
            onLogin(response.data.token);
        } catch (err) {
            console.error("Login error:", err);

            if (err.response?.status === 400) {
                setError("Invalid username or password.");
            } else {
                setError(
                    err.response?.data?.non_field_errors?.[0] ||
                    err.message ||
                    "Unable to log in. Check your connection."
                );
            }
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="login-page">
            <div className="login-card">
                <div className="login-brand">
                    <div className="login-logo">
                        <i className="bi bi-box-seam"></i>
                    </div>
                    <h1>Biz<span>Flow</span></h1>
                    <p>Smart Business Management</p>
                </div>

                <div className="login-heading">
                    <h2>Welcome back</h2>
                    <p>Sign in to manage your business.</p>
                </div>

                {error && (
                    <div className="login-error">
                        <i className="bi bi-exclamation-circle-fill"></i>
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit}>
                    <div className="login-form-group">
                        <label htmlFor="username">Username</label>
                        <div className="login-input-wrapper">
                            <i className="bi bi-person"></i>
                            <input
                                id="username"
                                type="text"
                                placeholder="Enter your username"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                autoComplete="username"
                                required
                            />
                        </div>
                    </div>

                    <div className="login-form-group">
                        <label htmlFor="password">Password</label>
                        <div className="login-input-wrapper">
                            <i className="bi bi-lock"></i>
                            <input
                                id="password"
                                type={showPassword ? "text" : "password"}
                                placeholder="Enter your password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                autoComplete="current-password"
                                required
                            />
                            <button
                                type="button"
                                className="login-password-toggle"
                                onClick={() => setShowPassword(!showPassword)}
                                aria-label={showPassword ? "Hide password" : "Show password"}
                            >
                                <i className={`bi ${showPassword ? "bi-eye-slash" : "bi-eye"}`}></i>
                            </button>
                        </div>
                    </div>

                    <button
                        type="submit"
                        className="login-submit"
                        disabled={loading}
                    >
                        {loading ? (
                            <>
                                <span className="spinner-border spinner-border-sm me-2"></span>
                                Signing in...
                            </>
                        ) : (
                            <>
                                Sign In
                                <i className="bi bi-arrow-right ms-2"></i>
                            </>
                        )}
                    </button>
                </form>

                <div className="login-footer">
                    <i className="bi bi-shield-lock me-1"></i>
                    Secure business management
                </div>
            </div>

            <p className="login-copyright">
                © {new Date().getFullYear()} BizFlow. All rights reserved.
            </p>
        </div>
    );
}
