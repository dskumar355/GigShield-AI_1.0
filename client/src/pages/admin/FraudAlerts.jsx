import { useEffect, useState } from 'react';

import { fraudApi } from '../../api/client';
import { inr } from '../../lib/format';

export default function FraudAlerts() {
  const [alerts, setAlerts] = useState([]);

  const load = async () => {
    const { data } = await fraudApi.alerts();
    setAlerts(data.alerts);
  };

  useEffect(() => {
    load();
    const timer = setInterval(load, 10000);
    return () => clearInterval(timer);
  }, []);

  return (
    <section className="space-y-5">
      <div className="rounded-2xl border border-ember/40 bg-ember/10 p-4">
        <h1 className="text-2xl font-semibold">Fraud Alerts</h1>
        <p className="text-sm text-slate-200">Hybrid detection: 7+ rules + Isolation Forest anomaly scoring.</p>
      </div>

      <div className="space-y-3">
        {alerts.map((claim) => (
          <article key={claim.id} className="rounded-xl border border-white/10 bg-white/5 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-semibold">{claim.user?.name} | {inr(claim.claim_amount)}</h2>
              <span className="rounded-full bg-ember/30 px-3 py-1 text-xs">Confidence {(claim.fraud_result.confidence * 100).toFixed(0)}%</span>
            </div>
            <p className="mt-1 text-sm text-slate-300">{claim.description}</p>
            <ul className="mt-3 list-disc space-y-1 pl-4 text-sm text-slate-200">
              {(claim.fraud_result.rules_triggered || []).map((rule) => <li key={rule}>{rule}</li>)}
            </ul>
          </article>
        ))}
      </div>
    </section>
  );
}
