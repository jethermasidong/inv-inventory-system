import { pool } from "../../config/db.js";
import type {
    ConvertRequestToPoInput,
    CreatePurchaseOrderInput,
    CreatePurchaseRequestInput,
    CreateSupplierInput,
    PurchaseOrder,
    PurchaseOrderStatus,
    PurchaseRequest,
    PurchaseRequestStatus,
    Supplier,
} from "./purchase_management.types.js";

export class PurchaseDomainError extends Error {
    statusCode: number;
    constructor(message: string, statusCode = 400) {
        super(message);
        this.name = "PurchaseDomainError";
        this.statusCode = statusCode;
    }
}

export async function listSuppliers(): Promise<Supplier[]> {
    const { rows } = await pool.query<Supplier>(
        `SELECT id, name, contact_person, email, phone, address
     FROM suppliers
     ORDER BY name ASC`
    );
    return rows;
}

export async function createSupplier(input: CreateSupplierInput): Promise<Supplier> {
    const { rows } = await pool.query<Supplier>(
        `INSERT INTO suppliers (name, contact_person, email, phone, address)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, name, contact_person, email, phone, address`,
        [
            input.name.trim(),
            input.contact_person?.trim() || null,
            input.email?.trim() || null,
            input.phone?.trim() || null,
            input.address?.trim() || null,
        ]
    );
    return rows[0];
}

export async function listPurchaseRequests(): Promise<PurchaseRequest[]> {
    const { rows } = await pool.query<PurchaseRequest>(
        `SELECT
       pr.id,
       pr.masterlist_id,
       m.item_name,
       pr.department_id,
       d.name AS department_name,
       pr.quantity,
       pr.reason,
       pr.status
     FROM purchase_requests pr
     JOIN masterlist m ON m.id = pr.masterlist_id
     LEFT JOIN departments d ON d.id = pr.department_id
     ORDER BY pr.id DESC`
    );
    return rows;
}

export async function createPurchaseRequest(
    input: CreatePurchaseRequestInput
): Promise<PurchaseRequest> {
    const { rows } = await pool.query<PurchaseRequest>(
        `WITH inserted AS (
       INSERT INTO purchase_requests (masterlist_id, department_id, quantity, reason)
       VALUES ($1, $2, $3, $4)
       RETURNING *
     )
     SELECT
       i.id,
       i.masterlist_id,
       m.item_name,
       i.department_id,
       d.name AS department_name,
       i.quantity,
       i.reason,
       i.status
     FROM inserted i
     JOIN masterlist m ON m.id = i.masterlist_id
     LEFT JOIN departments d ON d.id = i.department_id`,
        [
            input.masterlist_id,
            input.department_id ?? null,
            input.quantity,
            input.reason?.trim() || null,
        ]
    );
    return rows[0];
}

export async function updatePurchaseRequestStatus(
    id: number,
    status: PurchaseRequestStatus
): Promise<PurchaseRequest> {
    const { rows } = await pool.query<PurchaseRequest>(
        `WITH updated AS (
       UPDATE purchase_requests
       SET status = $2
       WHERE id = $1
       RETURNING *
     )
     SELECT
       u.id,
       u.masterlist_id,
       m.item_name,
       u.department_id,
       d.name AS department_name,
       u.quantity,
       u.reason,
       u.status
     FROM updated u
     JOIN masterlist m ON m.id = u.masterlist_id
     LEFT JOIN departments d ON d.id = u.department_id`,
        [id, status]
    );
    if (!rows[0]) {
        throw new PurchaseDomainError(`Purchase request #${id} not found`, 404);
    }
    return rows[0];
}

export async function listPurchaseOrders(): Promise<PurchaseOrder[]> {
    const { rows } = await pool.query<PurchaseOrder>(
        `SELECT
       po.id,
       po.po_number,
       po.supplier_id,
       s.name AS supplier_name,
       po.request_id,
       po.masterlist_id,
       m.item_name,
       po.department_id,
       d.name AS department_name,
       po.quantity,
       po.status
     FROM purchase_orders po
     JOIN suppliers s ON s.id = po.supplier_id
     JOIN masterlist m ON m.id = po.masterlist_id
     LEFT JOIN departments d ON d.id = po.department_id
     ORDER BY po.id DESC`
    );
    return rows;
}

export async function createPurchaseOrder(
    input: CreatePurchaseOrderInput
): Promise<PurchaseOrder> {
    const client = await pool.connect();
    try {
        await client.query("BEGIN");

        const { rows } = await client.query<PurchaseOrder>(
            `WITH inserted AS (
         INSERT INTO purchase_orders (
           po_number,
           supplier_id,
           request_id,
           masterlist_id,
           department_id,
           quantity,
           status
         )
         VALUES (
           'PO-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || LPAD(NEXTVAL('purchase_orders_id_seq')::text, 4, '0'),
           $1, $2, $3, $4, $5, 'ORDERED'
         )
         RETURNING *
       )
       SELECT
         i.id,
         i.po_number,
         i.supplier_id,
         s.name AS supplier_name,
         i.request_id,
         i.masterlist_id,
         m.item_name,
         i.department_id,
         d.name AS department_name,
         i.quantity,
         i.status
       FROM inserted i
       JOIN suppliers s ON s.id = i.supplier_id
       JOIN masterlist m ON m.id = i.masterlist_id
       LEFT JOIN departments d ON d.id = i.department_id`,
            [
                input.supplier_id,
                input.request_id ?? null,
                input.masterlist_id,
                input.department_id ?? null,
                input.quantity,
            ]
        );

        if (input.request_id) {
            await client.query(
                `UPDATE purchase_requests SET status = 'CONVERTED' WHERE id = $1`,
                [input.request_id]
            );
        }

        await client.query("COMMIT");
        return rows[0];
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
}

export async function convertPurchaseRequestToOrder(
    input: ConvertRequestToPoInput
): Promise<{ request: PurchaseRequest; order: PurchaseOrder }> {
    const client = await pool.connect();
    try {
        await client.query("BEGIN");

        const reqRes = await client.query<{
            id: number;
            masterlist_id: number;
            department_id: number | null;
            quantity: number;
            status: PurchaseRequestStatus;
        }>(
            `SELECT id, masterlist_id, department_id, quantity, status
       FROM purchase_requests
       WHERE id = $1
       FOR UPDATE`,
            [input.request_id]
        );

        const reqRow = reqRes.rows[0];
        if (!reqRow) {
            throw new PurchaseDomainError(`Purchase request #${input.request_id} not found`, 404);
        }
        if (reqRow.status === "CONVERTED") {
            throw new PurchaseDomainError("Purchase request has already been converted to a PO", 409);
        }
        if (reqRow.status === "REJECTED") {
            throw new PurchaseDomainError("Rejected purchase requests cannot be converted", 400);
        }

        const departmentId =
            input.department_id !== undefined ? input.department_id : reqRow.department_id;
        const orderQty = input.quantity ?? Number(reqRow.quantity);
        if (!Number.isFinite(orderQty) || orderQty <= 0) {
            throw new PurchaseDomainError("Order quantity must be greater than 0", 400);
        }

        const poRes = await client.query<PurchaseOrder>(
            `WITH inserted AS (
         INSERT INTO purchase_orders (
           po_number,
           supplier_id,
           request_id,
           masterlist_id,
           department_id,
           quantity,
           status
         )
         VALUES (
           'PO-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || LPAD(NEXTVAL('purchase_orders_id_seq')::text, 4, '0'),
           $1, $2, $3, $4, $5, 'ORDERED'
         )
         RETURNING *
       )
       SELECT
         i.id,
         i.po_number,
         i.supplier_id,
         s.name AS supplier_name,
         i.request_id,
         i.masterlist_id,
         m.item_name,
         i.department_id,
         d.name AS department_name,
         i.quantity,
         i.status
       FROM inserted i
       JOIN suppliers s ON s.id = i.supplier_id
       JOIN masterlist m ON m.id = i.masterlist_id
       LEFT JOIN departments d ON d.id = i.department_id`,
            [input.supplier_id, reqRow.id, reqRow.masterlist_id, departmentId, orderQty]
        );

        const reqUpdateRes = await client.query<PurchaseRequest>(
            `WITH updated AS (
         UPDATE purchase_requests
         SET status = 'CONVERTED', department_id = COALESCE($2, department_id)
         WHERE id = $1
         RETURNING *
       )
       SELECT
         u.id,
         u.masterlist_id,
         m.item_name,
         u.department_id,
         d.name AS department_name,
         u.quantity,
         u.reason,
         u.status
       FROM updated u
       JOIN masterlist m ON m.id = u.masterlist_id
       LEFT JOIN departments d ON d.id = u.department_id`,
            [reqRow.id, departmentId]
        );

        await client.query("COMMIT");
        return {
            request: reqUpdateRes.rows[0],
            order: poRes.rows[0],
        };
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
}

export async function updatePurchaseOrderStatus(
    id: number,
    status: PurchaseOrderStatus
): Promise<PurchaseOrder> {
    const client = await pool.connect();
    try {
        await client.query("BEGIN");

        const existingRes = await client.query<{
            id: number;
            masterlist_id: number;
            quantity: number;
            status: PurchaseOrderStatus;
        }>(
            `SELECT id, masterlist_id, quantity, status
       FROM purchase_orders
       WHERE id = $1
       FOR UPDATE`,
            [id]
        );

        const existing = existingRes.rows[0];
        if (!existing) {
            throw new PurchaseDomainError(`Purchase order #${id} not found`, 404);
        }

        if (status === "RECEIVED" && existing.status !== "RECEIVED") {
            await client.query(
                `UPDATE masterlist
         SET quantity = quantity + $1
         WHERE id = $2`,
                [existing.quantity, existing.masterlist_id]
            );
        }

        const { rows } = await client.query<PurchaseOrder>(
            `WITH updated AS (
         UPDATE purchase_orders
         SET
           status = $2,
           received_at = CASE WHEN $2 = 'RECEIVED' THEN COALESCE(received_at, NOW()) ELSE received_at END
         WHERE id = $1
         RETURNING *
       )
       SELECT
         u.id,
         u.po_number,
         u.supplier_id,
         s.name AS supplier_name,
         u.request_id,
         u.masterlist_id,
         m.item_name,
         u.department_id,
         d.name AS department_name,
         u.quantity,
         u.status
       FROM updated u
       JOIN suppliers s ON s.id = u.supplier_id
       JOIN masterlist m ON m.id = u.masterlist_id
       LEFT JOIN departments d ON d.id = u.department_id`,
            [id, status]
        );

        await client.query("COMMIT");
        return rows[0];
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
}