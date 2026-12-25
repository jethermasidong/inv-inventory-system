import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { loginRequest } from '../api/auth.api';
import { setToken } from '../api/http';
import type { AuthUser } from '../types/auth.types';

interface LoginPageProps {
  onSuccess?: (user: AuthUser) => void;
}

export default function Home({ onSuccess }: LoginPageProps) {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await loginRequest({ email, password });
      setToken(res.token);
      setPassword('');
      onSuccess?.(res.user);
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-gray-50 text-gray-900">

      <main className="flex flex-1 items-center justify-center px-8 py-16">
        <div className="relative w-full max-w-sm rounded-xl border border-gray-200 bg-white p-7 sm:p-8">

          <div className="mb-6 flex flex-col items-center text-center">
            <div className="mb-5 flex w-fit items-center justify-center rounded-md border border-gray-300 px-3 py-2">
              <img src="/logo.png" alt="Logo" className="h-5 w-7 object-contain" />
            </div>
            <h1 className="text-xl font-semibold tracking-tight text-gray-950">
              Sign in
            </h1>
            <p className="mt-1 text-xs text-gray-500">
              Inventory, purchasing &amp; accounting management.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="email"
                className="mb-1.5 block text-xs font-medium text-gray-700"
              >
                <span className="text-red-600">*</span>Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  maxLength={64}
                  placeholder="name@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full rounded-lg border border-gray-300 bg-white py-2.5 pr-3 pl-9 text-sm text-gray-900 placeholder:text-gray-400 outline-none transition focus:border-gray-900"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-1.5 block text-xs font-medium text-gray-700"
              >
                <span className="text-red-600">*</span>Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  maxLength={64}
                  placeholder="Enter password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full rounded-lg border border-gray-300 bg-white py-2.5 pr-10 pl-9 text-sm text-gray-900 placeholder:text-gray-400 outline-none transition focus:border-gray-900"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 transition hover:text-gray-700"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="mt-1 w-full rounded-lg bg-gray-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? 'Signing in...' : 'Continue'}
            </button>
          </form>
        </div>
      </main>

      <footer className="border-t border-gray-200 bg-white px-6 py-3 text-center text-[11px] text-gray-400">
        INV Inventory System @2026 - Built for System Demonstration - Developer: Jether Masidong
      </footer>
    </div>
  );
}