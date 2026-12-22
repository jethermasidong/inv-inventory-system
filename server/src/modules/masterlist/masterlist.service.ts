import { pool } from "../../config/db.js";
import type { CreateMasterlistItems, MasterlistItems } from "./masterlist.types.js";

export async function getAllMasterlistItems(): Promise<MasterlistItems[]> {
    const result = await pool.query<MasterlistItems>(
        `SELECT 
            m.id,
            m.item_name,
            m.category_id,
            c.name AS category_name,
            m.unit,
            m.price,
            m.quantity,
            m.reorder_level
        FROM masterlist m
        JOIN categories c ON c.id = m.category_id
        ORDER BY m.id ASC`
    );
    
    return result.rows;
}

export async function createMasterlistItems(
    input: CreateMasterlistItems
): Promise<MasterlistItems> {

    const reorderLevel = Number.isFinite(Number(input.reorder_level))
        ? Math.max(0, Number(input.reorder_level))
        : 10;

    const result = await pool.query<MasterlistItems>(
        `WITH inserted AS (
        INSERT INTO masterlist (
            item_name,
            category_id,
            unit,
            price,
            quantity,
            reorder_level
            )
            VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING *
        )
        SELECT
            i.id,
            i.item_name,
            i.category_id,
            c.name AS category_name,
            i.unit,
            i.price,
            i.quantity,
            i.reorder_level
        FROM inserted i
        JOIN categories c ON c.id = i.category_id`,
        [
            input.item_name,
            input.category_id,
            input.unit,
            input.price ?? 0,
            input.quantity ?? 0,
            reorderLevel,
        ]
    );

    return result.rows[0];
}    
