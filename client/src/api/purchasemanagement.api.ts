import { api } from './http';
import type { MasterlistItem } from '../data/masterlist';
import type {
    DepartmentOption,
    PurchaseOrder,
    PurchaseRequest,
    Supplier,
} from '../data/purchasemanagement';

function unwrapList<T>(raw: T[] | { items?: T[]; data?: T[] }): T[] {
    return Array.isArray(raw) ? raw : (raw.data ?? raw.items ?? []);
}

function unwrapItem<T>(raw: T | { item?: T; data?: T }): T {
    if (raw && typeof raw === 'object') {
        if ('data' in raw && raw.data) return raw.data;
        if ('item' in raw && raw.item) return raw.item;
    }
    return raw as T;
}

export interface CreateSupplierPayload {
    name: string;
    contact_person?: string;
    email?: string;
    phone?: string;
    address?: string;
}

export interface CreatePurchaseRequestPayload {
    masterlist_id: number;
    department_id: number | null;
    quantity: number;
    reason?: string;
}

export interface CreatePurchaseOrderPayload {
    supplier_id: number;
    masterlist_id: number;
    department_id: number | null;
    quantity: number;
    request_id?: number | null;
}

export interface ConvertRequestToPoPayload {
    supplier_id: number;
    department_id: number | null;
    quantity: number;
}

export const purchaseManagementApi = {
    async listOrders(): Promise<PurchaseOrder[]> {
        const { data } = await api.get<
            PurchaseOrder[] | { items?: PurchaseOrder[]; data?: PurchaseOrder[] }
        >('/purchase-management/orders');
        return unwrapList(data);
    },

    async createOrder(payload: CreatePurchaseOrderPayload): Promise<PurchaseOrder> {
        const { data } = await api.post<
            PurchaseOrder | { item?: PurchaseOrder; data?: PurchaseOrder }
        >('/purchase-management/orders', payload);
        return unwrapItem(data);
    },

    async updateOrderStatus(
        id: number,
        status: PurchaseOrder['status']
    ): Promise<PurchaseOrder> {
        const { data } = await api.patch<
            PurchaseOrder | { item?: PurchaseOrder; data?: PurchaseOrder }
        >(`/purchase-management/orders/${id}/status`, { status });
        return unwrapItem(data);
    },

    async listRequests(): Promise<PurchaseRequest[]> {
        const { data } = await api.get<
            PurchaseRequest[] | { items?: PurchaseRequest[]; data?: PurchaseRequest[] }
        >('/purchase-management/requests');
        return unwrapList(data);
    },

    async createRequest(payload: CreatePurchaseRequestPayload): Promise<PurchaseRequest> {
        const { data } = await api.post<
            PurchaseRequest | { item?: PurchaseRequest; data?: PurchaseRequest }
        >('/purchase-management/requests', payload);
        return unwrapItem(data);
    },

    async updateRequestStatus(
        id: number,
        status: PurchaseRequest['status']
    ): Promise<PurchaseRequest> {
        const { data } = await api.patch<
            PurchaseRequest | { item?: PurchaseRequest; data?: PurchaseRequest }
        >(`/purchase-management/requests/${id}/status`, { status });
        return unwrapItem(data);
    },

    async convertRequestToPo(
        id: number,
        payload: ConvertRequestToPoPayload
    ): Promise<{ request: PurchaseRequest; order: PurchaseOrder }> {
        const { data } = await api.post<{
            request: PurchaseRequest;
            order: PurchaseOrder;
        }>(`/purchase-management/requests/${id}/convert-to-po`, payload);
        return data;
    },

    async listSuppliers(): Promise<Supplier[]> {
        const { data } = await api.get<
            Supplier[] | { items?: Supplier[]; data?: Supplier[] }
        >('/purchase-management/suppliers');
        return unwrapList(data);
    },

    async createSupplier(payload: CreateSupplierPayload): Promise<Supplier> {
        const { data } = await api.post<
            Supplier | { item?: Supplier; data?: Supplier }
        >('/purchase-management/suppliers', payload);
        return unwrapItem(data);
    },

    async listDepartments(): Promise<DepartmentOption[]> {
        const { data } = await api
            .get<
                DepartmentOption[] | { items?: DepartmentOption[]; data?: DepartmentOption[] }
            >('/departments')
            .catch(() => ({ data: [] as DepartmentOption[] }));
        return unwrapList(data);
    },

    async listMasterlistItems(): Promise<MasterlistItem[]> {
        const { data } = await api.get<
            MasterlistItem[] | { items?: MasterlistItem[]; data?: MasterlistItem[] }
        >('/masterlist');
        return unwrapList(data);
    },
};