import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import MaintenanceScreen from "@/components/common/MaintenanceScreen";
import {
    MAINTENANCE_EVENT,
    MAINTENANCE_QUERY_KEY,
    setMaintenanceActive,
} from "@/lib/maintenance";
import { getPublicMaintenanceStatus } from "@/services/maintenanceService";

const MaintenanceGate = ({ children }) => {
    const queryClient = useQueryClient();

    const { data } = useQuery({
        queryKey: MAINTENANCE_QUERY_KEY,
        queryFn: getPublicMaintenanceStatus,
        refetchInterval: 15000,
        retry: false,
        staleTime: 0,
    });

    const isMaintenance = Boolean(data?.maintenance_mode);

    useEffect(() => {
        const handleMaintenance = () => {
            queryClient.setQueryData(MAINTENANCE_QUERY_KEY, {
                maintenance_mode: true,
            });
        };

        window.addEventListener(MAINTENANCE_EVENT, handleMaintenance);
        return () =>
            window.removeEventListener(MAINTENANCE_EVENT, handleMaintenance);
    }, [queryClient]);

    useEffect(() => {
        setMaintenanceActive(isMaintenance);

        if (!isMaintenance) {
            return;
        }

        localStorage.removeItem("operator_token");
        localStorage.removeItem("operator");
        queryClient.cancelQueries();
    }, [isMaintenance, queryClient]);

    if (isMaintenance) {
        return <MaintenanceScreen />;
    }

    return children;
};

export default MaintenanceGate;
