const TONE_MAP = { ok: 'badge-ok', warn: 'badge-warn', danger: 'badge-danger', info: 'badge-info' };

export default function Badge({ tone = 'info', children, className = '' }) {
  return <span className={`badge ${TONE_MAP[tone] || TONE_MAP.info} ${className}`}>{children}</span>;
}

export function StockBadge({ stock, reorder }) {
  const quantity = Number(stock);
  if (quantity <= 0) return <Badge tone="danger">Out of stock</Badge>;
  if (quantity <= Number(reorder)) return <Badge tone="warn">{quantity} left</Badge>;
  return <Badge tone="ok">{quantity} in stock</Badge>;
}
