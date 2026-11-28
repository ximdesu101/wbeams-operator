import { useEffect, useState, useRef } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { OperatorMe } from "@/services/authOperatorService";

function getCachedOperator() {
    try {
        return JSON.parse(localStorage.getItem("operator") || "{}");
    } catch {
        return {};
    }
}

const AuthProtector = () => {
    const [invalid, setInvalid] = useState(false);
    const hasToken = !!localStorage.getItem("operator_token");
    const validatingRef = useRef(false);

    const validateAuth = async () => {
        if (validatingRef.current) return true;
        validatingRef.current = true;

        const token = localStorage.getItem("operator_token");
        if (!token) {
            validatingRef.current = false;
            return false;
        }

        try {
            const data = await OperatorMe();
            const nextOperator = {
                ...getCachedOperator(),
                ...(data.operator || {}),
            };

            localStorage.setItem("operator", JSON.stringify(nextOperator));
            window.dispatchEvent(
                new CustomEvent("operator-profile-updated", { detail: nextOperator }),
            );

            return true;
        } catch (error) {
            if (error.response?.status === 401) {
                localStorage.removeItem("operator_token");
                localStorage.removeItem("operator");
                return false;
            }
            return true;
        } finally {
            validatingRef.current = false;
        }
    };

    useEffect(() => {
        validateAuth().then((valid) => {
            if (!valid) {
                setInvalid(true);
            }
        });

        const handlePageShow = (event) => {
            if (event.persisted) {
                validateAuth().then((valid) => {
                    if (!valid) {
                        setInvalid(true);
                    }
                });
            }
        };

        window.addEventListener("pageshow", handlePageShow);
        return () => window.removeEventListener("pageshow", handlePageShow);
    }, []);

    if (!hasToken || invalid) {
        return <Navigate to="/" replace />;
    }

    return <Outlet />;
};

export default AuthProtector;
