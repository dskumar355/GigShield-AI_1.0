import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(form.email, form.password);
      navigate(user.role === 'admin' ? '/admin' : '/dashboard');
    } catch (err) {
      if (!err.response) {
        setError('Cannot reach backend API. Check server status and CORS/API URL config.');
      } else {
        setError(err.response?.data?.error || 'Unable to login.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-ink via-tide to-[#051621] px-4">
      <form onSubmit={onSubmit} className="w-full max-w-md rounded-2xl border border-sky/20 bg-[#08253a]/90 p-6 shadow-glow">
        <h1 className="text-2xl font-semibold text-white">GigShield AI</h1>
        <p className="mt-1 text-sm text-slate-300">AI-powered insurance for gig workers</p>

        <div className="mt-5 space-y-4">
          <label className="block text-sm text-slate-200">
            Email
            <input
              className="mt-1 w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-white outline-none focus:border-sky/60"
              value={form.email}
              onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
              required
            />
          </label>

          <label className="block text-sm text-slate-200">
            Password
            <input
              type="password"
              className="mt-1 w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-white outline-none focus:border-sky/60"
              value={form.password}
              onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
              required
            />
          </label>
        </div>

        {error ? <p className="mt-3 text-sm text-rose-300">{error}</p> : null}

        <button
          type="submit"
          disabled={loading}
          className="mt-5 w-full rounded-lg bg-mint px-4 py-2 font-semibold text-ink transition hover:brightness-110 disabled:opacity-70"
        >
          {loading ? 'Signing in...' : 'Sign In'}
        </button>

        <p className="mt-4 text-sm text-slate-300">
          New worker? <Link className="text-sky hover:underline" to="/register">Create account</Link>
        </p>
        <p className="mt-2 text-xs text-slate-400">Demo admin: admin@gigshield.ai / Admin@123</p>
      </form>
    </div>
  );
}
