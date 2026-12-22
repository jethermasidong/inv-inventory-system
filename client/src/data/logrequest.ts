import type { MovementType, RequestLogStatus } from "../api/logrequest.api";

export interface RequestLog {
    id: number;
    masterlist_id: number;
    item_name: string;
    department_id: number;
    department_name: string;
    movement_type: MovementType | string;
    quantity: number;
    status?: RequestLogStatus;
    remarks?: string;
    created_at?: string;
}

export interface CreateRequestLogPayload {
    masterlist_id: number;
    department_id: number;
    movement_type: MovementType | string;
    quantity: number;
    remarks?: string;
}