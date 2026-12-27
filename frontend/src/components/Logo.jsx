import { Link } from 'react-router-dom';

export default function Logo({ size = 40, compact = false, to = '/' }) {
  return (
    <Link to={to} className="group flex items-center gap-3" aria-label="Veltory home">
      <img
        src="/logo-mark.png"
        alt="Veltory"
        style={{ width: size, height: Math.round(size * 0.85) }}
        className="rounded-xl bg-white/95 p-1.5 shadow-glow transition-transform duration-300 group-hover:scale-105"
      />
      {!compact && (
        <span className="leading-none">
          <span className="block font-display text-[19px] font-bold tracking-tight">Veltory</span>
          <span className="mt-1.5 block text-[9px] font-medium uppercase tracking-[0.2em] muted">
            Intelligent Inventory
          </span>
        </span>
      )}
    </Link>
  );
}
