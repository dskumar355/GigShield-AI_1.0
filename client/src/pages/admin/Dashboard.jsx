import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

import { adminApi } from '../../api/client';
import StatCard from '../../components/StatCard';
import { pct } from '../../lib/format';

export default function AdminDashboard() {
  const [analytics, setAnalytics] = useState(null);

  const load = async () => {
    const { data } = await adminApi.analytics();
    setAnalytics(data);
  };

  useEffect(() => {
    load();
  }, []);

  if (!analytics) return <div className="rounded-2xl border border-white/10 bg-white/5 p-6">Loading analytics...</div>;

  return (
    <section className="space-y-5">
      <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
        <h1 className="text-2xl font-semibold">Admin Analytics</h1>
        <p className="text-sm text-slate-300">Platform-wide risk and fraud metrics.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Total Claims" value={analytics.summary.total_claims} note="All workers" tone="sky" />
        <StatCard title="Fraud %" value={pct(analytics.summary.fraud_percentage)} note="Flagged / Total" tone="ember" />
        <StatCard title="Avg Risk" value={analytics.summary.average_risk} note="0-100 scale" tone="mint" />
        <StatCard title="Workers" value={analytics.summary.workers_count} note="Active users" tone="sky" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
          <h2 className="text-lg font-semibold">Claims Timeline</h2>
          <div className="mt-4 h-64">
            <ResponsiveContainer>
              <BarChart data={analytics.claims_timeline}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.12)" />
                <XAxis dataKey="day" stroke="#a7bac9" />
                <YAxis stroke="#a7bac9" />
                <Tooltip />
                <Bar dataKey="claims" fill="#6ccff6" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
          <h2 className="text-lg font-semibold">Claim Status Split</h2>
          <div className="mt-4 h-64">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={analytics.claims_by_status} dataKey="count" nameKey="status" outerRadius={96} fill="#40e0a6" label />
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </section>
  );
}
