import {
  Activity,
  AlertTriangle,
  Archive,
  ArrowRightLeft,
  ArrowUpFromLine,
  ArrowDownToLine,
  Building2,
  CheckCircle2,
  ClipboardList,
  Database,
  Globe,
  PackageCheck,
  PackagePlus,
  Pencil,
  Plug,
  ReceiptText,
  Send,
  Settings2,
  SlidersHorizontal,
  Truck,
  Undo2,
  UserCog,
  UserMinus,
  UserPlus,
} from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import GlassCard from '../components/GlassCard.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { ErrorNote, Loader } from '../components/Loader.jsx';
import { useApi } from '../lib/useApi.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import { dateTime, initials, money } from '../lib/format.js';

const ACTIONS = {
  'sale.created': { label: 'Sale recorded', icon: ReceiptText, tone: 'text-emerald-300 bg-emerald-500/10 border-emerald-400/20' },
  'webhook.sale': { label: 'Online order received', icon: Globe, tone: 'text-cyan-300 bg-cyan-500/10 border-cyan-400/20' },
  'product.created': { label: 'Product added', icon: PackagePlus, tone: 'text-indigo-300 bg-indigo-500/10 border-indigo-400/20' },
  'product.updated': { label: 'Product updated', icon: Pencil, tone: 'text-sky-300 bg-sky-500/10 border-sky-400/20' },
  'product.archived': { label: 'Product archived', icon: Archive, tone: 'text-rose-300 bg-rose-500/10 border-rose-400/20' },
  'stock.in': { label: 'Stock added', icon: ArrowDownToLine, tone: 'text-emerald-300 bg-emerald-500/10 border-emerald-400/20' },
  'stock.out': { label: 'Stock removed', icon: ArrowUpFromLine, tone: 'text-amber-300 bg-amber-500/10 border-amber-400/20' },
  'stock.adjust': { label: 'Stock recounted', icon: SlidersHorizontal, tone: 'text-sky-300 bg-sky-500/10 border-sky-400/20' },
  'stock.damage': { label: 'Damage written off', icon: AlertTriangle, tone: 'text-rose-300 bg-rose-500/10 border-rose-400/20' },
  'stock.return': { label: 'Return accepted', icon: Undo2, tone: 'text-emerald-300 bg-emerald-500/10 border-emerald-400/20' },
  'company.created': { label: 'Workspace created', icon: Building2, tone: 'text-indigo-300 bg-indigo-500/10 border-indigo-400/20' },
  'company.updated': { label: 'Company updated', icon: Settings2, tone: 'text-sky-300 bg-sky-500/10 border-sky-400/20' },
  'staff.created': { label: 'Team member added', icon: UserPlus, tone: 'text-indigo-300 bg-indigo-500/10 border-indigo-400/20' },
  'staff.updated': { label: 'Team member updated', icon: UserCog, tone: 'text-sky-300 bg-sky-500/10 border-sky-400/20' },
  'staff.deactivated': { label: 'Team member deactivated', icon: UserMinus, tone: 'text-rose-300 bg-rose-500/10 border-rose-400/20' },
  'supplier.created': { label: 'Supplier added', icon: Truck, tone: 'text-cyan-300 bg-cyan-500/10 border-cyan-400/20' },
  'transfer.created': { label: 'Transfer created', icon: ArrowRightLeft, tone: 'text-amber-300 bg-amber-500/10 border-amber-400/20' },
  'transfer.completed': { label: 'Transfer completed', icon: CheckCircle2, tone: 'text-emerald-300 bg-emerald-500/10 border-emerald-400/20' },
  'purchase_order.created': { label: 'Purchase order created', icon: ClipboardList, tone: 'text-indigo-300 bg-indigo-500/10 border-indigo-400/20' },
  'purchase_order.received': { label: 'Purchase order received', icon: PackageCheck, tone: 'text-emerald-300 bg-emerald-500/10 border-emerald-400/20' },
  'incident.damage': { label: 'Damage recorded', icon: AlertTriangle, tone: 'text-rose-300 bg-rose-500/10 border-rose-400/20' },
  'incident.return': { label: 'Return recorded', icon: Undo2, tone: 'text-emerald-300 bg-emerald-500/10 border-emerald-400/20' },
  'notification.sent': { label: 'Notification sent', icon: Send, tone: 'text-sky-300 bg-sky-500/10 border-sky-400/20' },
  'integration.created': { label: 'Storefront connected', icon: Plug, tone: 'text-violet-300 bg-violet-500/10 border-violet-400/20' },
  'seed.created': { label: 'Demo data generated', icon: Database, tone: 'text-slate-300 bg-white/5 border-white/10' },
};

function metaSummary(meta = {}, currency = 'BDT') {
  const bits = [];
  if (meta.invoiceNo) bits.push(meta.invoiceNo);
  if (meta.name) bits.push(meta.name);
  if (meta.qty != null) bits.push(`${meta.qty > 0 ? '+' : ''}${meta.qty}`);
  if (meta.delta != null) bits.push(`${meta.delta > 0 ? '+' : ''}${meta.delta}`);
  if (meta.total != null) bits.push(money(meta.total, currency));
  if (meta.channel) bits.push(meta.channel);
  if (meta.role) bits.push(meta.role);
  if (meta.poNo) bits.push(meta.poNo);
  return bits.join(' · ');
}

export default function ActivityPage() {
  const { user } = useAuth();
  const { t } = useI18n();
  const { data, loading, error, reload } = useApi('/ops/activity');
  const currency = user?.currency || 'BDT';

  const items = data?.activity || [];

  return (
    <div className="space-y-5">
      <PageHeader title={t('act.title')} subtitle={t('act.subtitle')} />

      <ErrorNote message={error} onRetry={reload} />

      <GlassCard className="overflow-hidden">
        {loading ? (
          <Loader label={t('common.loading')} />
        ) : items.length === 0 ? (
          <EmptyState icon={Activity} title={t('act.empty')} subtitle={t('act.subtitle')} />
        ) : (
          <div className="relative p-5">
            <div className="absolute bottom-6 left-[38px] top-6 w-px bg-white/10" aria-hidden="true" />
            <div className="space-y-1">
              {items.map((item) => {
                const meta = ACTIONS[item.action] || {
                  label: item.action?.replace(/\./g, ' · '),
                  icon: Activity,
                  tone: 'text-slate-300 bg-white/5 border-white/10',
                };
                const Icon = meta.icon;
                const summary = metaSummary(item.meta, currency);

                return (
                  <div key={item.id} className="relative flex gap-3 rounded-xl px-1 py-2.5 transition hover:bg-white/[0.025]">
                    <span className={`relative z-10 grid h-9 w-9 shrink-0 place-items-center rounded-xl border ${meta.tone}`}>
                      <Icon size={15} />
                    </span>

                    <div className="min-w-0 flex-1 pt-0.5">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <p className="text-xs font-semibold">{meta.label}</p>
                        {summary && <span className="text-[10px] muted">{summary}</span>}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] muted">
                        {item.user_name ? (
                          <>
                            <span
                              className="grid h-4 w-4 place-items-center rounded-full text-[7px] font-bold text-white"
                              style={{ background: item.avatar_color || '#6366f1' }}
                            >
                              {initials(item.user_name)}
                            </span>
                            <span>{t('act.by')} {item.user_name}</span>
                          </>
                        ) : (
                          <span>System</span>
                        )}
                        <span className="text-slate-600">·</span>
                        <span>{dateTime(item.created_at)}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </GlassCard>
    </div>
  );
}
