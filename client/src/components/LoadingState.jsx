export default function LoadingState({ label = 'Loading GigShield AI...' }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-ink text-slate-100">
      <div className="flex items-center gap-3 rounded-2xl border border-sky/20 bg-tide/60 px-6 py-4 shadow-glow">
        <div className="h-3 w-3 animate-pulse rounded-full bg-mint" />
        <p className="text-sm">{label}</p>
      </div>
    </div>
  );
}
