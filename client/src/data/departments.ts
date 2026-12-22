export interface Department {
    id: number;
    name: string;
    created_at?: string;
}

export interface CreateDepartmentPayload {
    name: string;
}