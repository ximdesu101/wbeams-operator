import api from "@/lib/axios";

export const updateOperatorProfile = async (data) => {
    const isFormData = data instanceof FormData;

    const response = await api.patch("/operator/profile", data, {
        timeout: isFormData ? 60000 : undefined,
    });

    return response.data;
};
