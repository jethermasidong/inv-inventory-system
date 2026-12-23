import { NavLink, useNavigate } from 'react-router-dom';
import {
  ClipboardList,
  Package,
  Building2,
  LogOut,
  ShoppingBag,
  Receipt,
  HomeIcon
} from 'lucide-react';
import { clearToken } from '../api/http';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: HomeIcon },
  { to: '/request-log', label: 'Request Logs', icon: ClipboardList },
  { to: '/masterlist', label: 'Masterlist', icon: Package },
  { to: '/departments', label: 'Departments', icon: Building2 },
  { to: '/purchase-management', label: 'Purchasing', icon: ShoppingBag },
  { to: '/accounting', label: 'Accounting', icon: Receipt }
];

export function Sidebar() {
  const navigate = useNavigate();

  function handleLogout() {
    clearToken?.();
    navigate('/');
  }

  return (
    <aside className="fixed inset-y-0 left-0 z-40 flex w-16 flex-col items-center justify-between py-8 m-3">
      <div className="flex flex-col items-center gap-6">
        <NavLink
          to="/dashboard"
          title="INV Inventory System"
          className="flex h-10 w-10 items-center justify-center rounded-full p-1 transition border border-gray-300"
        >
          <img
            src="/logo.png"
            alt="Logo"
            className="h-10 w-10 object-contain"
          />
        </NavLink>

        <nav className="flex flex-col items-center gap-2">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              title={label}
              aria-label={label}
              className={({ isActive }) =>
                `group relative flex h-10 w-10 items-center justify-center rounded-full transition ${isActive
                  ? 'bg-black text-white'
                  : 'text-black hover:bg-black hover:text-white'
                }`
              }
            >
              <Icon className="h-5 w-5" strokeWidth={1.75} />
              <span className="pointer-events-none absolute left-14 z-50 whitespace-nowrap rounded-md border border-gray-500 bg-gray-100 px-2.5 py-1 text-xs font-medium text-black opacity-0 shadow-sm transition group-hover:opacity-100">
                {label}
              </span>
            </NavLink>
          ))}
        </nav>
      </div>
      <button
        type="button"
        onClick={handleLogout}
        title="Log Out"
        aria-label="Log Out"
        className="group relative flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 transition hover:bg-blue-50 hover:text-blue-600 border border-gray-300"
      >
        <LogOut className="h-5 w-5" strokeWidth={1.75} />
        <span className="pointer-events-none absolute left-14 z-50 whitespace-nowrap rounded-md border border-slate-200 bg-slate-900 px-2.5 py-1 text-xs font-medium text-white opacity-0 shadow-sm transition group-hover:opacity-100">
          Log Out
        </span>
      </button>
    </aside>
  );
}