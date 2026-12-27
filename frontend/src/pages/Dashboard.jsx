import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Boxes,
  Clock3,
  ReceiptText,
  Sparkles,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import StatCard from '../components/StatCard.jsx';
import GlassCard from '../components/GlassCard.jsx';
import { CategoryDonut, PALETTE, RevenueChart, TopProductsChart } from '../components/Charts.jsx';
import { ErrorNote, Loader } from '../components/Loader.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { useApi } from '../lib/useApi.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import { compactMoney, daysLeft, dateTime, money, number } from '../lib/format.js';

export default function Dashboard() {
  const { user } = useAuth();
  const { t } = useI18n();
  const currency = user?.currency || 'BDT';
  const { data, loading, error, reload } = useApi('/reports/dashboard');
  const { data: insightData } = useApi('/ai/insights');

  const kpis = data?.kpis || {};
  const actions = insightData?.actions || [];

  if (loading) return <Loader label={t('common.loading')} />;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}
        title={`${t('dash.hello')}, ${user?.name?.split(' ')[0] || ''}`}
        subtitle={t('dash.subtitle')}
        actions={
          <>
            <Link to="/reports" className="btn btn-ghost btn-sm">
              {t('dash.viewReports')} <ArrowUpRight size={14} />
            </Link>
            <Link to="/pos" className="btn btn-primary btn-sm">
              {t('pos.newSale')} <ArrowRight size={14} />
            </Link>
          </>
        }
      />

      <ErrorNote message={error} onRetry={reload} />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={Boxes}
          label={t('dash.stockValue')}
          value={compactMoney(kpis.stock_value, currency)}
          hint={`${number(kpis.product_count)} ${t('products.count')}`}
          tone="indigo"
          delay={0}
        />
        <StatCard
          icon={TrendingUp}
          label={t('dash.revenue30')}
          value={compactMoney(kpis.revenue_30d, currency)}
          hint={`${number(kpis.orders_30d)} ${t('dash.orders')} · ${t('common.today')} ${compactMoney(kpis.sales_today, currency)}`}
          tone="cyan"
          delay={60}
        />
        <StatCard
          icon={Wallet}
          label={t('dash.profit30')}
          value={compactMoney(kpis.profit_30d, currency)}
          hint={`${number(kpis.orders_30d)} ${t('dash.orders')}`}
          tone="emerald"
          delay={120}
        />
        <StatCard
          icon={AlertTriangle}
          label={t('dash.lowStock')}
          value={number(kpis.low_stock_count)}
          hint={`${number(kpis.expiring_count)} ${t('dash.expires')}`}
          tone="amber"
          delay={180}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.55fr_1fr]">
        <GlassCard className="p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="section-title">{t('dash.salesTrend')}</h2>
              <p className="mt-0.5 text-[11px] muted">{t('dash.last30')}</p>
            </div>
            <span className="badge badge-info">{compactMoney(kpis.revenue_30d, currency)}</span>
          </div>
          <div className="mt-4">
            <RevenueChart data={data?.series || []} formatter={(value) => money(value, currency)} />
          </div>
        </GlassCard>

        <GlassCard className="p-5">
          <h2 className="section-title">{t('dash.categoryMix')}</h2>
          <p className="mt-0.5 text-[11px] muted">{t('dash.stockValue')}</p>
          <div className="mt-2">
            <CategoryDonut data={data?.categories || []} formatter={(value) => money(value, currency)} />
          </div>
          <div className="mt-2 space-y-2">
            {(data?.categories || []).slice(0, 4).map((category, index) => (
              <div key={category.category} className="flex items-center gap-2 text-xs">
                <span className="h-2 w-2 rounded-full" style={{ background: PALETTE[index % PALETTE.length] }} />
                <span className="flex-1 truncate text-slate-300">{category.category}</span>
                <span className="font-semibold">{compactMoney(category.value, currency)}</span>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.55fr_1fr]">
        <GlassCard className="p-5">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="section-title">{t('dash.topProducts')}</h2>
              <p className="mt-0.5 text-[11px] muted">{t('dash.byRevenue')} · {t('dash.last30')}</p>
            </div>
            <Link to="/reports" className="text-[11px] font-semibold text-indigo-300 hover:text-indigo-200">
              {t('common.viewAll')}
            </Link>
          </div>
          {data?.topProducts?.length ? (
            <div className="mt-3">
              <TopProductsChart data={data.topProducts} formatter={(value) => money(value, currency)} />
            </div>
          ) : (
            <EmptyState title={t('dash.noSales')} subtitle={t('pos.emptySub')} />
          )}
        </GlassCard>

        <GlassCard className="relative overflow-hidden p-5">
          <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-indigo-500/20 blur-3xl" />
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-lg border border-indigo-400/25 bg-indigo-500/15 text-indigo-300">
              <Sparkles size={15} />
            </span>
            <div>
              <h2 className="section-title">{t('dash.aiTitle')}</h2>
              <p className="text-[10px] muted">{t('dash.aiSub')}</p>
            </div>
          </div>

          <ul className="mt-4 space-y-3">
            {(actions.length ? actions : [t('chat.welcomeSub')]).slice(0, 4).map((action, index) => (
              <li key={index} className="flex gap-2.5 text-xs leading-relaxed text-slate-300">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-gradient-to-r from-cyan-300 to-indigo-400" />
                {action}
              </li>
            ))}
          </ul>

          <Link
            to="/assistant"
            className="mt-5 inline-flex items-center gap-1.5 text-[11px] font-semibold text-indigo-300 hover:text-indigo-200"
          >
            {t('dash.askAi')} <ArrowRight size={12} />
          </Link>
        </GlassCard>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <GlassCard className="overflow-hidden">
          <div className="flex items-center justify-between px-5 pt-5">
            <div>
              <h2 className="section-title">{t('dash.lowStockTitle')}</h2>
              <p className="mt-0.5 text-[11px] muted">{t('dash.restock')}</p>
            </div>
            <Link to="/products?low=1" className="text-[11px] font-semibold text-indigo-300 hover:text-indigo-200">
              {t('common.viewAll')}
            </Link>
          </div>
          {data?.lowStock?.length ? (
            <div className="mt-3 divide-y divide-white/5">
              {data.lowStock.map((product) => (
                <div key={product.id} className="flex items-center gap-3 px-5 py-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-white/10 bg-white/[0.04] text-slate-300">
                    <Boxes size={15} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold">{product.name}</p>
                    <p className="text-[10px] muted">{product.sku} · {t('products.reorder')} {product.reorder_level}</p>
                  </div>
                  <span className={`badge ${product.stock_qty <= 0 ? 'badge-danger' : 'badge-warn'}`}>
                    {product.stock_qty} {product.unit}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState title={t('common.noData')} subtitle={t('dash.aiSub')} />
          )}
        </GlassCard>

        <GlassCard className="overflow-hidden">
          <div className="flex items-center justify-between px-5 pt-5">
            <div>
              <h2 className="section-title">{t('dash.expiringTitle')}</h2>
              <p className="mt-0.5 text-[11px] muted">{t('rep.days')} · 30</p>
            </div>
            <Link to="/reports" className="text-[11px] font-semibold text-indigo-300 hover:text-indigo-200">
              {t('common.viewAll')}
            </Link>
          </div>
          {data?.expiring?.length ? (
            <div className="mt-3 divide-y divide-white/5">
              {data.expiring.map((batch) => {
                const days = daysLeft(batch.expiry_date);
                return (
                  <div key={batch.id} className="flex items-center gap-3 px-5 py-3">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-amber-400/20 bg-amber-500/10 text-amber-300">
                      <Clock3 size={15} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold">{batch.name}</p>
                      <p className="text-[10px] muted">
                        {batch.quantity} units · {t('dash.expires')} {String(batch.expiry_date).slice(0, 10)}
                      </p>
                    </div>
                    <span className={`badge ${days <= 3 ? 'badge-danger' : 'badge-warn'}`}>{days}d</span>
                  </div>
                );
              })}
            </div>
          ) : (
            <EmptyState icon={Clock3} title={t('common.noData')} />
          )}
        </GlassCard>
      </div>

      <GlassCard className="overflow-hidden">
        <div className="flex items-center justify-between px-5 pt-5">
          <div className="flex items-center gap-2">
            <ReceiptText size={15} className="text-indigo-300" />
            <h2 className="section-title">{t('dash.recentSales')}</h2>
          </div>
          <Link to="/pos" className="text-[11px] font-semibold text-indigo-300 hover:text-indigo-200">
            {t('common.viewAll')}
          </Link>
        </div>

        {data?.recentSales?.length ? (
          <div className="table-wrap mt-3">
            <table className="data">
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>{t('common.date')}</th>
                  <th>{t('pos.customer')}</th>
                  <th>{t('pos.items')}</th>
                  <th className="text-right">{t('common.total')}</th>
                </tr>
              </thead>
              <tbody>
                {data.recentSales.map((sale) => (
                  <tr key={sale.id}>
                    <td className="font-mono text-[11px] text-slate-300">{sale.invoice_no}</td>
                    <td className="whitespace-nowrap text-xs muted">{dateTime(sale.created_at)}</td>
                    <td className="text-xs">{sale.customer_name}</td>
                    <td className="text-xs muted">{sale.item_count}</td>
                    <td className="text-right text-xs font-semibold">{money(sale.total, currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState title={t('dash.noSales')} subtitle={t('pos.emptySub')} />
        )}
      </GlassCard>
    </div>
  );
}
