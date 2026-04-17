import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    city: 'Delhi',
    monthly_income: 30000,
    working_hours_per_day: 10,
    location_variance: 22,
    active_plan: 'basic',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await register(form);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-ink via-tide to-[#051621] px-4">
      <form onSubmit={onSubmit} className="w-full max-w-xl rounded-2xl border border-sky/20 bg-[#08253a]/90 p-6 shadow-glow">
        <h1 className="text-2xl font-semibold text-white">Create Worker Account</h1>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {[
            ['name', 'Name'],
            ['email', 'Email'],
            ['password', 'Password'],
            ['city', 'City'],
          ].map(([key, label]) => (
            <label key={key} className="block text-sm text-slate-200">
              {label}
              <input
                type={key === 'password' ? 'password' : 'text'}
                className="mt-1 w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-white outline-none focus:border-sky/60"
                value={form[key]}
                onChange={(e) => setForm((prev) => ({ ...prev, [key]: e.target.value }))}
                required
              />
            </label>
          ))}

          <label className="block text-sm text-slate-200">
            Monthly Income (Rs)
            <input
              type="number"
              className="mt-1 w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-white outline-none focus:border-sky/60"
              value={form.monthly_income}
              onChange={(e) => setForm((prev) => ({ ...prev, monthly_income: Number(e.target.value) }))}
              required
            />
          </label>

          <label className="block text-sm text-slate-200">
            Working Hours / Day
            <input
              type="number"
              className="mt-1 w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-white outline-none focus:border-sky/60"
              value={form.working_hours_per_day}
              onChange={(e) => setForm((prev) => ({ ...prev, working_hours_per_day: Number(e.target.value) }))}
              required
            />
          </label>

          <label className="block text-sm text-slate-200">
            Location Variance (0-100)
            <input
              type="number"
              className="mt-1 w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-white outline-none focus:border-sky/60"
              value={form.location_variance}
              onChange={(e) => setForm((prev) => ({ ...prev, location_variance: Number(e.target.value) }))}
              required
            />
          </label>

          <label className="block text-sm text-slate-200">
            Plan
            <select
              className="mt-1 w-full rounded-lg border border-white/10 bg-[#0c2b41] px-3 py-2 text-white outline-none focus:border-sky/60"
              value={form.active_plan}
              onChange={(e) => setForm((prev) => ({ ...prev, active_plan: e.target.value }))}
            >
              <option value="basic">Basic - Rs99</option>
              <option value="pro">Pro - Rs299</option>
            </select>
          </label>
        </div>

        {error ? <p className="mt-3 text-sm text-rose-300">{error}</p> : null}

        <button
          type="submit"
          disabled={loading}
          className="mt-5 w-full rounded-lg bg-mint px-4 py-2 font-semibold text-ink transition hover:brightness-110 disabled:opacity-70"
        >
          {loading ? 'Creating account...' : 'Register'}
        </button>

        <p className="mt-4 text-sm text-slate-300">
          Already have an account? <Link className="text-sky hover:underline" to="/login">Sign in</Link>
        </p>
      </form>
    </div>
  );
}
