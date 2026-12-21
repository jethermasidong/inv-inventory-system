import { pool } from "../../config/db.js";
import type { CreateRequestLogsItems, RequestLogsItems } from "./request_logs.types.js";

export class InsufficientStockError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "InsufficientStockError";
    }
}

export class NotFoundError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "NotFoundError";
    }
}

export async function getAllRequestLogsItems(): Promise<RequestLogsItems[]> {
    const result = await pool.query<RequestLogsItems>(
        `SELECT
            r.id,
            r.masterlist_id,
            m.item_name AS item_name,
            r.department_id,
            d.name AS department_name,
            r.movement_type,
            r.quantity
        FROM request_logs r
        JOIN masterlist m ON m.id = r.masterlist_id
        LEFT JOIN departments d ON d.id = r.department_id
        ORDER BY r.id DESC`
    );

    return result.rows;
}

export async function createRequestLogsItems(
    input: CreateRequestLogsItems
): Promise<RequestLogsItems> {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const movement = input.movement_type.toUpperCase();
        const qty = Number(input.quantity);

        if (!Number.isFinite(qty) || qty <= 0) {
            throw new Error("Quantity must be greater than 0");
        }

        if (movement !== "IN" && movement !== "OUT") {
            throw new Error("Movement type must be IN or OUT");
        }

        // 1. Update masterlist stock atomically (and prevent negative stock on OUT)
        const stockResult =
            movement === "OUT"
                ? await client.query<{ id: number; quantity: number }>(
                      `UPDATE masterlist
                       SET quantity = quantity - $1
                       WHERE id = $2 AND quantity >= $1
                       RETURNING id, quantity`,
                      [qty, input.masterlist_id]
                  )
                : await client.query<{ id: number; quantity: number }>(
                      `UPDATE masterlist
                       SET quantity = quantity + $1
                       WHERE id = $2
                       RETURNING id, quantity`,
                      [qty, input.masterlist_id]
                  );

        if (stockResult.rowCount === 0) {
            const exists = await client.query<{ id: number }>(
                `SELECT id FROM masterlist WHERE id = $1`,
                [input.masterlist_id]
            );
            if (exists.rowCount === 0) {
                throw new NotFoundError(`Masterlist item #${input.masterlist_id} not found`);
            }
            throw new InsufficientStockError("Insufficient stock for OUT request");
        }

        // 2. Insert the request log and return joined item + department names
        const result = await client.query<RequestLogsItems>(
            `WITH inserted AS (
                INSERT INTO request_logs (
                    masterlist_id,
                    department_id,
                    movement_type,
                    quantity
                )
                VALUES ($1, $2, $3, $4)
                RETURNING *
            )
            SELECT
                i.id,
                i.masterlist_id,
                m.item_name AS item_name,
                i.department_id,
                d.name AS department_name,
                i.movement_type,
                i.quantity
            FROM inserted i
            JOIN masterlist m ON m.id = i.masterlist_id
            LEFT JOIN departments d ON d.id = i.department_id`,
            [input.masterlist_id, input.department_id, movement, qty]
        );

        const created = result.rows[0];
        if (!created) {
            throw new Error("Failed to load inserted request log");
        }

        await client.query("COMMIT");
        return created;
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
}