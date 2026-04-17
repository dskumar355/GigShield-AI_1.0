import { useEffect, useState } from 'react';

import { paymentsApi, userApi } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { inr } from '../../lib/format';

const RAZORPAY_SCRIPT_URL = 'https://checkout.razorpay.com/v1/checkout.js';

function ensureRazorpayScript() {
  if (window.Razorpay) return Promise.resolve();

  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${RAZORPAY_SCRIPT_URL}"]`);
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Failed to load Razorpay SDK')), { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = RAZORPAY_SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load Razorpay SDK'));
    document.body.appendChild(script);
  });
}

export default function UserPlans() {
  const { user } = useAuth();
  const [plans, setPlans] = useState([]);
  const [selected, setSelected] = useState('basic');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [processingPlan, setProcessingPlan] = useState('');

  const load = async () => {
    const [{ data: plansRes }, { data: dashboard }] = await Promise.all([userApi.plans(), userApi.dashboard()]);
    setPlans(plansRes.plans);
    setSelected(dashboard.active_plan.slug);
  };

  useEffect(() => {
    load();
  }, []);

  const save = async (planSlug) => {
    await userApi.updatePlan(planSlug);
    setSelected(planSlug);
    setMessage('Plan updated successfully.');
    setError('');
  };

  const payAndSwitch = async (plan) => {
    try {
      setProcessingPlan(plan.slug);
      setMessage('');
      setError('');

      await ensureRazorpayScript();
      const { data } = await paymentsApi.createOrder(plan.slug);

      if (!window.Razorpay) {
        throw new Error('Razorpay SDK unavailable');
      }

      const razorpay = new window.Razorpay({
        key: data.key_id,
        amount: data.amount,
        currency: data.currency,
        name: 'GigShield AI',
        description: `${plan.name} Plan Premium`,
        order_id: data.order_id,
        prefill: {
          name: user?.name || '',
          email: user?.email || '',
        },
        theme: { color: '#40e0a6' },
        handler: async (response) => {
          const verifyResponse = await paymentsApi.verify({
            ...response,
            plan_slug: plan.slug,
          });
          setSelected(plan.slug);
          setMessage(verifyResponse.data?.message || 'Payment successful and plan updated.');
          setError('');
        },
        modal: {
          ondismiss: () => {
            setMessage('');
          },
        },
      });

      razorpay.on('payment.failed', (evt) => {
        const desc = evt?.error?.description || 'Payment failed.';
        setError(desc);
      });

      razorpay.open();
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Unable to process payment.');
    } finally {
      setProcessingPlan('');
    }
  };

  return (
    <section className="space-y-5">
      <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
        <h1 className="text-2xl font-semibold">Insurance Plans</h1>
        <p className="text-sm text-slate-300">Business model layer with pricing and benefits.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {plans.map((plan) => (
          <article key={plan.slug} className="rounded-2xl border border-white/10 bg-white/5 p-5">
            <p className="text-xs uppercase tracking-wider text-slate-400">{plan.name}</p>
            <h2 className="mt-2 text-3xl font-semibold">{inr(plan.premium)}<span className="text-sm text-slate-300">/month</span></h2>
            <p className="mt-2 text-sm text-slate-300">Coverage limit: {inr(plan.coverage_limit)}</p>
            <ul className="mt-3 space-y-2 text-sm text-slate-200">
              {plan.benefits.map((benefit) => <li key={benefit}>- {benefit}</li>)}
            </ul>
            <button
              type="button"
              onClick={() => save(plan.slug)}
              className={`mt-5 w-full rounded-lg px-4 py-2 font-semibold ${selected === plan.slug ? 'bg-sky text-ink' : 'bg-mint text-ink'}`}
            >
              {selected === plan.slug ? 'Active Plan' : 'Switch to this plan'}
            </button>
            {selected !== plan.slug ? (
              <button
                type="button"
                onClick={() => payAndSwitch(plan)}
                disabled={processingPlan === plan.slug}
                className="mt-3 w-full rounded-lg border border-sky/40 bg-transparent px-4 py-2 font-semibold text-sky transition hover:bg-sky/10 disabled:opacity-70"
              >
                {processingPlan === plan.slug ? 'Opening Razorpay...' : `Pay ${inr(plan.premium)} & Switch`}
              </button>
            ) : null}
          </article>
        ))}
      </div>

      {message ? <p className="text-sm text-mint">{message}</p> : null}
      {error ? <p className="text-sm text-rose-300">{error}</p> : null}
    </section>
  );
}
