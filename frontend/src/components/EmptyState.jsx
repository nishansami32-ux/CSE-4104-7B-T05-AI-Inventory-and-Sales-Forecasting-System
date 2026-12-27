import { PackageOpen } from 'lucide-react';

export default function EmptyState({ icon: Icon = PackageOpen, title, subtitle, action }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="grid h-14 w-14 place-items-center rounded-2xl border border-white/10 bg-white/[0.04] text-slate-400">
        <Icon size={22} strokeWidth={1.6} />
      </div>
      <p className="mt-4 font-display text-base font-semibold">{title}</p>
      {subtitle && <p className="mt-1 max-w-sm text-xs leading-relaxed muted">{subtitle}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
