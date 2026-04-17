import { useEffect, useState } from 'react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

import { userApi } from '../../api/client';
import StatCard from '../../components/StatCard';
import { inr, toTitle } from '../../lib/format';

export default function UserDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = async () => {
    try {
      const { data: response } = await userApi.dashboard();
      setData(response);
      setError('');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
    const interval = setInterval(loadDashboard, 18000);
    return () => clearInterval(interval);
  }, []);

  if (loading) return <div className="rounded-2xl border border-white/10 bg-white/5 p-6">Loading dashboard...</div>;
  if (error) return <div className="rounded-2xl border border-rose-400/30 bg-rose-500/10 p-6 text-rose-200">{error}</div>;

  return (
    <section className="space-y-5">
      <div className="rounded-2xl border border-sky/20 bg-white/5 p-5">
        <h1 className="text-2xl font-semibold">Worker Dashboard</h1>
        <p className="text-sm text-slate-300">Real-time risk updates are refreshed every 18 seconds.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Risk Score" value={`${data.risk.score}/100`} note="AI Risk Engine" tone="ember" />
        <StatCard title="Active Plan" value={data.active_plan.name} note={`${inr(data.active_plan.premium)} / month`} tone="sky" />
        <StatCard title="Claims" value={data.summary.claims_count} note={`${data.summary.approved_count} approved`} tone="mint" />
        <StatCard title="Total Payout" value={inr(data.summary.total_payout)} note="Capped by plan coverage" tone="sky" />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <div className="rounded-2xl border border-white/10 bg-white/5 p-4 xl:col-span-2">
          <h2 className="text-lg font-semibold">Risk Trend</h2>
          <p className="text-xs text-slate-400">Factors: location variance, working hours, claim frequency, weather disruption.</p>
          <div className="mt-4 h-64">
            <ResponsiveContainer>
              <LineChart data={data.risk_trend.length ? data.risk_trend : [{ label: 'Today', score: data.risk.score }]}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.12)" />
                <XAxis dataKey="label" stroke="#a7bac9" />
                <YAxis domain={[0, 100]} stroke="#a7bac9" />
                <Tooltip />
                <Line type="monotone" dataKey="score" stroke="#6ccff6" strokeWidth={3} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
          <h2 className="text-lg font-semibold">Affordability Analysis</h2>
          <div className="mt-4 space-y-2 text-sm text-slate-300">
            <p>Income: <span className="text-white">{inr(data.summary.income_vs_premium.monthly_income)}</span></p>
            <p>Premium: <span className="text-white">{inr(data.summary.income_vs_premium.premium)}</span></p>
            <p>Status: <span className="rounded bg-white/10 px-2 py-0.5 text-white">{toTitle(data.affordability.status)}</span></p>
            <p className="text-xs text-slate-400">{data.affordability.message}</p>
          </div>

          <h3 className="mt-5 text-sm font-medium">Latest Weather + AQI Signal</h3>
          <div className="mt-2 rounded-xl border border-sky/20 bg-sky/10 p-3 text-sm">
            <p>{data.risk.weather_signal.city} | AQI {data.risk.weather_signal.aqi}</p>
            <p>Rain Probability: {(data.risk.weather_signal.rain_probability * 100).toFixed(0)}%</p>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
        <h2 className="text-lg font-semibold">Recent Claims</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="text-left text-slate-400">
              <tr>
                <th className="pb-2">Type</th>
                <th className="pb-2">Amount</th>
                <th className="pb-2">Status</th>
                <th className="pb-2">Eligible Payout</th>
              </tr>
            </thead>
            <tbody>
              {data.claims.map((claim) => (
                <tr key={claim.id} className="border-t border-white/10">
                  <td className="py-2">{toTitle(claim.incident_type)}</td>
                  <td>{inr(claim.claim_amount)}</td>
                  <td>{toTitle(claim.status)}</td>
                  <td>{inr(claim.eligible_payout_cap)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
