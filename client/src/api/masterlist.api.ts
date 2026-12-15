import { api } from './http';

export interface MasterlistItem {
  id: number;
  sku?: string;
  item_name: string;
  category_id: number;
  category_name?: string;
  unit: string;
  unit_price: number;
  quantity: number;
  reorder_level: number;
}

export interface CreateMasterlistPayload {
  sku?: string;
  item_name: string;
  category_id: number;
  unit: string;
  unit_price: number;
  quantity: number;
  reorder_level: number;
}

export type UpdateMasterlistPayload = Partial<CreateMasterlistPayload>;

export async function fetchMasterlist(): Promise<MasterlistItem[]> {
  const { data } = await api.get<
    MasterlistItem[] | { items?: MasterlistItem[]; data?: MasterlistItem[] }
  >('/masterlist');

  if (Array.isArray(data)) return data;
  return data.items ?? data.data ?? [];
}

export async function fetchMasterlistById(id: number): Promise<MasterlistItem> {
  const { data } = await api.get<MasterlistItem | { item: MasterlistItem }>(
    `/masterlist/${id}`
  );

  return typeof data === 'object' && data !== null && 'item' in data
    ? data.item
    : data;
}

export async function createMasterlistItem(
  payload: CreateMasterlistPayload
): Promise<MasterlistItem> {
  const { data } = await api.post<MasterlistItem | { item: MasterlistItem }>(
    '/masterlist',
    payload
  );

  return typeof data === 'object' && data !== null && 'item' in data
    ? data.item
    : data;
}

export async function updateMasterlistItem(
  id: number,
  payload: UpdateMasterlistPayload
): Promise<MasterlistItem> {
  const { data } = await api.put<MasterlistItem | { item: MasterlistItem }>(
    `/masterlist/${id}`,
    payload
  );

  return typeof data === 'object' && data !== null && 'item' in data
    ? data.item
    : data;
}

export async function deleteMasterlistItem(id: number): Promise<void> {
  await api.delete(`/masterlist/${id}`);
}