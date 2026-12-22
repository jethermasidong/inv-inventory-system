import { useEffect, useState, type FormEvent } from 'react';
import {
  createDepartment,
  fetchDepartments,
  type Department,
} from '../api/departments.api';
import { Sidebar } from '../components/Sidebar';

export function DepartmentsPage() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function loadDepartments() {
    setLoading(true);
    setError('');
    try {
      const items = await fetchDepartments();
      setDepartments(items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load departments');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadDepartments();
  }, []);

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setSubmitting(true);
    setError('');
    try {
      const created = await createDepartment({ name: name.trim() });
      setDepartments((prev) => [...prev, created]);
      setName('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create department');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-white text-black">
      <Sidebar />
      <div className="mx-auto max-w-4xl px-6 py-16">
        <h1 className="text-4xl font-extrabold tracking-tight">Departments</h1>
        <p className="mt-1 text-sm italic text-gray-500">
          Manage departments independently from request logs.
        </p>

        <form onSubmit={handleAdd} className="mt-6 flex gap-3">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Department name"
            required
            className="flex-1 rounded-lg border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-slate-900"
          />
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg border border-black bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-white hover:text-black disabled:opacity-60"
          >
            {submitting ? 'Saving...' : 'Add Department'}
          </button>
        </form>

        {error && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
            {error}
          </div>
        )}

        <div className="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-white">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">Department</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={2} className="px-4 py-8 text-center text-slate-500">
                    Loading departments...
                  </td>
                </tr>
              ) : departments.length === 0 ? (
                <tr>
                  <td colSpan={2} className="px-4 py-8 text-center text-slate-500">
                    No departments found.
                  </td>
                </tr>
              ) : (
                departments.map((dept) => (
                  <tr key={dept.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono text-xs text-slate-500">
                      #{dept.id}
                    </td>
                    <td className="px-4 py-3 font-medium">{dept.name}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}