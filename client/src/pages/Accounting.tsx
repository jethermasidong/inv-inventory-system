import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { accountingApi } from '../api/accounting.api';
import { api } from '../api/http';
import { Sidebar } from '../components/Sidebar';
import { StatusIndicator, type AsyncStatus } from '../components/Loading';
import type {
    AccountingDisbursement,
    AccountingReceipt,
    AccountingSummary,
} from '../data/accounting';
import type {
    DepartmentOption,
    PurchaseOrder,
    Supplier,
} from '../data/purchasemanagement';

function unwrapList<T>(raw: T[] | { items?: T[]; data?: T[] }): T[] {
    return Array.isArray(raw) ? raw : (raw.data ?? raw.items ?? []);
}

export function AccountingPage() {
    const [tab, setTab] = useState<'receipts' | 'disbursements'>('receipts');
    const [loading, setLoading] = useState(true);
    const [status, setStatus] = useState<AsyncStatus>('idle');
    const [statusText, setStatusText] = useState({
        loading: 'Saving...',
        success: 'Saved',
        error: 'Failed',
    });

    const [summary, setSummary] = useState<AccountingSummary>({
        total_billed: 0,
        total_paid: 0,
        accounts_payable: 0,
        open_receipts_count: 0,
    });
    const [receipts, setReceipts] = useState<AccountingReceipt[]>([]);
    const [disbursements, setDisbursements] = useState<AccountingDisbursement[]>([]);
    const [suppliers, setSuppliers] = useState<Supplier[]>([]);
    const [departments, setDepartments] = useState<DepartmentOption[]>([]);
    const [orders, setOrders] = useState<PurchaseOrder[]>([]);

    const [receiptForm, setReceiptForm] = useState({
        receipt_number: '',
        supplier_id: 0,
        purchase_order_id: 0,
        department_id: 0,
        receipt_date: new Date().toISOString().slice(0, 10),
        applyVat: true,
        notes: '',
    });

    const [lineItems, setLineItems] = useState([
        { description: '', quantity: 1, unit_price: 0 },
    ]);

    const [voucherForm, setVoucherForm] = useState({
        receipt_id: 0,
        payment_method: 'BANK_TRANSFER' as AccountingDisbursement['payment_method'],
        amount: 0,
        paid_date: new Date().toISOString().slice(0, 10),
        reference_no: '',
    });

    const computedSubtotal = useMemo(
        () =>
            Number(
                lineItems
                    .reduce(
                        (sum, item) => sum + Number(item.quantity) * Number(item.unit_price),
                        0
                    )
                    .toFixed(2)
            ),
        [lineItems]
    );

    const computedVat = useMemo(
        () => (receiptForm.applyVat ? Number((computedSubtotal * 0.12).toFixed(2)) : 0),
        [computedSubtotal, receiptForm.applyVat]
    );

    const computedTotal = useMemo(
        () => Number((computedSubtotal + computedVat).toFixed(2)),
        [computedSubtotal, computedVat]
    );

    function updateLineItem(
        index: number,
        field: 'description' | 'quantity' | 'unit_price',
        value: string | number
    ) {
        setLineItems((prev) =>
            prev.map((row, i) => (i === index ? { ...row, [field]: value } : row))
        );
    }

    function addLineItem() {
        setLineItems((prev) => [...prev, { description: '', quantity: 1, unit_price: 0 }]);
    }

    function removeLineItem(index: number) {
        setLineItems((prev) =>
            prev.length > 1 ? prev.filter((_, i) => i !== index) : prev
        );
    }

    async function loadAll() {
        setLoading(true);
        try {
            const [sumData, nextReceipts, nextDisbursements, supRes, deptRes, poRes] =
                await Promise.all([
                    accountingApi.getSummary(),
                    accountingApi.listReceipts(),
                    accountingApi.listDisbursements(),
                    api.get<Supplier[] | { items?: Supplier[] }>('/purchase-management/suppliers'),
                    api
                        .get<DepartmentOption[] | { items?: DepartmentOption[] }>('/departments')
                        .catch(() => ({ data: [] as DepartmentOption[] })),
                    api.get<PurchaseOrder[] | { items?: PurchaseOrder[] }>(
                        '/purchase-management/orders'
                    ),
                ]);

            const nextSuppliers = unwrapList(supRes.data);
            const nextDepartments = unwrapList(deptRes.data);
            const nextOrders = unwrapList(poRes.data);

            setSummary(sumData);
            setReceipts(nextReceipts);
            setDisbursements(nextDisbursements);
            setSuppliers(nextSuppliers);
            setDepartments(nextDepartments);
            setOrders(nextOrders);

            const firstOpen = nextReceipts.find(
                (r) => r.status === 'UNPAID' || r.status === 'PARTIAL'
            );
            setReceiptForm((prev) => ({
                ...prev,
                supplier_id: prev.supplier_id || nextSuppliers[0]?.id || 0,
                department_id: prev.department_id || nextDepartments[0]?.id || 0,
            }));
            setVoucherForm((prev) => ({
                ...prev,
                receipt_id: prev.receipt_id || firstOpen?.id || 0,
                amount: prev.amount || Number(firstOpen?.balance_due ?? 0),
            }));
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        void loadAll();
    }, []);

    async function handleSaveReceipt(e: FormEvent) {
        e.preventDefault();
        setStatusText({
            loading: 'Recording receipt...',
            success: 'Receipt recorded',
            error: 'Failed to save receipt',
        });
        setStatus('loading');

        try {
            await accountingApi.createReceipt({
                receipt_number: receiptForm.receipt_number,
                supplier_id: Number(receiptForm.supplier_id),
                purchase_order_id: receiptForm.purchase_order_id || null,
                department_id: receiptForm.department_id || null,
                receipt_date: receiptForm.receipt_date,
                vat_amount: computedVat,
                notes: receiptForm.notes,
                items: lineItems.map((item) => ({
                    description: item.description,
                    quantity: Number(item.quantity),
                    unit_price: Number(item.unit_price),
                })),
            });
            setReceiptForm((prev) => ({
                ...prev,
                receipt_number: '',
                purchase_order_id: 0,
                notes: '',
            }));
            setLineItems([{ description: '', quantity: 1, unit_price: 0 }]);
            await loadAll();
            setStatus('success');
        } catch (err) {
            setStatusText((prev) => ({
                ...prev,
                error: err instanceof Error ? err.message : 'Failed to save receipt',
            }));
            setStatus('error');
        }
    }

    async function handleSaveDisbursement(e: FormEvent) {
        e.preventDefault();
        setStatusText({
            loading: 'Posting voucher...',
            success: 'Payment recorded',
            error: 'Failed to post voucher',
        });
        setStatus('loading');

        try {
            const result = await accountingApi.createDisbursement({
                receipt_id: Number(voucherForm.receipt_id),
                payment_method: voucherForm.payment_method,
                amount: Number(voucherForm.amount),
                paid_date: voucherForm.paid_date,
                reference_no: voucherForm.reference_no,
            });
            setVoucherForm((prev) => ({ ...prev, amount: 0, reference_no: '' }));
            await loadAll();
            setStatusText((prev) => ({
                ...prev,
                success: `Payment recorded (${result.receipt_status})`,
            }));
            setStatus('success');
        } catch (err) {
            setStatusText((prev) => ({
                ...prev,
                error: err instanceof Error ? err.message : 'Failed to post voucher',
            }));
            setStatus('error');
        }
    }

    const fmt = (n: number) =>
        `₱${Number(n || 0).toLocaleString('en-PH', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        })}`;

    return (
        <div className="min-h-screen bg-white pl-16 text-black">
            <StatusIndicator
                status={status}
                loadingText={statusText.loading}
                successText={statusText.success}
                errorText={statusText.error}
                onDismiss={() => setStatus('idle')}
            />
            <Sidebar />

            <div className="mx-auto max-w-6xl px-6 py-16">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <h1 className="text-4xl font-extrabold tracking-tight">Accounting</h1>
                        <p className="mt-1 text-sm italic text-gray-500">
                            Multi-item receipt intake, VAT tracking, and disbursement vouchers.
                        </p>
                    </div>
                    <div className="inline-flex rounded-lg border border-slate-200 p-1 text-sm">
                        {(['receipts', 'disbursements'] as const).map((key) => (
                            <button
                                key={key}
                                type="button"
                                onClick={() => setTab(key)}
                                className={`rounded-md px-3.5 py-1.5 font-medium capitalize transition ${tab === key
                                        ? 'bg-black text-white'
                                        : 'text-slate-600 hover:text-black'
                                    }`}
                            >
                                {key}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="mt-6 grid gap-4 sm:grid-cols-3">
                    <div className="rounded-xl border border-slate-200 p-4">
                        <p className="text-xs font-medium text-gray-700">TOTAL BILLED</p>
                        <p className="mt-1 font-mono text-3xl tabular-nums">
                            {fmt(summary.total_billed)}
                        </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 p-4">
                        <p className="text-xs font-medium text-gray-700">TOTAL PAID</p>
                        <p className="mt-1 font-mono text-3xl tabular-nums text-emerald-700">
                            {fmt(summary.total_paid)}
                        </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 p-4">
                        <p className="text-xs font-medium text-gray-700">ACCOUNTS PAYABLE</p>
                        <p className="mt-1 font-mono text-3xl tabular-nums text-red-700">
                            {fmt(summary.accounts_payable)}
                        </p>
                    </div>
                </div>

                {tab === 'receipts' && (
                    <div className="mt-6 space-y-6">
                        <form
                            onSubmit={handleSaveReceipt}
                            className="grid gap-3 rounded-xl border border-slate-200 p-4 sm:grid-cols-4"
                        >
                            <input
                                type="text"
                                value={receiptForm.receipt_number}
                                onChange={(e) =>
                                    setReceiptForm({ ...receiptForm, receipt_number: e.target.value })
                                }
                                placeholder="OR / Invoice #"
                                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                required
                            />
                            <select
                                value={receiptForm.supplier_id}
                                onChange={(e) =>
                                    setReceiptForm({
                                        ...receiptForm,
                                        supplier_id: Number(e.target.value),
                                    })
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
                                value={receiptForm.purchase_order_id}
                                onChange={(e) =>
                                    setReceiptForm({
                                        ...receiptForm,
                                        purchase_order_id: Number(e.target.value),
                                    })
                                }
                                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                            >
                                <option value={0}>Link PO (optional)</option>
                                {orders.map((po) => (
                                    <option key={po.id} value={po.id}>
                                        {po.po_number} — {po.item_name}
                                    </option>
                                ))}
                            </select>
                            <select
                                value={receiptForm.department_id}
                                onChange={(e) =>
                                    setReceiptForm({
                                        ...receiptForm,
                                        department_id: Number(e.target.value),
                                    })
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

                            <div className="space-y-2 border-t border-slate-200 pt-3 sm:col-span-4">
                                <div className="flex items-center justify-between">
                                    <p className="text-xs font-semibold uppercase text-slate-500">
                                        Receipt Items
                                    </p>
                                    <button
                                        type="button"
                                        onClick={addLineItem}
                                        className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium hover:bg-slate-50"
                                    >
                                        + Add Item
                                    </button>
                                </div>

                                {lineItems.map((item, idx) => (
                                    <div key={idx} className="grid gap-2 sm:grid-cols-12">
                                        <input
                                            type="text"
                                            value={item.description}
                                            onChange={(e) =>
                                                updateLineItem(idx, 'description', e.target.value)
                                            }
                                            placeholder="Item description"
                                            className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-5"
                                            required
                                        />
                                        <input
                                            type="number"
                                            min={0.01}
                                            step="0.01"
                                            value={item.quantity}
                                            onChange={(e) =>
                                                updateLineItem(idx, 'quantity', Number(e.target.value))
                                            }
                                            placeholder="Qty"
                                            className="rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm sm:col-span-2"
                                            required
                                        />
                                        <input
                                            type="number"
                                            min={0}
                                            step="0.01"
                                            value={item.unit_price}
                                            onChange={(e) =>
                                                updateLineItem(idx, 'unit_price', Number(e.target.value))
                                            }
                                            placeholder="Unit price"
                                            className="rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm sm:col-span-3"
                                            required
                                        />
                                        <div className="flex items-center justify-between gap-2 sm:col-span-2">
                                            <span className="font-mono text-xs text-slate-600">
                                                {fmt(Number(item.quantity) * Number(item.unit_price))}
                                            </span>
                                            {lineItems.length > 1 && (
                                                <button
                                                    type="button"
                                                    onClick={() => removeLineItem(idx)}
                                                    className="text-xs text-red-600 hover:underline"
                                                >
                                                    Remove
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <input
                                type="date"
                                value={receiptForm.receipt_date}
                                onChange={(e) =>
                                    setReceiptForm({ ...receiptForm, receipt_date: e.target.value })
                                }
                                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                required
                            />
                            <label className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs">
                                <input
                                    type="checkbox"
                                    checked={receiptForm.applyVat}
                                    onChange={(e) =>
                                        setReceiptForm({ ...receiptForm, applyVat: e.target.checked })
                                    }
                                />
                                12% VAT ({fmt(computedVat)})
                            </label>
                            <div className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-xs font-mono">
                                <span>Subtotal: {fmt(computedSubtotal)}</span>
                                <span>Total: {fmt(computedTotal)}</span>
                            </div>
                            <button
                                type="submit"
                                className="rounded-lg bg-black px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
                            >
                                + Save Receipt
                            </button>
                        </form>

                        <div className="overflow-x-auto rounded-xl border border-slate-200">
                            <table className="w-full border-collapse text-left text-sm">
                                <thead>
                                    <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                                        <th className="px-4 py-3">Receipt #</th>
                                        <th className="px-4 py-3">PO #</th>
                                        <th className="px-4 py-3">Supplier</th>
                                        <th className="px-4 py-3">Department</th>
                                        <th className="px-4 py-3">Items</th>
                                        <th className="px-4 py-3 text-right">Total</th>
                                        <th className="px-4 py-3 text-right">Balance</th>
                                        <th className="px-4 py-3">Status</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {loading ? (
                                        <tr>
                                            <td colSpan={8} className="px-4 py-8 text-center text-slate-500">
                                                Loading...
                                            </td>
                                        </tr>
                                    ) : receipts.length === 0 ? (
                                        <tr>
                                            <td colSpan={8} className="px-4 py-8 text-center text-slate-500">
                                                No receipts recorded yet.
                                            </td>
                                        </tr>
                                    ) : (
                                        receipts.map((r) => (
                                            <tr key={r.id}>
                                                <td className="px-4 py-3 font-mono text-xs">{r.receipt_number}</td>
                                                <td className="px-4 py-3 font-mono text-xs">
                                                    {r.po_number || '—'}
                                                </td>
                                                <td className="px-4 py-3 font-medium">{r.supplier_name}</td>
                                                <td className="px-4 py-3 text-slate-600">
                                                    {r.department_name || '—'}
                                                </td>
                                                <td className="px-4 py-3 text-xs text-slate-600">
                                                    {r.items?.length
                                                        ? r.items
                                                            .map((it) => `${it.description} (${Number(it.quantity)})`)
                                                            .join(', ')
                                                        : '—'}
                                                </td>
                                                <td className="px-4 py-3 text-right font-mono">
                                                    {fmt(r.total_amount)}
                                                </td>
                                                <td className="px-4 py-3 text-right font-mono">
                                                    {fmt(r.balance_due)}
                                                </td>
                                                <td className="px-4 py-3 text-xs font-medium">{r.status}</td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {tab === 'disbursements' && (
                    <div className="mt-6 space-y-6">
                        <form
                            onSubmit={handleSaveDisbursement}
                            className="grid gap-3 rounded-xl border border-slate-200 p-4 sm:grid-cols-5"
                        >
                            <select
                                value={voucherForm.receipt_id}
                                onChange={(e) =>
                                    setVoucherForm({
                                        ...voucherForm,
                                        receipt_id: Number(e.target.value),
                                    })
                                }
                                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                required
                            >
                                <option value={0}>Select open receipt</option>
                                {receipts
                                    .filter((r) => r.status === 'UNPAID' || r.status === 'PARTIAL')
                                    .map((r) => (
                                        <option key={r.id} value={r.id}>
                                            {r.receipt_number} ({fmt(r.balance_due)} due)
                                        </option>
                                    ))}
                            </select>
                            <select
                                value={voucherForm.payment_method}
                                onChange={(e) =>
                                    setVoucherForm({
                                        ...voucherForm,
                                        payment_method: e.target
                                            .value as AccountingDisbursement['payment_method'],
                                    })
                                }
                                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                            >
                                <option value="BANK_TRANSFER">Bank Transfer</option>
                                <option value="CASH">Cash</option>
                                <option value="CHECK">Check</option>
                                <option value="GCASH">GCash</option>
                            </select>
                            <input
                                type="number"
                                min={0.01}
                                step="0.01"
                                value={voucherForm.amount}
                                onChange={(e) =>
                                    setVoucherForm({ ...voucherForm, amount: Number(e.target.value) })
                                }
                                placeholder="Amount"
                                className="rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                                required
                            />
                            <input
                                type="text"
                                value={voucherForm.reference_no}
                                onChange={(e) =>
                                    setVoucherForm({ ...voucherForm, reference_no: e.target.value })
                                }
                                placeholder="Ref / Check #"
                                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                            />
                            <button
                                type="submit"
                                className="rounded-lg bg-black px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
                            >
                                + Issue Voucher
                            </button>
                        </form>

                        <div className="overflow-x-auto rounded-xl border border-slate-200">
                            <table className="w-full border-collapse text-left text-sm">
                                <thead>
                                    <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                                        <th className="px-4 py-3">Voucher #</th>
                                        <th className="px-4 py-3">Receipt #</th>
                                        <th className="px-4 py-3">Supplier</th>
                                        <th className="px-4 py-3">Method</th>
                                        <th className="px-4 py-3">Ref #</th>
                                        <th className="px-4 py-3 text-right">Amount</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {disbursements.length === 0 ? (
                                        <tr>
                                            <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                                                No disbursement vouchers yet.
                                            </td>
                                        </tr>
                                    ) : (
                                        disbursements.map((dv) => (
                                            <tr key={dv.id}>
                                                <td className="px-4 py-3 font-mono text-xs">{dv.voucher_number}</td>
                                                <td className="px-4 py-3 font-mono text-xs">{dv.receipt_number}</td>
                                                <td className="px-4 py-3 font-medium">{dv.supplier_name}</td>
                                                <td className="px-4 py-3 text-xs">{dv.payment_method}</td>
                                                <td className="px-4 py-3 font-mono text-xs">
                                                    {dv.reference_no || '—'}
                                                </td>
                                                <td className="px-4 py-3 text-right font-mono">{fmt(dv.amount)}</td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}