export interface RequestLogsItems {
    id: number;
    masterlist_id: number;
    item_name: string;
    department_id: number;
    department_name: string;
    movement_type: string;
    quantity: number;
}

export interface CreateRequestLogsItems {
    masterlist_id: number;
    department_id: number;
    movement_type: string;
    quantity: number;
}