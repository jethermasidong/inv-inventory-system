import { api } from './http';
import type {
    AccountingDisbursement,
    AccountingReceipt,
    AccountingSummary,
    ReceiptStatus,
} from '../data/accounting';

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

export interface CreateReceiptPayload {
    receipt_number: string;
    supplier_id: number;
    purchase_order_id: number | null;
    department_id: number | null;
    receipt_date: string;
    vat_amount: number;
    notes?: string;
    items: Array<{
        description: string;
        quantity: number;
        unit_price: number;
        masterlist_id?: number | null;
    }>;
}

export interface CreateDisbursementPayload {
    receipt_id: number;
    payment_method: AccountingDisbursement['payment_method'];
    amount: number;
    paid_date: string;
    reference_no?: string;
}

export const accountingApi = {
    async getSummary(): Promise<AccountingSummary> {
        const { data } = await api.get<AccountingSummary>('/accounting/summary');
        return data;
    },

    async listReceipts(): Promise<AccountingReceipt[]> {
        const { data } = await api.get<
            AccountingReceipt[] | { items?: AccountingReceipt[]; data?: AccountingReceipt[] }
        >('/accounting/receipts');
        return unwrapList(data);
    },

    async createReceipt(payload: CreateReceiptPayload): Promise<AccountingReceipt> {
        const { data } = await api.post<
            AccountingReceipt | { item?: AccountingReceipt; data?: AccountingReceipt }
        >('/accounting/receipts', payload);
        return unwrapItem(data);
    },

    async listDisbursements(): Promise<AccountingDisbursement[]> {
        const { data } = await api.get<
            | AccountingDisbursement[]
            | { items?: AccountingDisbursement[]; data?: AccountingDisbursement[] }
        >('/accounting/disbursements');
        return unwrapList(data);
    },

    async createDisbursement(payload: CreateDisbursementPayload): Promise<{
        disbursement: AccountingDisbursement;
        receipt_status: ReceiptStatus;
    }> {
        const { data } = await api.post<{
            disbursement: AccountingDisbursement;
            receipt_status: ReceiptStatus;
        }>('/accounting/disbursements', payload);
        return data;
    },
};