import { useEffect, useState } from 'react';

import { adminApi, claimsApi } from '../../api/client';
import { inr, toTitle } from '../../lib/format';

export default function ClaimsReview() {
  const [rows, setRows] = useState([]);
  const [notes, setNotes] = useState({});

  const load = async () => {
    const { data } = await adminApi.claims();
    setRows(data.claims);
  };

  useEffect(() => {
    load();
  }, []);

  const review = async (claimId, decision) => {
    await claimsApi.review(claimId, { decision, notes: notes[claimId] || '' });
    await load();
  };

  return (
    <section className="space-y-5">
      <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
        <h1 className="text-2xl font-semibold">Claims Monitor</h1>
        <p className="text-sm text-slate-300">Approve/reject with payout cap automation.</p>
      </div>

      <div className="space-y-3">
        {rows.map((claim) => (
          <article key={claim.id} className="rounded-xl border border-white/10 bg-white/5 p-4">
            <div className="grid gap-3 md:grid-cols-5">
              <div>
                <p className="text-xs text-slate-400">Worker</p>
                <p>{claim.user?.name}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Type</p>
                <p>{toTitle(claim.incident_type)}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Claim Amount</p>
                <p>{inr(claim.claim_amount)}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Eligible Payout</p>
                <p>{inr(claim.eligible_payout_cap)}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Status</p>
                <p>{toTitle(claim.status)}</p>
              </div>
            </div>

            <p className="mt-3 text-sm text-slate-300">{claim.description}</p>
            <p className="mt-1 text-xs text-slate-400">Fraud confidence: {((claim.fraud_result?.confidence || 0) * 100).toFixed(0)}%</p>

            {['submitted', 'flagged'].includes(claim.status) ? (
              <div className="mt-3 grid gap-2 md:grid-cols-[1fr_auto_auto]">
                <input
                  className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm"
                  placeholder="Review notes"
                  value={notes[claim.id] || ''}
                  onChange={(e) => setNotes((prev) => ({ ...prev, [claim.id]: e.target.value }))}
                />
                <button className="rounded-lg bg-mint px-3 py-2 text-sm font-semibold text-ink" onClick={() => review(claim.id, 'approved')}>
                  Approve
                </button>
                <button className="rounded-lg bg-ember px-3 py-2 text-sm font-semibold text-white" onClick={() => review(claim.id, 'rejected')}>
                  Reject
                </button>
              </div>
            ) : null}
          </article>
        ))}
      </div>
    </section>
  );
}
