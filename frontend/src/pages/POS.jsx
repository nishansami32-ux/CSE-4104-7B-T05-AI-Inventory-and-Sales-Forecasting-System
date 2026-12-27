import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Barcode,
  CheckCircle2,
  CloudOff,
  Download,
  Minus,
  Plus,
  ReceiptText,
  RefreshCw,
  ScanLine,
  Search,
  ShoppingCart,
  Trash2,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import GlassCard from '../components/GlassCard.jsx';
import Modal from '../components/Modal.jsx';
import Badge, { StockBadge } from '../components/Badge.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { ErrorNote, Loader } from '../components/Loader.jsx';
import BarcodeScanner from '../components/BarcodeScanner.jsx';
import { api, download, flushQueue, getQueue } from '../lib/api.js';
import { useApi } from '../lib/useApi.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import { dateTime, money } from '../lib/format.js';

const PAYMENTS = ['cash', 'card', 'bkash'];

export default function POS() {
  const { user } = useAuth();
  const { t } = useI18n();
  const currency = user?.currency || 'BDT';

  const { data: productData, loading, error, reload: reloadProducts } = useApi('/products');
  const { data: companyData } = useApi('/company');
  const { data: salesData, reload: reloadSales } = useApi('/sales?limit=8');

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [cart, setCart] = useState([]);
  const [discount, setDiscount] = useState('');
  const [customer, setCustomer] = useState('');
  const [phone, setPhone] = useState('');
  const [payment, setPayment] = useState('cash');
  const [scanOpen, setScanOpen] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const [busy, setBusy] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  const [notice, setNotice] = useState('');
  const [online, setOnline] = useState(navigator.onLine);
  const [queued, setQueued] = useState(getQueue().length);

  const products = productData?.products || [];
  const taxRate = Number(companyData?.company?.settings?.taxRate || 0);

  useEffect(() => {
    const sync = () => setQueued(getQueue().length);
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    window.addEventListener('veltory:queue', sync);
    window.addEventListener('veltory:synced', sync);
    window.addEventListener('online', up);
    window.addEventListener('offline', down);
    return () => {
      window.removeEventListener('veltory:queue', sync);
      window.removeEventListener('veltory:synced', sync);
      window.removeEventListener('online', up);
      window.removeEventListener('offline', down);
    };
  }, []);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(''), 3200);
    return () => clearTimeout(timer);
  }, [notice]);

  const categories = useMemo(
    () => [...new Set(products.map((product) => product.category))],
    [products],
  );

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return products.filter((product) => {
      const matchesTerm =
        !term ||
        product.name.toLowerCase().includes(term) ||
        product.sku.toLowerCase().includes(term) ||
        (product.barcode || '').toLowerCase().includes(term);
      const matchesCategory = !category || product.category === category;
      return matchesTerm && matchesCategory;
    });
  }, [products, query, category]);

  const addToCart = useCallback((product, qty = 1) => {
    if (Number(product.stock_qty) <= 0) {
      setNotice(`${product.name} · ${t('pos.outOfStock')}`);
      return;
    }
    setCart((current) => {
      const existing = current.find((item) => item.product.id === product.id);
      if (existing) {
        return current.map((item) =>
          item.product.id === product.id
            ? { ...item, qty: Math.min(item.qty + qty, Number(product.stock_qty)) }
            : item,
        );
      }
      return [...current, { product, qty: Math.min(qty, Number(product.stock_qty)) }];
    });
  }, [t]);

  const changeQty = (productId, nextQty) => {
    setCart((current) =>
      current
        .map((item) =>
          item.product.id === productId
            ? { ...item, qty: Math.max(0, Math.min(nextQty, Number(item.product.stock_qty))) }
            : item,
        )
        .filter((item) => item.qty > 0),
    );
  };

  const removeItem = (productId) => setCart((current) => current.filter((item) => item.product.id !== productId));

  const subtotal = cart.reduce((sum, item) => sum + item.qty * Number(item.product.price), 0);
  const discountValue = Math.min(Number(discount) || 0, subtotal);
  const tax = ((subtotal - discountValue) * taxRate) / 100;
  const total = subtotal - discountValue + tax;

  const handleScan = async (code) => {
    setScanOpen(false);
    const local = products.find(
      (product) =>
        (product.barcode || '').toLowerCase() === code.toLowerCase() ||
        product.sku.toLowerCase() === code.toLowerCase(),
    );
    if (local) {
      addToCart(local);
      setNotice(`${local.name} · ${t('pos.added')}`);
      return;
    }
    try {
      const data = await api.get(`/products/barcode/${encodeURIComponent(code)}`);
      addToCart(data.product);
      setNotice(`${data.product.name} · ${t('pos.added')}`);
    } catch (err) {
      setNotice(err.message);
    }
  };

  const checkout = async () => {
    if (!cart.length) return;
    setBusy(true);
    setCheckoutError('');
    try {
      const clientRef = typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `sale-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

      const result = await api.post('/sales', {
        items: cart.map((item) => ({
          productId: item.product.id,
          qty: item.qty,
          price: Number(item.product.price),
        })),
        discount: discountValue,
        taxRate,
        paymentMethod: payment,
        customerName: customer.trim() || 'Walk-in',
        customerPhone: phone.trim() || null,
        clientRef,
      });

      if (result.queued) {
        setReceipt({ offline: true, total, invoiceNo: 'PENDING', items: cart.length });
        setNotice(t('pos.queued'));
      } else {
        setReceipt({ ...result, offline: false, items: result.items?.length || 0 });
      }

      setCart([]);
      setDiscount('');
      setCustomer('');
      setPhone('');
      reloadProducts();
      reloadSales();
    } catch (err) {
      setCheckoutError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const syncNow = async () => {
    const result = await flushQueue();
    setQueued(getQueue().length);
    if (result.flushed) {
      setNotice(`${t('pos.synced')} · ${result.flushed}`);
      reloadProducts();
      reloadSales();
    }
  };

  const downloadInvoice = async () => {
    if (!receipt?.sale?.id) return;
    try {
      await download(`/sales/${receipt.sale.id}/invoice.pdf`, `${receipt.sale.invoice_no}.pdf`);
    } catch (err) {
      setNotice(err.message);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t('pos.title')}
        subtitle={t('pos.subtitle')}
        actions={
          <>
            <span className={`badge ${online ? 'badge-ok' : 'badge-warn'}`}>
              {online ? <Wifi size={11} /> : <WifiOff size={11} />}
              {online ? t('pos.online') : t('pos.offline')}
            </span>
            {queued > 0 && (
              <button type="button" onClick={syncNow} className="btn btn-ghost btn-sm">
                <RefreshCw size={13} /> {queued} {t('pos.queue')}
              </button>
            )}
            <button type="button" onClick={() => setScanOpen(true)} className="btn btn-primary btn-sm">
              <ScanLine size={15} /> {t('pos.scan')}
            </button>
          </>
        }
      />

      {!online && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-400/25 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
          <CloudOff size={15} className="mt-0.5 shrink-0" />
          {t('pos.queued')}
        </div>
      )}

      <ErrorNote message={error} onRetry={reloadProducts} />

      <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <div className="space-y-4">
          <GlassCard className="p-4">
            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  className="input pl-10"
                  placeholder={t('pos.search')}
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </div>
              <button type="button" onClick={() => setScanOpen(true)} className="btn btn-ghost">
                <Barcode size={16} /> {t('pos.scan')}
              </button>
            </div>

            <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1">
              <button type="button" onClick={() => setCategory('')} className={`chip ${!category ? 'chip-active' : ''}`}>
                {t('pos.all')}
              </button>
              {categories.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setCategory(item)}
                  className={`chip whitespace-nowrap ${category === item ? 'chip-active' : ''}`}
                >
                  {item}
                </button>
              ))}
            </div>
          </GlassCard>

          {loading ? (
            <Loader label={t('common.loading')} />
          ) : filtered.length === 0 ? (
            <GlassCard>
              <EmptyState title={t('products.empty')} subtitle={t('products.emptySub')} />
            </GlassCard>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 2xl:grid-cols-4">
              {filtered.map((product) => {
                const out = Number(product.stock_qty) <= 0;
                return (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => addToCart(product)}
                    disabled={out}
                    className={`card card-hover group flex flex-col p-3.5 text-left transition ${
                      out ? 'cursor-not-allowed opacity-50' : 'hover:-translate-y-0.5'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="grid h-9 w-9 place-items-center rounded-lg border border-white/10 bg-gradient-to-br from-indigo-500/15 to-cyan-400/10 text-indigo-300">
                        <ShoppingCart size={15} />
                      </span>
                      <StockBadge stock={product.stock_qty} reorder={product.reorder_level} />
                    </div>
                    <p className="mt-3 line-clamp-2 min-h-[32px] text-xs font-semibold leading-snug">{product.name}</p>
                    <p className="mt-1 font-mono text-[10px] muted">{product.sku}</p>
                    <div className="mt-auto flex items-end justify-between pt-3">
                      <span className="font-display text-sm font-bold">{money(product.price, currency)}</span>
                      <span className="text-[10px] muted">{product.stock_qty} {product.unit} {t('pos.stockLeft')}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="xl:sticky xl:top-[84px] xl:self-start">
          <GlassCard className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3.5">
              <div className="flex items-center gap-2">
                <ShoppingCart size={15} className="text-indigo-300" />
                <h2 className="section-title">{t('pos.cart')}</h2>
                <span className="badge badge-info">{cart.length}</span>
              </div>
              {cart.length > 0 && (
                <button type="button" onClick={() => setCart([])} className="inline-flex items-center gap-1 text-[10px] font-semibold text-rose-300 hover:text-rose-200">
                  <Trash2 size={12} /> {t('pos.clear')}
                </button>
              )}
            </div>

            <div className="max-h-[320px] overflow-y-auto px-4 py-3">
              {cart.length === 0 ? (
                <div className="py-8 text-center">
                  <ShoppingCart size={26} className="mx-auto text-slate-600" />
                  <p className="mt-2 text-xs font-semibold">{t('pos.empty')}</p>
                  <p className="mt-1 text-[10px] muted">{t('pos.emptySub')}</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {cart.map((item) => (
                    <div key={item.product.id} className="flex items-start gap-2.5">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold">{item.product.name}</p>
                        <p className="mt-0.5 text-[10px] muted">{money(item.product.price, currency)} × {item.qty}</p>
                      </div>
                      <div className="flex items-center gap-1 rounded-lg border border-white/10">
                        <button type="button" onClick={() => changeQty(item.product.id, item.qty - 1)} className="grid h-6 w-6 place-items-center text-slate-300 hover:bg-white/10">
                          <Minus size={11} />
                        </button>
                        <span className="w-5 text-center text-[11px] font-semibold">{item.qty}</span>
                        <button type="button" onClick={() => changeQty(item.product.id, item.qty + 1)} className="grid h-6 w-6 place-items-center text-slate-300 hover:bg-white/10">
                          <Plus size={11} />
                        </button>
                      </div>
                      <span className="w-16 text-right text-xs font-semibold">{money(item.qty * item.product.price, currency)}</span>
                      <button type="button" onClick={() => removeItem(item.product.id)} className="mt-0.5 text-slate-500 hover:text-rose-300">
                        <X size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-3 border-t border-white/10 px-4 py-4">
              <div className="grid grid-cols-2 gap-2">
                <input className="input" placeholder={t('pos.customer')} value={customer} onChange={(event) => setCustomer(event.target.value)} />
                <input className="input" placeholder={t('pos.phone')} value={phone} onChange={(event) => setPhone(event.target.value)} />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="label">{t('pos.discount')} ({currency})</label>
                  <input type="number" min="0" step="0.01" className="input" value={discount} onChange={(event) => setDiscount(event.target.value)} placeholder="0" />
                </div>
                <div className="flex flex-col justify-end">
                  <div className="flex items-center justify-between text-[11px] muted">
                    <span>{t('pos.tax')} ({taxRate}%)</span>
                    <span>{money(tax, currency)}</span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[11px] muted">
                    <span>{t('pos.subtotal')}</span>
                    <span>{money(subtotal, currency)}</span>
                  </div>
                </div>
              </div>

              <div>
                <label className="label">{t('pos.payment')}</label>
                <div className="grid grid-cols-3 gap-2">
                  {PAYMENTS.map((method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setPayment(method)}
                      className={`rounded-lg border px-2 py-2 text-[11px] font-semibold capitalize transition ${
                        payment === method
                          ? 'border-indigo-400/50 bg-indigo-500/15 text-indigo-200'
                          : 'border-white/10 text-slate-400 hover:bg-white/5'
                      }`}
                    >
                      {t(`pos.${method}`)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-end justify-between border-t border-white/10 pt-3">
                <span className="text-xs font-semibold muted">{t('pos.total')}</span>
                <span className="font-display text-2xl font-bold">{money(total, currency)}</span>
              </div>

              {checkoutError && (
                <p className="rounded-lg border border-rose-400/25 bg-rose-500/10 px-3 py-2 text-[11px] text-rose-200">{checkoutError}</p>
              )}

              <button type="button" onClick={checkout} disabled={!cart.length || busy} className="btn btn-primary w-full">
                {busy ? t('pos.selling') : `${t('pos.checkout')} · ${money(total, currency)}`}
              </button>
            </div>
          </GlassCard>
        </div>
      </div>

      <GlassCard className="overflow-hidden">
        <div className="flex items-center gap-2 px-5 pt-5">
          <ReceiptText size={15} className="text-indigo-300" />
          <h2 className="section-title">{t('pos.recent')}</h2>
        </div>
        {salesData?.sales?.length ? (
          <div className="table-wrap mt-3">
            <table className="data">
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>{t('common.date')}</th>
                  <th>{t('pos.customer')}</th>
                  <th>{t('pos.items')}</th>
                  <th>{t('pos.payment')}</th>
                  <th className="text-right">{t('common.total')}</th>
                </tr>
              </thead>
              <tbody>
                {salesData.sales.map((sale) => (
                  <tr key={sale.id}>
                    <td className="font-mono text-[11px] text-slate-300">{sale.invoice_no}</td>
                    <td className="whitespace-nowrap text-xs muted">{dateTime(sale.created_at)}</td>
                    <td className="text-xs">{sale.customer_name}</td>
                    <td className="text-xs muted">{sale.item_count}</td>
                    <td className="text-xs capitalize muted">{sale.payment_method}</td>
                    <td className="text-right text-xs font-semibold">{money(sale.total, currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState title={t('pos.noSales')} subtitle={t('pos.emptySub')} />
        )}
      </GlassCard>

      <Modal open={scanOpen} onClose={() => setScanOpen(false)} title={t('products.scanTitle')} subtitle={t('products.scanHint')}>
        <BarcodeScanner onDetected={handleScan} />
      </Modal>

      <Modal
        open={Boolean(receipt)}
        onClose={() => setReceipt(null)}
        title={t('pos.invoiceTitle')}
        subtitle={receipt?.offline ? t('pos.queued') : t('pos.invoiceSub')}
      >
        {receipt && (
          <div className="space-y-5 text-center">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-full border border-emerald-400/25 bg-emerald-500/10 text-emerald-300">
              {receipt.offline ? <CloudOff size={26} /> : <CheckCircle2 size={30} />}
            </div>

            <div>
              <p className="font-display text-2xl font-bold">{money(receipt.total, currency)}</p>
              <p className="mt-1 font-mono text-[11px] muted">
                {receipt.offline ? 'Queued offline' : receipt.sale?.invoice_no}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-left">
              <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5">
                <p className="text-[10px] uppercase tracking-wider muted">{t('pos.items')}</p>
                <p className="mt-0.5 text-sm font-semibold">{receipt.items || 0}</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5">
                <p className="text-[10px] uppercase tracking-wider muted">{t('pos.payment')}</p>
                <p className="mt-0.5 text-sm font-semibold capitalize">{payment}</p>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              {!receipt.offline && (
                <button type="button" onClick={downloadInvoice} className="btn btn-primary w-full">
                  <Download size={15} /> {t('pos.download')}
                </button>
              )}
              <button type="button" onClick={() => setReceipt(null)} className="btn btn-ghost w-full">
                {t('pos.newSale')}
              </button>
            </div>
          </div>
        )}
      </Modal>

      {notice && (
        <div className="card fixed bottom-5 right-5 z-[90] max-w-sm px-4 py-3 text-xs animate-fade-up">{notice}</div>
      )}
    </div>
  );
}
