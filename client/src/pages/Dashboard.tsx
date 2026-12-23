import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { accountingApi } from '../api/accounting.api';
import { api } from '../api/http';
import { purchaseManagementApi } from '../api/purchasemanagement.api';
import { Sidebar } from '../components/Sidebar';
import { SummaryCard, type StatStripItem } from '../components/SummaryCard';
import { StatusIndicator, type AsyncStatus } from '../components/Loading';
import type { AccountingSummary } from '../data/accounting';
import type { MasterlistItem } from '../data/masterlist';
import type { PurchaseOrder, PurchaseRequest } from '../data/purchasemanagement';
import { fmt } from '../components/FMT';
import { RefreshCcw } from 'lucide-react';

function unwrapList<T>(raw: T[] | { items?: T[]; data?: T[] }): T[] {
    return Array.isArray(raw) ? raw : (raw.data ?? raw.items ?? []);
}

function getReorderThreshold(item: MasterlistItem): number {
    const raw = item as MasterlistItem & {
        reorder_level?: number | string | null;
        min_quantity?: number | string | null;
        reorder_point?: number | string | null;
    };
    const threshold = raw.reorder_level ?? raw.min_quantity ?? raw.reorder_point ?? 0;
    return Number(threshold || 0);
}

export function DashboardPage() {
    const [loading, setLoading] = useState(true);
    const [status, setStatus] = useState<AsyncStatus>('idle');
    const [errorMessage, setErrorMessage] = useState('Failed to load dashboard');

    const [masterlist, setMasterlist] = useState<MasterlistItem[]>([]);
    const [requests, setRequests] = useState<PurchaseRequest[]>([]);
    const [orders, setOrders] = useState<PurchaseOrder[]>([]);
    const [accountingSummary, setAccountingSummary] = useState<AccountingSummary>({
        total_billed: 0,
        total_paid: 0,
        accounts_payable: 0,
        open_receipts_count: 0,
    });

    async function loadDashboard() {
        setLoading(true);
        setStatus('loading');
        try {
            const [masterRes, nextRequests, nextOrders, nextAccounting] =
                await Promise.all([
                    api.get<MasterlistItem[] | { items?: MasterlistItem[]; data?: MasterlistItem[] }>(
                        '/masterlist'
                    ),
                    purchaseManagementApi.listRequests(),
                    purchaseManagementApi.listOrders(),
                    accountingApi.getSummary(),
                ]);

            setMasterlist(unwrapList(masterRes.data));
            setRequests(nextRequests);
            setOrders(nextOrders);
            setAccountingSummary(nextAccounting);
            setStatus('idle');
        } catch (err) {
            setErrorMessage(
                err instanceof Error ? err.message : 'Failed to load dashboard metrics'
            );
            setStatus('error');
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        void loadDashboard();
    }, []);

    const metrics = useMemo(() => {
        const lowStockItems = masterlist.filter((item) => {
            const qty = Number(item.quantity ?? 0);
            const threshold = getReorderThreshold(item);
            return threshold > 0 ? qty <= threshold : qty <= 0;
        });

        const totalStockValue = masterlist.reduce(
            (sum, item) => sum + Number(item.price ?? 0) * Number(item.quantity ?? 0),
            0
        );

        const pendingRequestsCount = requests.filter(
            (r) => r.status === 'PENDING'
        ).length;

        const convertedRequestsCount = requests.filter(
            (r) => r.status === 'CONVERTED'
        ).length;

        const purchaseOrdersCount = orders.filter(
            (o) => o.status !== 'CANCELLED'
        ).length;

        return {
            lowStockCount: lowStockItems.length,
            totalStockValue,
            pendingRequestsCount,
            convertedRequestsCount,
            purchaseOrdersCount,
            accountsPayable: Number(accountingSummary.accounts_payable ?? 0),
            lowStockItems,
        };
    }, [masterlist, requests, orders, accountingSummary]);

    const inventoryStats: StatStripItem[] = [
        {
            label: 'Total low stocks item',
            value: loading ? '—' : metrics.lowStockCount,
            subtext: `${masterlist.length} active SKUs in masterlist`,
            valueClassName: metrics.lowStockCount > 0 ? 'text-red-700' : 'text-slate-950',
        },
        {
            label: 'Total stocks value',
            value: loading ? '—' : fmt(metrics.totalStockValue),
            subtext: 'Current on-hand valuation',
        },
        {
            label: 'Total accounts payable',
            value: loading ? '—' : fmt(metrics.accountsPayable),
            subtext: `${accountingSummary.open_receipts_count} open receipts`,
            valueClassName:
                metrics.accountsPayable > 0 ? 'text-red-700' : 'text-emerald-700',
        },
    ];

    const procurementStats: StatStripItem[] = [
        {
            label: 'Total requests pending',
            value: loading ? '—' : metrics.pendingRequestsCount,
            subtext: 'Awaiting approval or PO conversion',
            valueClassName:
                metrics.pendingRequestsCount > 0 ? 'text-amber-700' : 'text-slate-950',
        },
        {
            label: 'Total request converted',
            value: loading ? '—' : metrics.convertedRequestsCount,
            subtext: `${requests.length} total purchase requests`,
            valueClassName: 'text-emerald-700',
        },
        {
            label: 'Total purchase ordered',
            value: loading ? '—' : metrics.purchaseOrdersCount,
            subtext: 'Excludes cancelled POs',
        },
    ];

    return (
        <div className="min-h-screen bg-white pl-16 text-black">
            <StatusIndicator
                status={status}
                loadingText="Syncing dashboard..."
                successText="Dashboard updated"
                errorText={errorMessage}
                onDismiss={() => setStatus('idle')}
            />
            <Sidebar />

            <div className="mx-auto max-w-6xl px-6 py-16">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <h1 className="text-4xl font-extrabold tracking-tight">INV Dashboard</h1>
                        <p className="mt-1 text-sm italic text-gray-500">
                            Inventory health, procurement pipeline, and payables snapshot.
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => void loadDashboard()}
                            className="rounded-lg border border-gray-300 px-3.5 py-2 text-sm font-medium text-gray-700 hover:border-gray-900"
                        >
                            <RefreshCcw className="h-5 w-5" strokeWidth={1.75} />
                        </button>
                    </div>
                </div>

                <section className="mt-8 space-y-4">
                    <div className="flex items-center justify-between">
                        <h2 className="text-xl tracking-wider text-gray-800 uppercase">
                            Overview
                        </h2>
                        <Link
                            to="/accounting"
                            className="text-xs font-medium text-gray-600 hover:text-black"
                        >
                            Open Accounting →
                        </Link>
                    </div>
                    <SummaryCard items={inventoryStats} />
                </section>

                <section className="mt-8 space-y-4">
                    <div className="flex items-center justify-between">
                        <h2 className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
                        </h2>
                        <Link
                            to="/purchase-management"
                            className="text-xs font-medium text-gray-600 hover:text-black"
                        >
                            Open Purchase Management →
                        </Link>
                    </div>
                    <SummaryCard items={procurementStats} />
                </section>

                <section className="mt-10 overflow-x-auto rounded-xl border border-slate-200">
                    <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-3">
                        <h2 className="text-xs font-semibold tracking-wider text-slate-600 uppercase">
                            Low Stock Watchlist
                        </h2>
                        <Link
                            to="/masterlist"
                            className="text-xs font-medium text-slate-600 hover:text-black"
                        >
                            View Masterlist →
                        </Link>
                    </div>
                    <table className="w-full border-collapse text-left text-sm">
                        <thead>
                            <tr className="border-b border-slate-200 text-xs text-slate-500 uppercase">
                                <th className="px-4 py-3">Item</th>
                                <th className="px-4 py-3 text-right">On Hand</th>
                                <th className="px-4 py-3 text-right">Reorder At</th>
                                <th className="px-4 py-3 text-right">Unit Price</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {loading ? (
                                <tr>
                                    <td colSpan={4} className="px-4 py-8 text-center text-slate-500">
                                        Loading...
                                    </td>
                                </tr>
                            ) : metrics.lowStockItems.length === 0 ? (
                                <tr>
                                    <td colSpan={4} className="px-4 py-8 text-center text-slate-500">
                                        All masterlist items are above reorder thresholds.
                                    </td>
                                </tr>
                            ) : (
                                metrics.lowStockItems.slice(0, 6).map((item) => (
                                    <tr key={item.id}>
                                        <td className="px-4 py-3 font-medium">{item.item_name}</td>
                                        <td className="px-4 py-3 text-right font-mono text-red-700 tabular-nums">
                                            {Number(item.quantity ?? 0)}
                                        </td>
                                        <td className="px-4 py-3 text-right font-mono text-slate-600 tabular-nums">
                                            {getReorderThreshold(item)}
                                        </td>
                                        <td className="px-4 py-3 text-right font-mono tabular-nums">
                                            {fmt(item.price)}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </section>
            </div>
        </div>
    );
}