import { useEffect, useState } from 'react';

import { claimsApi } from '../../api/client';
import { inr, toTitle } from '../../lib/format';

const initialForm = {
  incident_type: 'accident',
  claim_amount: 1000,
  description: '',
  location_mismatch_km: 8,
  evidence_url: '',
};

export default function UserClaims() {
  const [form, setForm] = useState(initialForm);
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');

  const loadClaims = async () => {
    const { data } = await claimsApi.list();
    setClaims(data.claims);
    setLoading(false);
  };

  useEffect(() => {
    loadClaims();
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setMessage('');

    try {
      const { data } = await claimsApi.submit(form);
      setMessage(data.fraud_result.is_suspicious
        ? 'Claim submitted and flagged for admin review.'
        : 'Claim submitted successfully.');
      setForm(initialForm);
      await loadClaims();
    } catch (err) {
      setMessage(err.response?.data?.error || 'Failed to submit claim.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="space-y-5">
      <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
        <h1 className="text-2xl font-semibold">Claims Center</h1>
        <p className="text-sm text-slate-300">Auto fraud-check and coverage cap payout are applied instantly.</p>
      </div>

      <form onSubmit={submit} className="grid gap-4 rounded-2xl border border-white/10 bg-white/5 p-4 md:grid-cols-2">
        <label className="text-sm">Incident Type
          <select
            className="mt-1 w-full rounded-lg border border-white/10 bg-[#0c2b41] px-3 py-2"
            value={form.incident_type}
            onChange={(e) => setForm((prev) => ({ ...prev, incident_type: e.target.value }))}
          >
            <option value="accident">Accident</option>
            <option value="device_damage">Device Damage</option>
            <option value="medical">Medical</option>
            <option value="weather_disruption">Weather Disruption</option>
            <option value="theft">Theft</option>
          </select>
        </label>

        <label className="text-sm">Claim Amount (Rs)
          <input
            type="number"
            className="mt-1 w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2"
            value={form.claim_amount}
            onChange={(e) => setForm((prev) => ({ ...prev, claim_amount: Number(e.target.value) }))}
            required
          />
        </label>

        <label className="text-sm">Location Mismatch (km)
          <input
            type="number"
            className="mt-1 w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2"
            value={form.location_mismatch_km}
            onChange={(e) => setForm((prev) => ({ ...prev, location_mismatch_km: Number(e.target.value) }))}
          />
        </label>

        <label className="text-sm">Evidence URL
          <input
            className="mt-1 w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2"
            value={form.evidence_url}
            onChange={(e) => setForm((prev) => ({ ...prev, evidence_url: e.target.value }))}
            placeholder="https://..."
          />
        </label>

        <label className="text-sm md:col-span-2">Description
          <textarea
            className="mt-1 w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2"
            rows={3}
            value={form.description}
            onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
            required
          />
        </label>

        <button className="rounded-lg bg-mint px-4 py-2 font-semibold text-ink md:col-span-2" disabled={submitting}>
          {submitting ? 'Submitting...' : 'Submit Claim'}
        </button>
        {message ? <p className="text-sm md:col-span-2">{message}</p> : null}
      </form>

      <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
        <h2 className="text-lg font-semibold">Claims History</h2>
        {loading ? <p className="mt-3 text-slate-300">Loading claims...</p> : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="text-left text-slate-400">
                <tr>
                  <th className="pb-2">Date</th>
                  <th className="pb-2">Type</th>
                  <th className="pb-2">Amount</th>
                  <th className="pb-2">Status</th>
                  <th className="pb-2">Payout</th>
                  <th className="pb-2">Fraud Confidence</th>
                </tr>
              </thead>
              <tbody>
                {claims.map((claim) => (
                  <tr key={claim.id} className="border-t border-white/10">
                    <td className="py-2">{new Date(claim.created_at).toLocaleDateString()}</td>
                    <td>{toTitle(claim.incident_type)}</td>
                    <td>{inr(claim.claim_amount)}</td>
                    <td>{toTitle(claim.status)}</td>
                    <td>{inr(claim.payout_amount)}</td>
                    <td>{((claim.fraud_result?.confidence || 0) * 100).toFixed(0)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
