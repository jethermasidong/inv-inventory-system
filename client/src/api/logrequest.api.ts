import { api } from './http';

export type MovementType = 'IN' | 'OUT';
export type RequestLogStatus = 'pending' | 'approved' | 'rejected' | 'released';

export interface RequestLog {
  id: number;
  masterlist_id: number;
  item_name: string;
  //department_id: number;
  //department_name: string;
  movement_type: MovementType | string;
  quantity: number;
  status?: RequestLogStatus;
  remarks?: string;
  created_at?: string;
}

export interface CreateRequestLogPayload {
  masterlist_id: number;
  //department_id: number;
  movement_type: MovementType | string;
  quantity: number;
  remarks?: string;
}

type RequestLogListResponse =
  | RequestLog[]
  | { logs?: RequestLog[]; items?: RequestLog[]; data?: RequestLog[] };

type RequestLogSingleResponse =
  | RequestLog
  | { log?: RequestLog; item?: RequestLog; data?: RequestLog };

function unwrapList(data: RequestLogListResponse): RequestLog[] {
  if (Array.isArray(data)) return data;
  return data.logs ?? data.items ?? data.data ?? [];
}

function unwrapSingle(data: RequestLogSingleResponse): RequestLog {
  if (typeof data === 'object' && data !== null) {
    if ('log' in data && data.log) return data.log;
    if ('item' in data && data.item) return data.item;
    if ('data' in data && data.data) return data.data;
  }
  return data as RequestLog;
}

export async function fetchRequestLogs(): Promise<RequestLog[]> {
  const { data } = await api.get<RequestLogListResponse>('/request-logs');
  return unwrapList(data);
}

export async function createRequestLog(
  payload: CreateRequestLogPayload
): Promise<RequestLog> {
  const { data } = await api.post<RequestLogSingleResponse>('/request-logs', payload);
  return unwrapSingle(data);
}

export async function deleteRequestLog(id: number): Promise<void> {
  await api.delete(`/request-logs/${id}`);
}