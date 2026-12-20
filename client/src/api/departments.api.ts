import { api } from './http';

export interface Department {
  id: number;
  department_name: string;
  created_at?: string;
}

export interface CreateDepartmentPayload {
  name: string;
}

type DepartmentListResponse =
  | Department[]
  | { items?: Department[]; departments?: Department[]; data?: Department[] };

type DepartmentSingleResponse =
  | Department
  | { item?: Department; department?: Department; data?: Department };

function unwrapList(data: DepartmentListResponse): Department[] {
  if (Array.isArray(data)) return data;
  return data.items ?? data.departments ?? data.data ?? [];
}

function unwrapSingle(data: DepartmentSingleResponse): Department {
  if (typeof data === 'object' && data !== null) {
    if ('item' in data && data.item) return data.item;
    if ('department' in data && data.department) return data.department;
    if ('data' in data && data.data) return data.data;
  }
  return data as Department;
}

export async function fetchDepartments(): Promise<Department[]> {
  const { data } = await api.get<DepartmentListResponse>('/departments');
  return unwrapList(data);
}

export async function createDepartment(
  payload: CreateDepartmentPayload
): Promise<Department> {
  const { data } = await api.post<DepartmentSingleResponse>('/departments', payload);
  return unwrapSingle(data);
}