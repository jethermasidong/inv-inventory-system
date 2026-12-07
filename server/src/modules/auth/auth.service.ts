import query from "../../config/db.js";
import type { AuthUser, UserRecord } from "./auth.types.js";
import crypto from 'node:crypto';


export function hashPassword(password: string): string {
    const salt = crypto.randomBytes(16).toString('hex');
    const derived = crypto.scryptSync(password, salt, 64).toString('hex');
    return `${salt}:${derived}`;
}


export function verifyPassword(password: string, storedHash: string): boolean {
    const [salt, key] = storedHash.split(':');
    if (!salt || !key) return false;

    const derived = crypto.scryptSync(password, salt, 64);
    const keyBuf = Buffer.from(key, 'hex');
    if (derived.length !== keyBuf.length) return false;

    return crypto.timingSafeEqual(derived, keyBuf);
}


export async function findUserByEmail(
    email: string
): Promise<UserRecord | null> {
    const result = await query(
        `SELECT id, email, password_hash]
        FROM users
        WHERE LOWER(email) = LOWER($1)
        LIMIT 1`,
        [email.trim()]
    );
    return result.rows[0] ?? null;

}


export async function createUser(
    email: string,
    password: string
): Promise<AuthUser> {
    const passwordHash = hashPassword(password);

    const result = await query(
        `INSERT INTO users (email, password)
        VALUES ($1, $2)
        RETURNING id, email`,
        [email.trim().toLowerCase(), passwordHash]
    );

    return result.rows[0];
}

export async function getUserById(id: number): Promise<AuthUser | null> {
    const result = await query(
        `SELECT id, email
        FROM users
        WHERE id = $1
        LIMIT 1`,
        [id]
    );

    return result.rows[0] ?? null;
}
