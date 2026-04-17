export default function StatCard({ title, value, note, tone = 'sky' }) {
  const accent = {
    sky: 'border-sky/40 bg-sky/10',
    mint: 'border-mint/40 bg-mint/10',
    ember: 'border-ember/40 bg-ember/10',
  }[tone];

  return (
    <div className={`rounded-xl border ${accent} p-4`}>
      <p className="text-xs uppercase tracking-wide text-slate-400">{title}</p>
      <p className="mt-2 text-2xl font-semibold text-white">{value}</p>
      {note ? <p className="mt-1 text-xs text-slate-300">{note}</p> : null}
    </div>
  );
}
