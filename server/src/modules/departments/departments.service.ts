import { pool } from '../../config/db.js';
import type { CreateDepartmentInput, Departments } from './departments.types.js';

export async function getAllDepartments(): Promise<Departments[]> {
  const result = await pool.query<Departments>(
    `SELECT id, name, created_at
     FROM departments
     ORDER BY name ASC`
  );
  return result.rows;
}

export async function createDepartment(input: CreateDepartmentInput): Promise<Departments> {
  const result = await pool.query<Departments>(
    `INSERT INTO departments (name)
     VALUES ($1)
     RETURNING id, name, created_at`,
    [input.name.trim()]
  );
  return result.rows[0];
}