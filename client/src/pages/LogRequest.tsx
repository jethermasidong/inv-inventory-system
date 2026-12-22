import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { fetchDepartments, type Department } from '../api/departments.api';
import { fetchMasterlist } from '../api/masterlist.api';
import type { MasterlistItem } from '../data/masterlist';
import {
  createRequestLog,
  fetchRequestLogs,
  type MovementType,
} from '../api/logrequest.api';
import type { CreateRequestLogPayload, RequestLog } from '../data/logrequest';
import { Sidebar } from '../components/Sidebar';
import { StatusIndicator, type AsyncStatus } from '../components/Loading';


const INITIAL_FORM: CreateRequestLogPayload = {
  masterlist_id: 0,
  movement_type: 'OUT',
  quantity: 1,
  department_id: 0,
};

export function RequestLogsPage() {
  const [logs, setLogs] = useState<RequestLog[]>([]);
  const [masterlistOptions, setMasterlistOptions] = useState<MasterlistItem[]>([]);
  const [departmentOptions, setDepartmentOptions] = useState<Department[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [movementFilter, setMovementFilter] = useState<'ALL' | MovementType>('ALL');

  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<CreateRequestLogPayload>(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const [status, setStatus] = useState<AsyncStatus>('idle');
  const [statusMessage, setStatusMessage] = useState({
    loading: 'Saving...',
    success: 'Saved',
    error: 'Failed',
  });

  async function loadPageData() {
    setLoading(true);
    setError('');
    try {
      const [logsData, itemsData, deptsData] = await Promise.all([
        fetchRequestLogs(),
        fetchMasterlist().catch(() => [] as MasterlistItem[]),
        fetchDepartments().catch(() => [] as Department[]),
      ]);

      setLogs(logsData);
      setMasterlistOptions(itemsData);
      setDepartmentOptions(deptsData);

      setForm((prev) => ({
        ...prev,
        masterlist_id: itemsData.some((item) => item.id === prev.masterlist_id)
          ? prev.masterlist_id
          : (itemsData[0]?.id ?? 0),
        department_id: deptsData.some((dept) => dept.id === prev.department_id)
          ? prev.department_id
          : (deptsData[0]?.id ?? 0),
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
      const typeUpper = (entry.movement_type ?? '').toUpperCase();
      if (movementFilter !== 'ALL' && typeUpper !== movementFilter) return false;
      if (!q) return true;
      return (
        (entry.item_name ?? '').toLowerCase().includes(q) ||
        (entry.department_name ?? '').toLowerCase().includes(q) ||
        typeUpper.toLowerCase().includes(q)
      );
    });
  }, [logs, search, movementFilter]);

  const totalOutQty = useMemo(
    () =>
      logs
        .filter((entry) => (entry.movement_type ?? '').toUpperCase() === 'OUT')
        .reduce((sum, entry) => sum + Number(entry.quantity || 0), 0),
    [logs]
  );

  const totalInQty = useMemo(
    () =>
      logs
        .filter((entry) => (entry.movement_type ?? '').toUpperCase() === 'IN')
        .reduce((sum, entry) => sum + Number(entry.quantity || 0), 0),
    [logs]
  );

  function openModal() {
    setForm((prev) => ({
      ...prev,
      masterlist_id: masterlistOptions.some((item) => item.id === prev.masterlist_id)
        ? prev.masterlist_id
        : (masterlistOptions[0]?.id ?? 0),
      department_id: departmentOptions.some((dept) => dept.id === prev.department_id)
        ? prev.department_id
        : (departmentOptions[0]?.id ?? 0),
    }));
    setFormError('');
    setShowModal(true);
  }

  async function handleCreateLog(e: FormEvent) {
    e.preventDefault();
    setFormError('');
    setStatusMessage({
      loading: 'Adding Request...',
      success: 'Request Added',
      error: 'Failed to add request',
    });
    setStatus('loading');

    const payload: CreateRequestLogPayload = {
      masterlist_id: Number(form.masterlist_id),
      department_id: Number(form.department_id),
      movement_type: form.movement_type,
      quantity: Number(form.quantity),
    };

    if (!payload.masterlist_id || !payload.department_id || payload.quantity < 1) {
      setFormError('Select an item, department, and valid quantity.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await createRequestLog(payload);
      const selectedItem = masterlistOptions.find(
        (item) => item.id === payload.masterlist_id
      );
      const selectedDept = departmentOptions.find(
        (dept) => dept.id === payload.department_id
      );

      const normalized: RequestLog = {
        ...created,
        masterlist_id: created.masterlist_id ?? payload.masterlist_id,
        department_id: created.department_id ?? payload.department_id,
        movement_type: created.movement_type ?? payload.movement_type,
        quantity: Number(created.quantity ?? payload.quantity),
        item_name:
          created.item_name ||
          selectedItem?.item_name ||
          `Item #${payload.masterlist_id}`,
        department_name:
          created.department_name ||
          selectedDept?.name ||
          `Department #${payload.department_id}`,
      };

      setLogs((prev) => [normalized, ...prev]);
      setForm((prev) => ({
        ...INITIAL_FORM,
        masterlist_id: prev.masterlist_id,
        department_id: prev.department_id,
      }));
      setShowModal(false);
      setStatus('success');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to save request log';
      setError(message);
      setStatusMessage((prev) => ({ ...prev, error: message }));
      setStatus('error');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-white text-black">
      <StatusIndicator
        status={status}
        loadingText={statusMessage.loading}
        successText={statusMessage.success}
        errorText={statusMessage.error}
        onDismiss={() => setStatus('idle')}
      />
      <Sidebar />
      <div className="mx-auto max-w-6xl px-6 py-16">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-4xl font-extrabold tracking-tight">Request Log</h1>
            <p className="mt-1 text-sm text-gray-500 italic">
              Track stock issuances and returns across departments.
            </p>
          </div>
          <button
            type="button"
            onClick={openModal}
            className="rounded-lg border border-black bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-white hover:text-black"
          >
            + New Request Log
          </button>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-medium text-gray-700">TOTAL REQUESTS</p>
            <p className="mt-1 font-mono text-4xl tabular-nums">{logs.length}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-medium text-gray-700">STOCK ISSUED (OUT)</p>
            <p className="mt-1 font-mono text-4xl text-red-700 tabular-nums">
              {totalOutQty}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-medium text-gray-700">STOCK RETURNED (IN)</p>
            <p className="mt-1 font-mono text-4xl text-green-700 tabular-nums">
              {totalInQty}
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search item name, department, or movement..."
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-slate-900 sm:max-w-sm"
          />

          <div className="flex items-center gap-1.5">
            {(['ALL', 'OUT', 'IN'] as const).map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setMovementFilter(type)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${movementFilter === type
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
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium tracking-wider text-slate-500 uppercase">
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
                    <td colSpan={5} className="px-4 py-10 text-center text-slate-500">
                      Loading request logs...
                    </td>
                  </tr>
                ) : visibleLogs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-slate-500">
                      No request logs found.
                    </td>
                  </tr>
                ) : (
                  visibleLogs.map((entry) => {
                    const isOut = (entry.movement_type ?? '').toUpperCase() === 'OUT';

                    return (
                      <tr key={entry.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-mono text-xs text-slate-500">
                          #{entry.id}
                        </td>
                        <td className="px-4 py-3 font-medium">{entry.item_name}</td>
                        <td className="px-4 py-3 text-slate-600">
                          {entry.department_name || `Department #${entry.department_id}`}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-0.5 font-mono text-xs font-medium ${isOut
                                ? 'border-amber-200 bg-amber-50 text-amber-700'
                                : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                              }`}
                          >
                            {entry.movement_type}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-medium tabular-nums">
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
                    value={form.masterlist_id || ''}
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
                        {dept.name ?? dept.name ?? `Department #${dept.id}`}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="number"
                    min={1}
                    required
                    value={form.department_id || ''}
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
                      setForm({ ...form, movement_type: e.target.value as MovementType })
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