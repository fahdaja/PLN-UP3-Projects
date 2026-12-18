export interface AuthUser {
    id: string;
    name: string;
    username: string;
    role: string;
    unit: string | null;
    nip: string | null;
    vendorId: string | null;
    vendorName: string | null;
    supervisorId: string | null;
    supervisorName: string | null;
    status: string;
}

export interface SharedPageProps {
    auth: {
        user: AuthUser | null;
        permissions: Record<string, boolean>;
        actions: Record<string, boolean>;
        isLocal: boolean;
        devSwitchUsers: AuthUser[];
    };
    badges: {
        criticalStocks: number;
        pendingApprovals: number;
        pendingAp2t: number;
        pendingReservation: number;
        pendingSupervision: number;
        pendingMutations: number;
        pendingSweeping: number;
    };
    flash: {
        success?: string | null;
        error?: string | null;
    };
    requestId: string;
    appMeta: {
        name: string;
        unit: string;
        version: string;
    };
    [key: string]: unknown;
}
