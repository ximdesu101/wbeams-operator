export const MAINTENANCE_EVENT = "wbeams:maintenance";
export const MAINTENANCE_QUERY_KEY = ["maintenance-status"];

let maintenanceActive = false;

export const markMaintenanceActive = () => {
    if (maintenanceActive) {
        return;
    }

    maintenanceActive = true;
    window.dispatchEvent(new Event(MAINTENANCE_EVENT));
};

export const setMaintenanceActive = (active) => {
    maintenanceActive = Boolean(active);
};

export const isMaintenanceActive = () => maintenanceActive;
