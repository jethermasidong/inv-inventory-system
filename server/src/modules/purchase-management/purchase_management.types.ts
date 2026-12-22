export type PurchaseRequestStatus = "PENDING" | "APPROVED" | "REJECTED" | "CONVERTED";
export type PurchaseOrderStatus = "DRAFT" | "ORDERED" | "RECEIVED" | "CANCELLED";

export interface Supplier {
  id: number;
  name: string;
  contact_person: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
}

export interface CreateSupplierInput {
  name: string;
  contact_person?: string;
  email?: string;
  phone?: string;
  address?: string;
}

export interface PurchaseRequest {
  id: number;
  masterlist_id: number;
  item_name: string;
  department_id: number | null;
  department_name: string | null;
  quantity: number;
  reason: string | null;
  status: PurchaseRequestStatus;
}

export interface CreatePurchaseRequestInput {
  masterlist_id: number;
  department_id?: number | null;
  quantity: number;
  reason?: string;
}

export interface PurchaseOrder {
  id: number;
  po_number: string;
  supplier_id: number;
  supplier_name: string;
  request_id: number | null;
  masterlist_id: number;
  item_name: string;
  department_id: number | null;
  department_name: string | null;
  quantity: number;
  status: PurchaseOrderStatus;
}

export interface CreatePurchaseOrderInput {
  supplier_id: number;
  request_id?: number | null;
  masterlist_id: number;
  department_id?: number | null;
  quantity: number;
}

export interface ConvertRequestToPoInput {
  request_id: number;
  supplier_id: number;
  department_id?: number | null;
  quantity?: number;
}