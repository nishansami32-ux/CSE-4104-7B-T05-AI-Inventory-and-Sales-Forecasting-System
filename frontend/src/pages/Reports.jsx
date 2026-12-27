import { useEffect, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Clock3,
  Download,
  FileText,
  RefreshCw,
  Sparkles,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import GlassCard from '../components/GlassCard.jsx';
import Badge from '../components/Badge.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { ErrorNote, Loader } from '../components/Loader.jsx';
import { api, download } from '../lib/api.js';
import { useApi } from '../lib/useApi.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import { dateShort, money, number } from '../lib/format.js';

const TABS = [
  { key: 'weekly', label: 'rep.weekly', icon: Sparkles },
  { key: 'profit', label: 'rep.profitTitle', icon: TrendingUp },
  { key: 'dead', label: 'rep.deadStock', icon: Clock3 },
  { key: 'expiring', label: 'rep.expiring', icon: Clock3 },
];

export default function Reports() {
  const { user } = useAuth();
  const { t } = useI18n();
  const currency = user?.currency || 'BDT';

  const [tab, setTab] = useState('weekly');
  const [report, setReport] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [notice, setNotice] = useState('');

  const weeklyApi = useApi('/reports/weekly');
  const profitApi = useApi('/reports/profit');
  const deadApi = useApi('/reports/dead-stock');
  const expiringApi = useApi('/reports/expiring');

  useEffect(() => {
    if (weeklyApi.data) setReport(weeklyApi.data.report);
  }, [weeklyApi.data]);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(''), 3200);
    return () => clearTimeout(timer);
  }, [notice]);

  const generate = async () => {
    setGenerating(true);
    try {
      const data = await api.post('/reports/weekly', {});
      setReport(data.report);
      setNotice(t('common.saved'));
    } catch (err) {
      setNotice(err.message);
    } finally {
      setGenerating(false);
    }
  };

  const exportCsv = async (type, filename) => {
    try {
      await download(`/reports/export?type=${type}`, filename);
    } catch (err) {
      setNotice(err.message);
    }
  };

  const payload = report?.payload;
  const summary = payload?.summary;

  return (
    <div className="space-y-5">
      <PageHeader
        title={t('rep.title')}
        subtitle={t('rep.subtitle')}
        actions={
          <button type="button" onClick={generate} disabled={generating} className="btn btn-primary btn-sm">
            {generating ? <RefreshCw size={14} className="animate-spin" /> : <Sparkles size={14} />}
            {generating ? t('rep.generating') : t('rep.generate')}
          </button>
        }
      />

      <ErrorNote message={weeklyApi.error || profitApi.error || deadApi.error} onRetry={() => { weeklyApi.reload(); profitApi.reload(); deadApi.reload(); expiringApi.reload(); }} />

      <div className="flex flex-wrap items-center gap-2">
        {TABS.map((item) => {
          const Icon = item.icon;
          return (
            <button key={item.key} type="button" onClick={() => setTab(item.key)} className={`chip ${tab === item.key ? 'chip-active' : ''}`}>
              <Icon size={13} /> {t(item.label)}
            </button>
          );
        })}

        <div className="ml-auto flex flex-wrap items-center gap-1.5">
          <button type="button" onClick={() => exportCsv('products', 'veltory-products.csv')} className="btn btn-ghost btn-sm">
            <Download size={12} /> {t('rep.exportProducts')}
          </button>
          <button type="button" onClick={() => exportCsv('sales', 'veltory-sales.csv')} className="btn btn-ghost btn-sm">
            <Download size={12} /> {t('rep.exportSales')}
          </button>
          <button type="button" onClick={() => exportCsv('movements', 'veltory-stock-movements.csv')} className="btn btn-ghost btn-sm">
            <Download size={12} /> {t('rep.exportMovements')}
          </button>
        </div>
      </div>

      {tab === 'weekly' && (
        weeklyApi.loading ? (
          <Loader label={t('common.loading')} />
        ) : !report || !payload ? (
          <GlassCard>
            <EmptyState
              icon={FileText}
              title={t('rep.noReport')}
              subtitle={t('rep.noReportSub')}
              action={<button type="button" onClick={generate} disabled={generating} className="btn btn-primary btn-sm"><Sparkles size={14} /> {t('rep.generate')}</button>}
            />
          </GlassCard>
        ) : (
          <div className="space-y-4">
            <GlassCard className="relative overflow-hidden p-5">
              <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-indigo-500/15 blur-3xl" />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="grid h-9 w-9 place-items-center rounded-xl border border-indigo-400/25 bg-indigo-500/15 text-indigo-300">
                    <Sparkles size={16} />
                  </span>
                  <div>
                    <h2 className="section-title">{t('rep.latest')}</h2>
                    <p className="text-[10px] muted">
                      {t('rep.period')}: {dateShort(report.period_start)} → {dateShort(report.period_end)}
                    </p>
                  </div>
                </div>
                <Badge tone="info">{report.kind}</Badge>
              </div>

              <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-indigo-300">{t('rep.narrative')}</p>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">{payload.narrative}</p>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  { label: t('rep.revenue'), value: money(summary?.revenue, currency), icon: TrendingUp },
                  { label: t('rep.profit'), value: money(summary?.profit, currency), icon: Wallet },
                  { label: t('rep.orders'), value: number(summary?.orders), icon: FileText },
                  { label: t('rep.stockValue'), value: money(summary?.stockValue, currency), icon: Sparkles },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.label} className="rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] uppercase tracking-wider muted">{item.label}</span>
                        <Icon size={13} className="text-slate-500" />
                      </div>
                      <p className="mt-1.5 font-display text-lg font-bold">{item.value}</p>
                    </div>
                  );
                })}
              </div>

              {summary?.changePct != null && (
                <p className="mt-3 flex items-center gap-1.5 text-[11px] muted">
                  {summary.changePct >= 0 ? <ArrowUpRight size={13} className="text-emerald-300" /> : <ArrowDownRight size={13} className="text-rose-300" />}
                  <span className={summary.changePct >= 0 ? 'text-emerald-300' : 'text-rose-300'}>
                    {Math.abs(summary.changePct)}%
                  </span>
                  {t('rep.change')} · {summary.units} {t('rep.units')}
                </p>
              )}
            </GlassCard>

            <div className="grid gap-4 xl:grid-cols-2">
              <GlassCard className="overflow-hidden">
                <div className="px-5 pt-5">
                  <h2 className="section-title">{t('rep.restock')}</h2>
                  <p className="mt-0.5 text-[11px] muted">{t('sup.reorderSub')}</p>
                </div>
                {payload.restock?.length ? (
                  <div className="table-wrap mt-3">
                    <table className="data">
                      <thead>
                        <tr>
                          <th>{t('br.product')}</th>
                          <th>{t('common.stock')}</th>
                          <th className="text-right">{t('sup.suggested')}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {payload.restock.map((item) => (
                          <tr key={item.id}>
                            <td className="text-xs font-semibold">{item.name}</td>
                            <td><Badge tone="warn">{item.stock_qty} {item.unit}</Badge></td>
                            <td className="text-right text-xs font-semibold text-cyan-300">+{item.suggested_qty}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <EmptyState title={t('common.noData')} />
                )}
              </GlassCard>

              <GlassCard className="overflow-hidden">
                <div className="px-5 pt-5">
                  <h2 className="section-title">{t('rep.expiring')}</h2>
                  <p className="mt-0.5 text-[11px] muted">{t('rep.discount')}</p>
                </div>
                {payload.expiring?.length ? (
                  <div className="mt-3 divide-y divide-white/5">
                    {payload.expiring.slice(0, 6).map((batch) => (
                      <div key={batch.id} className="flex items-center gap-3 px-5 py-3">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold">{batch.name}</p>
                          <p className="text-[10px] muted">{batch.quantity} units · {String(batch.expiry_date).slice(0, 10)}</p>
                        </div>
                        <Badge tone={batch.days_left <= 3 ? 'danger' : 'warn'}>{batch.days_left}d</Badge>
                        <Badge tone="info">-{batch.suggested_discount}%</Badge>
                      </div>
                    ))}
                  </div>
                ) : (
                  <EmptyState title={t('common.noData')} />
                )}
              </GlassCard>
            </div>

            <GlassCard className="overflow-hidden">
              <div className="px-5 pt-5">
                <h2 className="section-title">{t('rep.topProducts')}</h2>
              </div>
              {payload.topProducts?.length ? (
                <div className="table-wrap mt-3">
                  <table className="data">
                    <thead>
                      <tr>
                        <th>{t('br.product')}</th>
                        <th>{t('rep.units')}</th>
                        <th className="text-right">{t('rep.revenue')}</th>
                        <th className="text-right">{t('rep.profit')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {payload.topProducts.map((product) => (
                        <tr key={product.name}>
                          <td className="text-xs font-semibold">{product.name}</td>
                          <td className="text-xs muted">{product.units}</td>
                          <td className="text-right text-xs">{money(product.revenue, currency)}</td>
                          <td className="text-right text-xs font-semibold text-emerald-300">{money(product.profit, currency)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <EmptyState title={t('common.noData')} />
              )}
            </GlassCard>
          </div>
        )
      )}

      {tab === 'profit' && (
        <GlassCard className="overflow-hidden">
          <div className="px-5 pt-5">
            <h2 className="section-title">{t('rep.profitTitle')}</h2>
            <p className="mt-0.5 text-[11px] muted">{t('rep.profitSub')}</p>
          </div>
          {profitApi.loading ? (
            <Loader label={t('common.loading')} />
          ) : (profitApi.data?.products || []).length === 0 ? (
            <EmptyState title={t('common.noData')} />
          ) : (
            <div className="table-wrap mt-3">
              <table className="data">
                <thead>
                  <tr>
                    <th>{t('br.product')}</th>
                    <th className="text-right">{t('common.price')}</th>
                    <th className="text-right">{t('rep.margin')}</th>
                    <th className="text-right">{t('rep.units30')}</th>
                    <th className="text-right">{t('rep.revenue30')}</th>
                    <th className="text-right">{t('rep.profit30')}</th>
                  </tr>
                </thead>
                <tbody>
                  {profitApi.data.products.map((product) => (
                    <tr key={product.id}>
                      <td>
                        <p className="text-xs font-semibold">{product.name}</p>
                        <p className="font-mono text-[10px] muted">{product.sku}</p>
                      </td>
                      <td className="text-right text-xs">{money(product.price, currency)}</td>
                      <td className="text-right">
                        <Badge tone={Number(product.margin_pct) >= 25 ? 'ok' : Number(product.margin_pct) >= 10 ? 'warn' : 'danger'}>
                          {product.margin_pct == null ? '—' : `${product.margin_pct}%`}
                        </Badge>
                      </td>
                      <td className="text-right text-xs muted">{product.units_30d}</td>
                      <td className="text-right text-xs">{money(product.revenue_30d, currency)}</td>
                      <td className="text-right text-xs font-semibold text-emerald-300">{money(product.profit_30d, currency)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </GlassCard>
      )}

      {tab === 'dead' && (
        <GlassCard className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-5">
            <div>
              <h2 className="section-title">{t('rep.deadStock')}</h2>
              <p className="mt-0.5 text-[11px] muted">{t('rep.deadSub')}</p>
            </div>
            <Badge tone="warn">{t('rep.capital')}: {money(deadApi.data?.capital, currency)}</Badge>
          </div>
          {deadApi.loading ? (
            <Loader label={t('common.loading')} />
          ) : (deadApi.data?.products || []).length === 0 ? (
            <EmptyState title={t('common.noData')} subtitle={t('rep.deadSub')} />
          ) : (
            <div className="table-wrap mt-3">
              <table className="data">
                <thead>
                  <tr>
                    <th>{t('br.product')}</th>
                    <th>{t('common.stock')}</th>
                    <th>{t('rep.lastSold')}</th>
                    <th className="text-right">{t('rep.capital')}</th>
                  </tr>
                </thead>
                <tbody>
                  {deadApi.data.products.map((product) => (
                    <tr key={product.id}>
                      <td>
                        <p className="text-xs font-semibold">{product.name}</p>
                        <p className="font-mono text-[10px] muted">{product.sku}</p>
                      </td>
                      <td className="text-xs muted">{product.stock_qty} {product.unit || ''}</td>
                      <td className="text-xs muted">{product.last_sold ? dateShort(product.last_sold) : '—'}</td>
                      <td className="text-right text-xs font-semibold text-amber-300">{money(product.capital, currency)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </GlassCard>
      )}

      {tab === 'expiring' && (
        <GlassCard className="overflow-hidden">
          <div className="px-5 pt-5">
            <h2 className="section-title">{t('rep.expiring')}</h2>
            <p className="mt-0.5 text-[11px] muted">{t('rep.discount')} · 30 {t('rep.days')}</p>
          </div>
          {expiringApi.loading ? (
            <Loader label={t('common.loading')} />
          ) : (expiringApi.data?.batches || []).length === 0 ? (
            <EmptyState title={t('common.noData')} />
          ) : (
            <div className="table-wrap mt-3">
              <table className="data">
                <thead>
                  <tr>
                    <th>{t('br.product')}</th>
                    <th>{t('common.stock')}</th>
                    <th>{t('products.expiryDate')}</th>
                    <th>{t('rep.days')}</th>
                    <th className="text-right">{t('rep.discount')}</th>
                  </tr>
                </thead>
                <tbody>
                  {expiringApi.data.batches.map((batch) => (
                    <tr key={batch.id}>
                      <td>
                        <p className="text-xs font-semibold">{batch.name}</p>
                        <p className="font-mono text-[10px] muted">{batch.batch_no}</p>
                      </td>
                      <td className="text-xs muted">{batch.quantity}</td>
                      <td className="text-xs muted">{String(batch.expiry_date).slice(0, 10)}</td>
                      <td>
                        <Badge tone={batch.days_left <= 3 ? 'danger' : 'warn'}>{batch.days_left}d</Badge>
                      </td>
                      <td className="text-right">
                        <Badge tone="info">-{batch.suggested_discount}%</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </GlassCard>
      )}

      {notice && (
        <div className="card fixed bottom-5 right-5 z-[90] max-w-sm px-4 py-3 text-xs animate-fade-up">{notice}</div>
      )}
    </div>
  );
}
