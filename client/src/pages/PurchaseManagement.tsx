import { useEffect, useState, type FormEvent } from 'react';
import { api } from '../api/http';
import { Sidebar } from '../components/Sidebar';
import type { MasterlistItem } from '../data/masterlist';
import type {
    DepartmentOption,
    PurchaseOrder,
    PurchaseRequest,
    Supplier,
} from '../data/purchasemanagement';

import { StatusIndicator, type AsyncStatus } from '../components/Loading';

type TabKey = 'orders' | 'requests' | 'suppliers';

function unwrapList<T>(raw: T[] | { items?: T[]; data?: T[] }): T[] {
    return Array.isArray(raw) ? raw : (raw.data ?? raw.items ?? []);
}

function unwrapItem<T>(raw: T | { item?: T; data?: T }): T {
    if (raw && typeof raw === 'object') {
        if ('data' in raw && raw.data) return raw.data;
        if ('item' in raw && raw.item) return raw.item;
    }
    return raw as T;
}

export function PurchaseManagementPage() {
    const [tab, setTab] = useState<TabKey>('orders');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [orders, setOrders] = useState<PurchaseOrder[]>([]);
    const [requests, setRequests] = useState<PurchaseRequest[]>([]);
    const [suppliers, setSuppliers] = useState<Supplier[]>([]);
    const [departments, setDepartments] = useState<DepartmentOption[]>([]);
    const [items, setItems] = useState<MasterlistItem[]>([]);

    const [status, setStatus] = useState<AsyncStatus>('idle');
    const [statusMessage, setStatusMessage] = useState({
        loading: 'Saving...',
        success: 'Saved',
        error: 'Failed',
    });

    const [supplierForm, setSupplierForm] = useState({
        name: '',
        contact_person: '',
        email: '',
        phone: '',
    });
    const [requestForm, setRequestForm] = useState({
        masterlist_id: 0,
        department_id: 0,
        quantity: 1,
        reason: '',
    });
    const [orderForm, setOrderForm] = useState({
        supplier_id: 0,
        masterlist_id: 0,
        department_id: 0,
        quantity: 1,
    });

    const [convertingReq, setConvertingReq] = useState<PurchaseRequest | null>(null);
    const [convertForm, setConvertForm] = useState({
        supplier_id: 0,
        department_id: 0,
        quantity: 1,
    });

    async function loadAll() {
        setLoading(true);
        setError('');
        try {
            const [ordersRes, reqRes, supRes, deptRes, itemsRes] = await Promise.all([
                api.get<PurchaseOrder[] | { items?: PurchaseOrder[]; data?: PurchaseOrder[] }>(
                    '/purchase-management/orders'
                ),
                api.get<PurchaseRequest[] | { items?: PurchaseRequest[]; data?: PurchaseRequest[] }>(
                    '/purchase-management/requests'
                ),
                api.get<Supplier[] | { items?: Supplier[]; data?: Supplier[] }>(
                    '/purchase-management/suppliers'
                ),
                api
                    .get<DepartmentOption[] | { items?: DepartmentOption[]; data?: DepartmentOption[] }>(
                        '/departments'
                    )
                    .catch(() => ({ data: [] as DepartmentOption[] })),
                api.get<MasterlistItem[] | { items?: MasterlistItem[]; data?: MasterlistItem[] }>(
                    '/masterlist'
                ),
            ]);

            const nextOrders = unwrapList(ordersRes.data);
            const nextRequests = unwrapList(reqRes.data);
            const nextSuppliers = unwrapList(supRes.data);
            const nextDepartments = unwrapList(deptRes.data);
            const nextItems = unwrapList(itemsRes.data);

            setOrders(nextOrders);
            setRequests(nextRequests);
            setSuppliers(nextSuppliers);
            setDepartments(nextDepartments);
            setItems(nextItems);

            setRequestForm((prev) => ({
                ...prev,
                masterlist_id: prev.masterlist_id || nextItems[0]?.id || 0,
                department_id: prev.department_id || nextDepartments[0]?.id || 0,
            }));
            setOrderForm((prev) => ({
                ...prev,
                supplier_id: prev.supplier_id || nextSuppliers[0]?.id || 0,
                masterlist_id: prev.masterlist_id || nextItems[0]?.id || 0,
                department_id: prev.department_id || nextDepartments[0]?.id || 0,
            }));
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to load purchase data');
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        void loadAll();
    }, []);

    async function handleCreateSupplier(e: FormEvent) {
        e.preventDefault();
        setError('');
        setStatusMessage({
            loading: 'Adding Supplier...',
            success: 'Supplier Added',
            error: 'Failed to add supplier',
        });
        setStatus('loading');

        try {
            const { data } = await api.post('/purchase-management/suppliers', supplierForm);
            const created = unwrapItem<Supplier>(data);
            setSuppliers((prev) => [...prev, created]);
            setOrderForm((prev) => ({ ...prev, supplier_id: prev.supplier_id || created.id }));
            setSupplierForm({ name: '', contact_person: '', email: '', phone: '' });
            setStatus('success');
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Failed to add supplier';
            setError(message);
            setStatusMessage((prev) => ({ ...prev, error: message }));
            setStatus('error');
        }
    }

    async function handleCreateRequest(e: FormEvent) {
        e.preventDefault();
        setError('');
        setStatusMessage({
            loading: 'Creating PR...',
            success: 'PR created',
            error: 'Failed to create PR',
        });
        setStatus('loading');

        try {
            const { data } = await api.post('/purchase-management/requests', {
                masterlist_id: Number(requestForm.masterlist_id),
                department_id: requestForm.department_id ? Number(requestForm.department_id) : null,
                quantity: Number(requestForm.quantity),
                reason: requestForm.reason,
            });
            const created = unwrapItem<PurchaseRequest>(data);
            setRequests((prev) => [created, ...prev]);
            setRequestForm((prev) => ({ ...prev, quantity: 1, reason: '' }));
            setStatus('success');
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Failed to create request';
            setError(message);
            setStatusMessage((prev) => ({ ...prev, error: message }));
            setStatus('error');
        }
    }

    async function handleCreateOrder(e: FormEvent) {
        e.preventDefault();
        setError('');

        setStatusMessage({
            loading: 'Creating PO...',
            success: 'PO created',
            error: 'Failed to create PO',
        });
        setStatus('loading');

        try {
            const { data } = await api.post('/purchase-management/orders', {
                supplier_id: Number(orderForm.supplier_id),
                masterlist_id: Number(orderForm.masterlist_id),
                department_id: orderForm.department_id ? Number(orderForm.department_id) : null,
                quantity: Number(orderForm.quantity),
            });
            const created = unwrapItem<PurchaseOrder>(data);
            setOrders((prev) => [created, ...prev]);
            setOrderForm((prev) => ({ ...prev, quantity: 1 }));
            setStatus('success');
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Failed to create PO';
            setError(message);
            setStatusMessage((prev) => ({ ...prev, error: message }));
            setStatus('error');
        }
    }

    function openApproveModal(req: PurchaseRequest) {
        setConvertingReq(req);
        setConvertForm({
            supplier_id: suppliers[0]?.id ?? 0,
            department_id: req.department_id ?? departments[0]?.id ?? 0,
            quantity: Number(req.quantity),
        });
    }

    async function handleConfirmConvert(e: FormEvent) {
        e.preventDefault();
        if (!convertingReq) return;
        setError('');

        setStatusMessage({
            loading: 'Transferring to PO...',
            success: 'Transferred to PO',
            error: 'Failed to transfer request',
        });
        setStatus('loading');

        try {
            const { data } = await api.post<{
                request: PurchaseRequest;
                order: PurchaseOrder;
            }>(`/purchase-management/requests/${convertingReq.id}/convert-to-po`, {
                supplier_id: Number(convertForm.supplier_id),
                department_id: convertForm.department_id ? Number(convertForm.department_id) : null,
                quantity: Number(convertForm.quantity),
            });
            setRequests((prev) =>
                prev.map((r) => (r.id === convertingReq.id ? data.request : r))
            );
            setOrders((prev) => [data.order, ...prev]);
            setConvertingReq(null);
            setTab('orders');
            setStatus('success');
        } catch (err) {
            const message =
                err instanceof Error ? err.message : 'Failed to transfer request to PO';
            setError(message);
            setStatusMessage((prev) => ({ ...prev, error: message }));
            setStatus('error');
        }
    }

    async function handleOrderStatus(id: number, status: PurchaseOrder['status']) {
        setError('');
        try {
            const { data } = await api.patch(`/purchase-management/orders/${id}/status`, { status });
            const updated = unwrapItem<PurchaseOrder>(data);
            setOrders((prev) => prev.map((o) => (o.id === id ? updated : o)));
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to update order status');
        }
    }

    async function handleRequestStatus(id: number, status: PurchaseRequest['status']) {
        setError('');
        try {
            const { data } = await api.patch(`/purchase-management/requests/${id}/status`, { status });
            const updated = unwrapItem<PurchaseRequest>(data);
            setRequests((prev) => prev.map((r) => (r.id === id ? updated : r)));
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to update request status');
        }
    }

    return (
        <div className="min-h-screen bg-white pl-16 text-black">
            <StatusIndicator
                status={status}
                loadingText={statusMessage.loading}
                successText={statusMessage.success}
                errorText={statusMessage.error}
                onDismiss={() => setStatus('idle')}
            />
            <Sidebar />
            <div className="mx-auto max-w-6xl px-6 py-16">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <h1 className="text-4xl font-extrabold tracking-tight">Purchase Management</h1>
                        <p className="mt-1 text-sm italic text-gray-500">
                            Purchase orders, restock requests, and supplier directory.
                        </p>
                    </div>
                    <div className="inline-flex rounded-lg border border-slate-200 p-1 text-sm">
                        {(['orders', 'requests', 'suppliers'] as TabKey[]).map((key) => (
                            <button
                                key={key}
                                type="button"
                                onClick={() => setTab(key)}
                                className={`rounded-md px-3.5 py-1.5 font-medium capitalize transition ${tab === key ? 'bg-black text-white' : 'text-slate-600 hover:text-black'
                                    }`}
                            >
                                {key}
                            </button>
                        ))}
                    </div>
                </div>

                {error && (
                    <div className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
                        {error}
                    </div>
                )}

                {tab === 'orders' && (
                    <div className="mt-6 space-y-6">
                        <form
                            onSubmit={handleCreateOrder}
                            className="grid gap-3 rounded-xl border border-slate-200 p-4 sm:grid-cols-5"
                        >
                            <select
                                value={orderForm.supplier_id}
                                onChange={(e) =>
                                    setOrderForm({ ...orderForm, supplier_id: Number(e.target.value) })
                                }
                                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                required
                            >
                                <option value={0}>Select supplier</option>
                                {suppliers.map((s) => (
                                    <option key={s.id} value={s.id}>
                                        {s.name}
                                    </option>
                                ))}
                            </select>
                            <select
                                value={orderForm.masterlist_id}
                                onChange={(e) =>
                                    setOrderForm({ ...orderForm, masterlist_id: Number(e.target.value) })
                                }
                                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                required
                            >
                                <option value={0}>Select item</option>
                                {items.map((m) => (
                                    <option key={m.id} value={m.id}>
                                        {m.item_name}
                                    </option>
                                ))}
                            </select>
                            <select
                                value={orderForm.department_id}
                                onChange={(e) =>
                                    setOrderForm({ ...orderForm, department_id: Number(e.target.value) })
                                }
                                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                            >
                                <option value={0}>Department</option>
                                {departments.map((d) => (
                                    <option key={d.id} value={d.id}>
                                        {d.name}
                                    </option>
                                ))}
                            </select>
                            <input
                                type="number"
                                min={0.01}
                                step="0.01"
                                value={orderForm.quantity}
                                onChange={(e) =>
                                    setOrderForm({ ...orderForm, quantity: Number(e.target.value) })
                                }
                                placeholder="Qty"
                                className="rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                                required
                            />
                            <button
                                type="submit"
                                className="rounded-lg bg-black px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
                            >
                                + Create PO
                            </button>
                        </form>

                        <div className="overflow-x-auto rounded-xl border border-slate-200">
                            <table className="w-full border-collapse text-left text-sm">
                                <thead>
                                    <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                                        <th className="px-4 py-3">PO #</th>
                                        <th className="px-4 py-3">Supplier</th>
                                        <th className="px-4 py-3">Item</th>
                                        <th className="px-4 py-3">Department</th>
                                        <th className="px-4 py-3 text-right">Qty</th>
                                        <th className="px-4 py-3">Status</th>
                                        <th className="px-4 py-3 text-right">Action</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {loading ? (
                                        <tr>
                                            <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                                                Loading...
                                            </td>
                                        </tr>
                                    ) : orders.length === 0 ? (
                                        <tr>
                                            <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                                                No purchase orders yet.
                                            </td>
                                        </tr>
                                    ) : (
                                        orders.map((po) => (
                                            <tr key={po.id}>
                                                <td className="px-4 py-3 font-mono text-xs">{po.po_number}</td>
                                                <td className="px-4 py-3">{po.supplier_name}</td>
                                                <td className="px-4 py-3 font-medium">{po.item_name}</td>
                                                <td className="px-4 py-3 text-slate-600">
                                                    {po.department_name || '—'}
                                                </td>
                                                <td className="px-4 py-3 text-right font-mono">
                                                    {Number(po.quantity)}
                                                </td>
                                                <td className="px-4 py-3 text-xs font-medium">{po.status}</td>
                                                <td className="px-4 py-3 text-right">
                                                    {po.status !== 'RECEIVED' && po.status !== 'CANCELLED' && (
                                                        <button
                                                            type="button"
                                                            onClick={() => void handleOrderStatus(po.id, 'RECEIVED')}
                                                            className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium hover:bg-slate-50"
                                                        >
                                                            Mark Received
                                                        </button>
                                                    )}
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {tab === 'requests' && (
                    <div className="mt-6 space-y-6">
                        <form
                            onSubmit={handleCreateRequest}
                            className="grid gap-3 rounded-xl border border-slate-200 p-4 sm:grid-cols-5"
                        >
                            <select
                                value={requestForm.masterlist_id}
                                onChange={(e) =>
                                    setRequestForm({ ...requestForm, masterlist_id: Number(e.target.value) })
                                }
                                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                required
                            >
                                <option value={0}>Select item</option>
                                {items.map((m) => (
                                    <option key={m.id} value={m.id}>
                                        {m.item_name}
                                    </option>
                                ))}
                            </select>
                            <select
                                value={requestForm.department_id}
                                onChange={(e) =>
                                    setRequestForm({ ...requestForm, department_id: Number(e.target.value) })
                                }
                                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                            >
                                <option value={0}>Department</option>
                                {departments.map((d) => (
                                    <option key={d.id} value={d.id}>
                                        {d.name}
                                    </option>
                                ))}
                            </select>
                            <input
                                type="number"
                                min={0.01}
                                step="0.01"
                                value={requestForm.quantity}
                                onChange={(e) =>
                                    setRequestForm({ ...requestForm, quantity: Number(e.target.value) })
                                }
                                className="rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                                required
                            />
                            <input
                                type="text"
                                value={requestForm.reason}
                                onChange={(e) =>
                                    setRequestForm({ ...requestForm, reason: e.target.value })
                                }
                                placeholder="Reason / note"
                                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                            />
                            <button
                                type="submit"
                                className="rounded-lg bg-black px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
                            >
                                + Submit Request
                            </button>
                        </form>

                        <div className="overflow-x-auto rounded-xl border border-slate-200">
                            <table className="w-full border-collapse text-left text-sm">
                                <thead>
                                    <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                                        <th className="px-4 py-3">Item</th>
                                        <th className="px-4 py-3">Department</th>
                                        <th className="px-4 py-3 text-right">Qty</th>
                                        <th className="px-4 py-3">Reason</th>
                                        <th className="px-4 py-3">Status</th>
                                        <th className="px-4 py-3 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {requests.length === 0 ? (
                                        <tr>
                                            <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                                                No purchase requests yet.
                                            </td>
                                        </tr>
                                    ) : (
                                        requests.map((req) => (
                                            <tr key={req.id}>
                                                <td className="px-4 py-3 font-medium">{req.item_name}</td>
                                                <td className="px-4 py-3 text-slate-600">
                                                    {req.department_name || '—'}
                                                </td>
                                                <td className="px-4 py-3 text-right font-mono">
                                                    {Number(req.quantity)}
                                                </td>
                                                <td className="px-4 py-3 text-slate-600">{req.reason || '—'}</td>
                                                <td className="px-4 py-3 text-xs font-medium">{req.status}</td>
                                                <td className="px-4 py-3 text-right space-x-2">
                                                    {req.status === 'PENDING' && (
                                                        <>
                                                            <button
                                                                type="button"
                                                                onClick={() => openApproveModal(req)}
                                                                className="rounded-md border border-emerald-300 px-2.5 py-1 text-xs text-emerald-700"
                                                            >
                                                                Approve & Order
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => void handleRequestStatus(req.id, 'REJECTED')}
                                                                className="rounded-md border border-red-300 px-2.5 py-1 text-xs text-red-700"
                                                            >
                                                                Reject
                                                            </button>
                                                        </>
                                                    )}
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {tab === 'suppliers' && (
                    <div className="mt-6 space-y-6">
                        <form
                            onSubmit={handleCreateSupplier}
                            className="grid gap-3 rounded-xl border border-slate-200 p-4 sm:grid-cols-5"
                        >
                            <input
                                type="text"
                                value={supplierForm.name}
                                onChange={(e) =>
                                    setSupplierForm({ ...supplierForm, name: e.target.value })
                                }
                                placeholder="Supplier name"
                                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                required
                            />
                            <input
                                type="text"
                                value={supplierForm.contact_person}
                                onChange={(e) =>
                                    setSupplierForm({ ...supplierForm, contact_person: e.target.value })
                                }
                                placeholder="Contact person"
                                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                            />
                            <input
                                type="email"
                                value={supplierForm.email}
                                onChange={(e) =>
                                    setSupplierForm({ ...supplierForm, email: e.target.value })
                                }
                                placeholder="Email"
                                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                            />
                            <input
                                type="text"
                                value={supplierForm.phone}
                                maxLength={11}
                                onChange={(e) =>
                                    setSupplierForm({ ...supplierForm, phone: e.target.value })
                                }
                                placeholder="Phone"
                                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                            />
                            <button
                                type="submit"
                                className="rounded-lg bg-black px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
                            >
                                + Add Supplier
                            </button>
                        </form>

                        <div className="overflow-x-auto rounded-xl border border-slate-200">
                            <table className="w-full border-collapse text-left text-sm">
                                <thead>
                                    <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                                        <th className="px-4 py-3">Name</th>
                                        <th className="px-4 py-3">Contact</th>
                                        <th className="px-4 py-3">Email</th>
                                        <th className="px-4 py-3">Phone</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {suppliers.length === 0 ? (
                                        <tr>
                                            <td colSpan={4} className="px-4 py-8 text-center text-slate-500">
                                                No suppliers yet.
                                            </td>
                                        </tr>
                                    ) : (
                                        suppliers.map((s) => (
                                            <tr key={s.id}>
                                                <td className="px-4 py-3 font-medium">{s.name}</td>
                                                <td className="px-4 py-3 text-slate-600">
                                                    {s.contact_person || '—'}
                                                </td>
                                                <td className="px-4 py-3 text-slate-600">{s.email || '—'}</td>
                                                <td className="px-4 py-3 font-mono text-xs">{s.phone || '—'}</td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </div>

            {convertingReq && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4">
                    <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6">
                        <h2 className="text-lg font-semibold">Transfer Request to Purchase Order</h2>
                        <p className="mt-1 text-xs text-slate-500">
                            {convertingReq.item_name} — Requested by{' '}
                            {convertingReq.department_name || 'Unassigned'}
                        </p>

                        <form onSubmit={handleConfirmConvert} className="mt-4 space-y-4">
                            <div>
                                <label className="mb-1 block text-xs font-medium text-slate-700">
                                    Supplier
                                </label>
                                <select
                                    value={convertForm.supplier_id}
                                    onChange={(e) =>
                                        setConvertForm({
                                            ...convertForm,
                                            supplier_id: Number(e.target.value),
                                        })
                                    }
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                    required
                                >
                                    <option value={0}>Select supplier</option>
                                    {suppliers.map((s) => (
                                        <option key={s.id} value={s.id}>
                                            {s.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-medium text-slate-700">
                                    Department
                                </label>
                                <select
                                    value={convertForm.department_id}
                                    onChange={(e) =>
                                        setConvertForm({
                                            ...convertForm,
                                            department_id: Number(e.target.value),
                                        })
                                    }
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                >
                                    <option value={0}>No department</option>
                                    {departments.map((d) => (
                                        <option key={d.id} value={d.id}>
                                            {d.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-medium text-slate-700">
                                    Quantity
                                </label>
                                <input
                                    type="number"
                                    min={0.01}
                                    step="0.01"
                                    value={convertForm.quantity}
                                    onChange={(e) =>
                                        setConvertForm({ ...convertForm, quantity: Number(e.target.value) })
                                    }
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                                    required
                                />
                            </div>

                            <div className="flex justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setConvertingReq(null)}
                                    className="rounded-lg border border-slate-300 px-4 py-2 text-sm"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="rounded-lg bg-black px-4 py-2 text-sm font-medium text-white"
                                >
                                    Approve & Create PO
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}