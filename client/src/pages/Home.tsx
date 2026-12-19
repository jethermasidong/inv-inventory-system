import { useState, type FormEvent } from 'react';
import { loginRequest } from '../api/auth.api';
import { setToken } from '../api/http';
import { useNavigate } from 'react-router-dom';

import type { AuthUser } from '../types/auth.types';

interface LoginPageProps {
  onSuccess?: (user: AuthUser) => void;
}

export default function Home({ onSuccess }: LoginPageProps) {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [signedInUser, setSignedInUser] = useState<AuthUser | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await loginRequest({ email, password });
      setToken(res.token);
      setSignedInUser(res.user);
      setPassword('');
      onSuccess?.(res.user);
      navigate('/request-log')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <main className="mx-auto flex w-full max-w-lg flex-1 items-center px-6 py-10">
        <div className="grid w-full gap-10 items-center">

          <section className="space-y-4 lg:col-span-7">
            <div className="rounded-2xl bg-white p-6 sm:p-8 -mt-25">
                <div className="mb-6 flex flex-col items-center text-center">
                    <img
                        src="/logo.png"
                        alt="Logo"
                        className="mx-auto h-15 w-30 object-contain"
                    />
                    <h1 className="text-3xl font-semibold tracking-tight text-black sm:text-4xl">
                        Inventory System
                    </h1>
                    <h1 className="mt-5 text-3xl font-semibold tracking-tight text-gray-600 sm:text-4xl">
                        Sign in
                    </h1>
                    <p className="mt-1 text-sm text-gray-500 italic">
                        Enter your valid credentials below.
                    </p>
                </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="email"
                    className="mb-1.5 block text-xs font-medium text-black"
                  >
                    Email
                  </label>
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="name@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-slate-900"
                  />
                </div>

                <div>
                  <label
                    htmlFor="password"
                    className="mb-1.5 block text-xs font-medium text-black"
                  >
                    Password
                  </label>
                  <input
                    id="password"
                    type="password"
                    autoComplete="current-password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-slate-900"
                  />
                </div>

                {error && (
                  <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                    {error}
                  </div>
                )}

                {signedInUser && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800">
                    Authenticated as {signedInUser.email} ({signedInUser.role}).
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? 'Signing in...' : 'Log In'}
                </button>
              </form>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}