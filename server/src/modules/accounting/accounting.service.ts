import { pool } from "../../config/db.js";
import type {
    AccountingDisbursement,
    AccountingReceipt,
    AccountingSummary,
    CreateDisbursementInput,
    CreateReceiptInput,
    ReceiptStatus,
} from "./accounting.types.js";

export class AccountingError extends Error {
    statusCode: number;
    constructor(message: string, statusCode = 400) {
        super(message);
        this.name = "AccountingError";
        this.statusCode = statusCode;
    }
}

export async function getAccountingSummary(): Promise<AccountingSummary> {
    const { rows } = await pool.query<{
        total_billed: string;
        total_paid: string;
        open_receipts_count: string;
    }>(
        `SELECT
       COALESCE(SUM(CASE WHEN r.status <> 'VOID' THEN r.total_amount ELSE 0 END), 0)::text AS total_billed,
       COALESCE(SUM(d.amount), 0)::text AS total_paid,
       COUNT(*) FILTER (WHERE r.status IN ('UNPAID', 'PARTIAL'))::text AS open_receipts_count
     FROM accounting_receipts r
     LEFT JOIN accounting_disbursements d ON d.receipt_id = r.id`
    );

    const row = rows[0];
    const totalBilled = Number(row?.total_billed ?? 0);
    const totalPaid = Number(row?.total_paid ?? 0);

    return {
        total_billed: totalBilled,
        total_paid: totalPaid,
        accounts_payable: Math.max(0, totalBilled - totalPaid),
        open_receipts_count: Number(row?.open_receipts_count ?? 0),
    };
}

export async function listReceipts(): Promise<AccountingReceipt[]> {
    const { rows } = await pool.query<AccountingReceipt>(
        `SELECT
       r.id,
       r.receipt_number,
       r.purchase_order_id,
       po.po_number,
       r.supplier_id,
       s.name AS supplier_name,
       r.department_id,
       d.name AS department_name,
       TO_CHAR(r.receipt_date, 'YYYY-MM-DD') AS receipt_date,
       r.subtotal,
       r.vat_amount,
       r.total_amount,
       COALESCE(paid.total_paid, 0) AS paid_amount,
       GREATEST(0, r.total_amount - COALESCE(paid.total_paid, 0)) AS balance_due,
       r.status,
       r.notes,
       COALESCE(items_agg.items, '[]'::json) AS items
     FROM accounting_receipts r
     JOIN suppliers s ON s.id = r.supplier_id
     LEFT JOIN purchase_orders po ON po.id = r.purchase_order_id
     LEFT JOIN departments d ON d.id = r.department_id
     LEFT JOIN (
       SELECT receipt_id, SUM(amount) AS total_paid
       FROM accounting_disbursements
       GROUP BY receipt_id
     ) paid ON paid.receipt_id = r.id
     LEFT JOIN (
       SELECT
         receipt_id,
         json_agg(
           json_build_object(
             'id', id,
             'description', description,
             'quantity', quantity,
             'unit_price', unit_price,
             'line_total', line_total,
             'masterlist_id', masterlist_id
           ) ORDER BY id ASC
         ) AS items
       FROM accounting_receipt_items
       GROUP BY receipt_id
     ) items_agg ON items_agg.receipt_id = r.id
     ORDER BY r.id DESC`
    );
    return rows;
}

export async function createReceipt(input: CreateReceiptInput): Promise<AccountingReceipt> {
    if (!input.items || input.items.length === 0) {
        throw new AccountingError("At least one line item is required", 400);
    }

    const normalizedItems = input.items.map((item) => {
        const qty = Number(item.quantity);
        const price = Number(item.unit_price);
        return {
            description: item.description.trim(),
            quantity: qty,
            unit_price: price,
            line_total: Number((qty * price).toFixed(2)),
            masterlist_id: item.masterlist_id ?? null,
        };
    });

    const subtotal = Number(
        normalizedItems.reduce((sum, item) => sum + item.line_total, 0).toFixed(2)
    );
    const vatAmount = Number(input.vat_amount);
    const totalAmount = Number((subtotal + vatAmount).toFixed(2));

    const client = await pool.connect();
    try {
        await client.query("BEGIN");

        const recRes = await client.query<{ id: number }>(
            `INSERT INTO accounting_receipts (
         receipt_number,
         purchase_order_id,
         supplier_id,
         department_id,
         receipt_date,
         subtotal,
         vat_amount,
         total_amount,
         status,
         notes
       )
       VALUES ($1, $2, $3, $4, COALESCE($5::date, CURRENT_DATE), $6, $7, $8, 'UNPAID', $9)
       RETURNING id`,
            [
                input.receipt_number.trim(),
                input.purchase_order_id ?? null,
                input.supplier_id,
                input.department_id ?? null,
                input.receipt_date ?? null,
                subtotal,
                vatAmount,
                totalAmount,
                input.notes?.trim() || null,
            ]
        );

        const receiptId = recRes.rows[0].id;

        for (const item of normalizedItems) {
            await client.query(
                `INSERT INTO accounting_receipt_items (
           receipt_id,
           description,
           quantity,
           unit_price,
           line_total,
           masterlist_id
         )
         VALUES ($1, $2, $3, $4, $5, $6)`,
                [
                    receiptId,
                    item.description,
                    item.quantity,
                    item.unit_price,
                    item.line_total,
                    item.masterlist_id,
                ]
            );
        }

        await client.query("COMMIT");

        const all = await listReceipts();
        return all.find((r) => r.id === receiptId)!;
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
}

export async function listDisbursements(): Promise<AccountingDisbursement[]> {
    const { rows } = await pool.query<AccountingDisbursement>(
        `SELECT
       d.id,
       d.voucher_number,
       d.receipt_id,
       r.receipt_number,
       s.name AS supplier_name,
       d.payment_method,
       d.amount,
       TO_CHAR(d.paid_date, 'YYYY-MM-DD') AS paid_date,
       d.reference_no
     FROM accounting_disbursements d
     JOIN accounting_receipts r ON r.id = d.receipt_id
     JOIN suppliers s ON s.id = r.supplier_id
     ORDER BY d.id DESC`
    );
    return rows;
}

export async function createDisbursement(
    input: CreateDisbursementInput
): Promise<{ disbursement: AccountingDisbursement; receipt_status: ReceiptStatus }> {
    const client = await pool.connect();
    try {
        await client.query("BEGIN");

        const recRes = await client.query<{
            id: number;
            total_amount: string;
            status: ReceiptStatus;
        }>(
            `SELECT id, total_amount, status
       FROM accounting_receipts
       WHERE id = $1
       FOR UPDATE`,
            [input.receipt_id]
        );

        const rec = recRes.rows[0];
        if (!rec) {
            throw new AccountingError(`Receipt #${input.receipt_id} not found`, 404);
        }
        if (rec.status === "VOID") {
            throw new AccountingError("Cannot disburse payment against a voided receipt", 400);
        }

        const paidRes = await client.query<{ paid: string }>(
            `SELECT COALESCE(SUM(amount), 0)::text AS paid
       FROM accounting_disbursements
       WHERE receipt_id = $1`,
            [input.receipt_id]
        );

        const alreadyPaid = Number(paidRes.rows[0]?.paid ?? 0);
        const totalAmount = Number(rec.total_amount);
        const remaining = Number((totalAmount - alreadyPaid).toFixed(2));
        const paymentAmount = Number(input.amount);

        if (paymentAmount <= 0 || paymentAmount > remaining) {
            throw new AccountingError(
                `Amount must be between 0.01 and ${remaining.toFixed(2)}`,
                400
            );
        }

        const voucherRes = await client.query<AccountingDisbursement>(
            `WITH inserted AS (
         INSERT INTO accounting_disbursements (
           voucher_number,
           receipt_id,
           payment_method,
           amount,
           paid_date,
           reference_no
         )
         VALUES (
           'DV-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || LPAD(NEXTVAL('accounting_disbursements_id_seq')::text, 4, '0'),
           $1,
           $2,
           $3,
           COALESCE($4::date, CURRENT_DATE),
           $5
         )
         RETURNING *
       )
       SELECT
         i.id,
         i.voucher_number,
         i.receipt_id,
         r.receipt_number,
         s.name AS supplier_name,
         i.payment_method,
         i.amount,
         TO_CHAR(i.paid_date, 'YYYY-MM-DD') AS paid_date,
         i.reference_no
       FROM inserted i
       JOIN accounting_receipts r ON r.id = i.receipt_id
       JOIN suppliers s ON s.id = r.supplier_id`,
            [
                input.receipt_id,
                input.payment_method,
                paymentAmount,
                input.paid_date ?? null,
                input.reference_no?.trim() || null,
            ]
        );

        const newPaidTotal = alreadyPaid + paymentAmount;
        const nextStatus: ReceiptStatus =
            newPaidTotal >= totalAmount - 0.005 ? "PAID" : "PARTIAL";

        await client.query(
            `UPDATE accounting_receipts SET status = $2 WHERE id = $1`,
            [input.receipt_id, nextStatus]
        );

        await client.query("COMMIT");
        return {
            disbursement: voucherRes.rows[0],
            receipt_status: nextStatus,
        };
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
}