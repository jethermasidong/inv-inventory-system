import { pool } from "../../config/db.js";
import type { CreateRequestLogsItems, RequestLogsItems } from "./request_logs.types.js";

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
        JOIN departments d ON d.id = r.department_id
        ORDER BY r.id ASC`
    );

    return result.rows;
}

export async function createRequestLogsItems(
    input: CreateRequestLogsItems
): Promise<RequestLogsItems> {
    const result = await pool.query<RequestLogsItems>(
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
        JOIN departments d ON d.id = i.department_id`,
        [
            input.masterlist_id,
            input.department_id,
            input.movement_type,
            input.quantity ?? 0,
        ]
    );

    return result.rows[0];
}