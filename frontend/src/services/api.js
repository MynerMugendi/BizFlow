
import axios from "axios";

const API_BASE_URL =
    import.meta.env.VITE_API_BASE_URL ||
    (import.meta.env.DEV
        ? "http://127.0.0.1:8000/api/"
        : "https://bizflow-production-8455e26c.up.railway.app/api/");

const API = axios.create({
    baseURL: API_BASE_URL,
});

// Automatically attach the authentication token.
API.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem("bizflow_token");

        if (token) {
            config.headers.Authorization = `Token ${token}`;
        }

        return config;
    },
    (error) => Promise.reject(error)
);

// Handle expired or invalid authentication tokens.
API.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem("bizflow_token");

            window.dispatchEvent(
                new Event("bizflow:unauthorized")
            );
        }

        return Promise.reject(error);
    }
);

export default API;
