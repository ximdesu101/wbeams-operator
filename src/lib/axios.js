import axios from "axios";

import {
    isMaintenanceActive,
    markMaintenanceActive,
} from "@/lib/maintenance";

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL,
    headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
    },
});

api.interceptors.request.use((config) => {
    const token = localStorage.getItem("operator_token"); 
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }

    if (config.data instanceof FormData) {
        delete config.headers["Content-Type"];
    }

    return config;
});

api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (
            error.response?.status === 401 &&
            !error.config?.url?.includes("/login") &&
            !isMaintenanceActive()
        ) {
            localStorage.removeItem("operator_token");
            localStorage.removeItem("operator");
            if (window.location.pathname !== "/") {
                window.location.assign("/");
            }
        }

        if (
            error.response?.status === 503 &&
            !error.config?.url?.includes("/public/maintenance-status")
        ) {
            markMaintenanceActive();
        }

        return Promise.reject(error);
    }
);

export default api;
