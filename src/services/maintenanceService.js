import api from "@/lib/axios";

export const getPublicMaintenanceStatus = async () => {
    const response = await api.get("/public/maintenance-status");
    return response.data?.data ?? {};
};
