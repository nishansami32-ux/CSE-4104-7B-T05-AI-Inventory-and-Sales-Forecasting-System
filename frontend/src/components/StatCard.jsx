const TONES = {
  indigo: 'text-indigo-300 bg-indigo-500/10 border-indigo-400/20',
  emerald: 'text-emerald-300 bg-emerald-500/10 border-emerald-400/20',
  amber: 'text-amber-300 bg-amber-500/10 border-amber-400/20',
  rose: 'text-rose-300 bg-rose-500/10 border-rose-400/20',
  violet: 'text-violet-300 bg-violet-500/10 border-violet-400/20',
  cyan: 'text-cyan-300 bg-cyan-500/10 border-cyan-400/20',
};

export default function StatCard({ icon: Icon, label, value, hint, tone = 'indigo', delay = 0 }) {
  return (
    <div
      className="card card-hover animate-fade-up p-5"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-[10px] font-semibold uppercase tracking-[0.16em] muted">{label}</p>
          <p className="mt-2 font-display text-[26px] font-bold leading-none tracking-tight">{value}</p>
          {hint && <p className="mt-2 text-[11px] muted">{hint}</p>}
        </div>
        {Icon && (
          <div className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl border ${TONES[tone] || TONES.indigo}`}>
            <Icon size={19} strokeWidth={1.8} />
          </div>
        )}
      </div>
    </div>
  );
}
