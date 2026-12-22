export interface Supplier {
    id: number;
    name: string;
    contact_person?: string | null;
    email?: string | null;
    phone?: string | null;
    address?: string | null;
}

export interface PurchaseRequest {
    id: number;
    masterlist_id: number;
    item_name: string;
    department_id?: number | null;
    department_name?: string | null;
    quantity: number;
    reason?: string | null;
    status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CONVERTED';
}

export interface PurchaseOrder {
    id: number;
    po_number: string;
    supplier_id: number;
    supplier_name: string;
    request_id?: number | null;
    masterlist_id: number;
    item_name: string;
    department_id?: number | null;
    department_name?: string | null;
    quantity: number;
    status: 'DRAFT' | 'ORDERED' | 'RECEIVED' | 'CANCELLED';
}

export interface DepartmentOption {
    id: number;
    name: string;
}