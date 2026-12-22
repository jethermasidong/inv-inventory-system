import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { api } from '../api/http';
import { Sidebar } from '../components/Sidebar';
import type { MasterlistItem } from '../data/masterlist';
import type { CategoryOption } from '../data/categories';
import { StatusIndicator, type AsyncStatus } from '../components/Loading';

const EMPTY_FORM = {
  item_name: '',
  category_id: 1,
  unit: 'pcs',
  price: 0,
  quantity: 0,
  reorder_level: 10,
};

export function MasterlistPage() {
  const [items, setItems] = useState<MasterlistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [categories, setCategories] = useState<CategoryOption[]>([]);

  const [status, setStatus] = useState<AsyncStatus>('idle');
  const [statusMessage, setStatusMessage] = useState({
    loading: 'Saving...',
    success: 'Saved',
    error: 'Failed',
  });

  async function loadMasterlist() {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get<
        MasterlistItem[] | { items: MasterlistItem[]; data?: MasterlistItem[] }
      >('/masterlist');
      const rows = Array.isArray(data)
        ? data
        : (data.data ?? data.items ?? []);
      setItems(rows);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load items');
    } finally {
      setLoading(false);
    }
  }

  async function loadCategories() {
    try {
      const { data } = await api.get<
        CategoryOption[] | { data?: CategoryOption[]; categories?: CategoryOption[] }
      >("/categories");

      const rows = Array.isArray(data)
        ? data
        : (data.data ?? data.categories ?? []);

      setCategories(rows);
      if (rows.length > 0) {
        setForm((prev) => ({
          ...prev,
          category_id: rows.some((c) => c.id === prev.category_id)
            ? prev.category_id
            : rows[0].id,
        }));
      }
    } catch {
      setCategories([]);
    }
  }

  useEffect(() => {
    void loadMasterlist();
    void loadCategories();
  }, []);

  const visibleItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (lowStockOnly && item.quantity > item.reorder_level) return false;
      if (!q) return true;
      return (
        item.item_name.toLowerCase().includes(q) ||
        (item.sku ?? '').toLowerCase().includes(q) ||
        (item.category_name ?? '').toLowerCase().includes(q)
      );
    });
  }, [items, search, lowStockOnly]);

  const lowStockCount = useMemo(
    () => items.filter((item) => item.quantity <= item.reorder_level).length,
    [items]
  );

  async function handleAddItem(e: FormEvent) {
    e.preventDefault();
    setFormError('');
    setStatusMessage({
      loading: 'Adding Item...',
      success: 'Item Added',
      error: 'Failed to add item',
    });
    setStatus('loading');

    const categoryId = Number(form.category_id);
    if (!Number.isInteger(categoryId) || categoryId <= 0) {
      setFormError('Please select a valid category.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        category_id: categoryId,
        price: Number(form.price),
        quantity: Number(form.quantity),
        reorder_level: Number(form.reorder_level),
      };
      const { data } = await api.post<
        MasterlistItem | { item: MasterlistItem; data?: MasterlistItem }
      >('/masterlist', payload);

      const created: MasterlistItem =
        typeof data === 'object' && data !== null
          ? ('data' in data && data.data
            ? data.data
            : 'item' in data && data.item
              ? data.item
              : (data as MasterlistItem))
          : (data as MasterlistItem);

      setItems((prev) => [created, ...prev]);
      setForm({
        ...EMPTY_FORM,
        category_id: categories[0]?.id ?? 1,
      });
      setShowModal(false);
      setStatus('success');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to save item';
      setError(message);
      setStatusMessage((prev) => ({ ...prev, error: message }));
      setStatus('error');
    } finally {
      setSaving(false);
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
            <h1 className="text-4xl font-extrabold tracking-tight">
              Stocks Masterlist
            </h1>
            <p className="mt-1 text-sm text-gray-500 italic">
              Inventory items, unit pricing, and reorder thresholds.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setFormError('');
              setShowModal(true);
            }}
            className="rounded-lg bg-black px-4 py-2.5 text-sm font-medium text-white transition hover:bg-white hover:text-black border border-black"
          >
            + Add Item
          </button>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-medium text-gray-700">TOTAL ITEMS</p>
            <p className="mt-1 font-mono text-4xl tabular-nums">
              {items.length}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-medium text-gray-700">LOW STOCKS</p>
            <p className="mt-1 font-mono text-4xl tabular-nums text-red-700">
              {lowStockCount}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-medium text-gray-700">STOCK VALUE</p>
            <p className="mt-1 font-mono text-4xl tabular-nums">
              ₱
              {items
                .reduce(
                  (sum, item) =>
                    sum + Number(item.price) * Number(item.quantity),
                  0
                )
                .toLocaleString('en-PH', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, SKU, or category..."
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-slate-900 sm:max-w-sm"
          />
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={lowStockOnly}
              onChange={(e) => setLowStockOnly(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300"
            />
            Low stock only
          </label>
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
                  <th className="px-4 py-3">SKU / ID</th>
                  <th className="px-4 py-3">Item Name</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3 text-right">Unit Price</th>
                  <th className="px-4 py-3 text-right">Stock</th>
                  <th className="px-4 py-3 text-right">Reorder</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-4 py-10 text-center text-slate-500"
                    >
                      Loading...
                    </td>
                  </tr>
                ) : visibleItems.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-4 py-10 text-center text-slate-500"
                    >
                      No items found.
                    </td>
                  </tr>
                ) : (
                  visibleItems.map((item) => {
                    const isLow = item.quantity <= item.reorder_level;
                    return (
                      <tr key={item.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-mono text-xs text-slate-500">
                          {item.sku || `#${item.id}`}
                        </td>
                        <td className="px-4 py-3 font-medium">
                          {item.item_name}
                        </td>
                        <td className="px-4 py-3 text-slate-600">
                          {item.category_name ?? `#${item.category_id}`}
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums">
                          ₱{Number(item.price).toFixed(2)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums font-medium">
                          {item.quantity}{' '}
                          <span className="font-sans text-xs font-normal text-slate-500">
                            {item.unit}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-500">
                          {item.reorder_level}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${isLow
                              ? 'border-amber-200 bg-amber-50 text-amber-700'
                              : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                              }`}
                          >
                            {isLow ? 'Low Stock' : 'In Stock'}
                          </span>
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
              <h2 className="text-lg font-semibold">Add Item</h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="text-sm text-slate-400 hover:text-slate-600"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddItem} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Category
                  </label>
                  <select
                    value={form.category_id}
                    onChange={(e) =>
                      setForm({ ...form, category_id: Number(e.target.value) })
                    }
                    disabled={categories.length === 0}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-slate-900 disabled:bg-slate-100"
                  >
                    {categories.length === 0 ? (
                      <option value={form.category_id}>
                        No categories loaded (#{form.category_id})
                      </option>
                    ) : (
                      categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name ?? cat.category_name ?? `Category #${cat.id}`}
                        </option>
                      ))
                    )}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Item Name
                </label>
                <input
                  type="text"
                  required
                  value={form.item_name}
                  onChange={(e) =>
                    setForm({ ...form, item_name: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Unit
                  </label>
                  <input
                    type="text"
                    required
                    value={form.unit}
                    onChange={(e) => setForm({ ...form, unit: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Unit Price
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    required
                    value={form.price}
                    onChange={(e) =>
                      setForm({ ...form, price: Number(e.target.value) })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums outline-none focus:border-slate-900"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Quantity
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={form.quantity}
                    onChange={(e) =>
                      setForm({ ...form, quantity: Number(e.target.value) })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums outline-none focus:border-slate-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Reorder Level
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={form.reorder_level}
                    onChange={(e) =>
                      setForm({ ...form, reorder_level: Number(e.target.value) })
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
                  disabled={saving}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}