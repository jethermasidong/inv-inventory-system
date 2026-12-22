export type ReceiptStatus = "UNPAID" | "PARTIAL" | "PAID" | "VOID";
export type PaymentMethod = "CASH" | "BANK_TRANSFER" | "CHECK" | "GCASH";

export interface AccountingReceipt {
    id: number;
    receipt_number: string;
    purchase_order_id: number | null;
    po_number: string | null;
    supplier_id: number;
    supplier_name: string;
    department_id: number | null;
    department_name: string | null;
    receipt_date: string;
    subtotal: number;
    vat_amount: number;
    total_amount: number;
    paid_amount: number;
    balance_due: number;
    status: ReceiptStatus;
    notes: string | null;
}

export interface CreateReceiptInput {
    receipt_number: string;
    purchase_order_id?: number | null;
    supplier_id: number;
    department_id?: number | null;
    receipt_date?: string;
    subtotal: number;
    vat_amount: number;
    notes?: string;
}

export interface AccountingDisbursement {
    id: number;
    voucher_number: string;
    receipt_id: number;
    receipt_number: string;
    supplier_name: string;
    payment_method: PaymentMethod;
    amount: number;
    paid_date: string;
    reference_no: string | null;
}

export interface CreateDisbursementInput {
    receipt_id: number;
    payment_method: PaymentMethod;
    amount: number;
    paid_date?: string;
    reference_no?: string;
}

export interface AccountingSummary {
    total_billed: number;
    total_paid: number;
    accounts_payable: number;
    open_receipts_count: number;
}