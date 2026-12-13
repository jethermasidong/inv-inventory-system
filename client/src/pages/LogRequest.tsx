import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { api } from '../api/http';

export interface RequestLogItem {
  id: number;
  masterlist_id: number;
  item_name: string;
  department_id: number;
  department_name: string;
  movement_type: 'IN' | 'OUT' | string;
  quantity: number;
  created_at?: string;
}

export interface CreateRequestLogPayload {
  masterlist_id: number;
  department_id: number;
  movement_type: 'IN' | 'OUT' | string;
  quantity: number;
}

interface MasterlistOption {
  id: number;
  item_name: string;
  sku?: string;
}

interface DepartmentOption {
  id: number;
  department_name?: string;
  name?: string;
}

const INITIAL_FORM: CreateRequestLogPayload = {
  masterlist_id: 0,
  department_id: 0,
  movement_type: 'OUT',
  quantity: 1,
};

function isWrappedList<T>(
  value: T[] | { items?: T[]; logs?: T[]; data?: T[] }
): value is { items?: T[]; logs?: T[]; data?: T[] } {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function unwrapList<T>(
  value: T[] | { items?: T[]; logs?: T[]; data?: T[] }
): T[] {
  if (Array.isArray(value)) return value;
  if (isWrappedList(value)) {
    return value.items ?? value.logs ?? value.data ?? [];
  }
  return [];
}

export function RequestLogsPage() {
  const [logs, setLogs] = useState<RequestLogItem[]>([]);
  const [masterlistOptions, setMasterlistOptions] = useState<MasterlistOption[]>([]);
  const [departmentOptions, setDepartmentOptions] = useState<DepartmentOption[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [movementFilter, setMovementFilter] = useState<'ALL' | 'IN' | 'OUT'>('ALL');

  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<CreateRequestLogPayload>(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  async function loadPageData() {
    setLoading(true);
    setError('');
    try {
      const [logsRes, itemsRes, deptsRes] = await Promise.all([
        api.get<RequestLogItem[] | { items?: RequestLogItem[]; logs?: RequestLogItem[] }>(
          '/request-logs'
        ),
        api
          .get<MasterlistOption[] | { items?: MasterlistOption[] }>('/masterlist')
          .catch(() => ({ data: [] as MasterlistOption[] })),
        api
          .get<DepartmentOption[] | { items?: DepartmentOption[] }>('/departments')
          .catch(() => ({ data: [] as DepartmentOption[] })),
      ]);

      const parsedLogs = unwrapList(logsRes.data);
      const parsedItems = unwrapList(itemsRes.data);
      const parsedDepts = unwrapList(deptsRes.data);

      setLogs(parsedLogs);
      setMasterlistOptions(parsedItems);
      setDepartmentOptions(parsedDepts);

      setForm((prev) => ({
        ...prev,
        masterlist_id: prev.masterlist_id || parsedItems[0]?.id || 1,
        department_id: prev.department_id || parsedDepts[0]?.id || 1,
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load request logs');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadPageData();
  }, []);

  const visibleLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((entry) => {
      const typeUpper = entry.movement_type.toUpperCase();
      if (movementFilter !== 'ALL' && typeUpper !== movementFilter) return false;
      if (!q) return true;
      return (
        entry.item_name.toLowerCase().includes(q) ||
        entry.department_name.toLowerCase().includes(q) ||
        entry.movement_type.toLowerCase().includes(q)
      );
    });
  }, [logs, search, movementFilter]);

  const totalOutQty = useMemo(
    () =>
      logs
        .filter((entry) => entry.movement_type.toUpperCase() === 'OUT')
        .reduce((sum, entry) => sum + Number(entry.quantity), 0),
    [logs]
  );

  const totalInQty = useMemo(
    () =>
      logs
        .filter((entry) => entry.movement_type.toUpperCase() === 'IN')
        .reduce((sum, entry) => sum + Number(entry.quantity), 0),
    [logs]
  );

  async function handleCreateLog(e: FormEvent) {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);

    try {
      const payload: CreateRequestLogPayload = {
        masterlist_id: Number(form.masterlist_id),
        department_id: Number(form.department_id),
        movement_type: form.movement_type,
        quantity: Number(form.quantity),
      };

      const { data } = await api.post<
        RequestLogItem | { item?: RequestLogItem; log?: RequestLogItem }
      >('/request-logs', payload);

      const created: RequestLogItem =
        typeof data === 'object' && data !== null && 'item' in data && data.item
          ? data.item
          : typeof data === 'object' && data !== null && 'log' in data && data.log
            ? data.log
            : (data as RequestLogItem);

      setLogs((prev) => [created, ...prev]);
      setForm((prev) => ({ ...INITIAL_FORM, masterlist_id: prev.masterlist_id, department_id: prev.department_id }));
      setShowModal(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save request log');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-white text-black">
      <div className="mx-auto max-w-6xl px-6 py-16">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-4xl font-extrabold tracking-tight">
              Request Log
            </h1>
            <p className="mt-1 text-sm text-gray-500 italic">
              Track stock issuances and returns across departments.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setFormError('');
              setShowModal(true);
            }}
            className="rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-white hover:text-black border border-black"
          >
            + New Request Log
          </button>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-medium text-gray-700">TOTAL REQUESTS</p>
            <p className="mt-1 font-mono text-4xl tabular-nums">
              {logs.length}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-medium text-gray-700">STOCK ISSUED (OUT)</p>
            <p className="mt-1 font-mono text-4xl tabular-nums text-red-700">
              {totalOutQty}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-medium text-gray-700">STOCK RETURNED (IN)</p>
            <p className="mt-1 font-mono text-4xl tabular-nums text-green-700">
              {totalInQty}
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search item name or department..."
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-slate-900 sm:max-w-sm"
          />

          <div className="flex items-center gap-1.5">
            {(['ALL', 'OUT', 'IN'] as const).map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setMovementFilter(type)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  movementFilter === type
                    ? 'bg-slate-900 text-white'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                }`}
              >
                {type}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-white">
          {error && (
            <div className="border-b border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
              {error}
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3">Log ID</th>
                  <th className="px-4 py-3">Item</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3">Movement</th>
                  <th className="px-4 py-3 text-right">Quantity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-10 text-center text-slate-500"
                    >
                      Loading request logs...
                    </td>
                  </tr>
                ) : visibleLogs.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-10 text-center text-slate-500"
                    >
                      No request logs found.
                    </td>
                  </tr>
                ) : (
                  visibleLogs.map((entry) => {
                    const isOut = entry.movement_type.toUpperCase() === 'OUT';

                    return (
                      <tr key={entry.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-mono text-xs text-slate-500">
                          #{entry.id}
                        </td>
                        <td className="px-4 py-3 font-medium">
                          {entry.item_name}
                        </td>
                        <td className="px-4 py-3 text-slate-600">
                          {entry.department_name}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-0.5 font-mono text-xs font-medium ${
                              isOut
                                ? 'border-amber-200 bg-amber-50 text-amber-700'
                                : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                            }`}
                          >
                            {entry.movement_type}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums font-medium">
                          {entry.quantity}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Log Stock Request</h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="text-sm text-slate-400 hover:text-slate-600"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateLog} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Item
                </label>
                {masterlistOptions.length > 0 ? (
                  <select
                    value={form.masterlist_id}
                    onChange={(e) =>
                      setForm({ ...form, masterlist_id: Number(e.target.value) })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-slate-900"
                  >
                    {masterlistOptions.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.sku ? `[${item.sku}] ` : ''}
                        {item.item_name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="number"
                    min={1}
                    required
                    value={form.masterlist_id}
                    onChange={(e) =>
                      setForm({ ...form, masterlist_id: Number(e.target.value) })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums outline-none focus:border-slate-900"
                  />
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Department
                </label>
                {departmentOptions.length > 0 ? (
                  <select
                    value={form.department_id}
                    onChange={(e) =>
                      setForm({ ...form, department_id: Number(e.target.value) })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-slate-900"
                  >
                    {departmentOptions.map((dept) => (
                      <option key={dept.id} value={dept.id}>
                        {dept.department_name ?? dept.name ?? `Department #${dept.id}`}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="number"
                    min={1}
                    required
                    value={form.department_id}
                    onChange={(e) =>
                      setForm({ ...form, department_id: Number(e.target.value) })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums outline-none focus:border-slate-900"
                  />
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Movement Type
                  </label>
                  <select
                    value={form.movement_type}
                    onChange={(e) =>
                      setForm({ ...form, movement_type: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm outline-none focus:border-slate-900"
                  >
                    <option value="OUT">OUT</option>
                    <option value="IN">IN</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Quantity
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={form.quantity}
                    onChange={(e) =>
                      setForm({ ...form, quantity: Number(e.target.value) })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums outline-none focus:border-slate-900"
                  />
                </div>
              </div>

              {formError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {formError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
                >
                  {submitting ? 'Saving...' : 'Save Log'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}