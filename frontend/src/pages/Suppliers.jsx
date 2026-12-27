import { useMemo, useState } from 'react';
import {
  ArrowRight,
  ClipboardList,
  Mail,
  MessageCircle,
  PackagePlus,
  Phone,
  Plus,
  Truck,
} from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import GlassCard from '../components/GlassCard.jsx';
import Modal from '../components/Modal.jsx';
import Badge from '../components/Badge.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { ErrorNote, Loader } from '../components/Loader.jsx';
import { api } from '../lib/api.js';
import { useApi } from '../lib/useApi.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import { dateShort, money, number } from '../lib/format.js';

const EMPTY_SUPPLIER = {
  name: '',
  contactName: '',
  email: '',
  phone: '',
  whatsapp: '',
  address: '',
  leadTimeDays: '3',
  notes: '',
};

const EMPTY_PO = {
  supplierId: '',
  productId: '',
  qty: '',
  unitCost: '',
  expectedDate: '',
  notes: '',
};

export default function Suppliers() {
  const { user } = useAuth();
  const { t } = useI18n();
  const currency = user?.currency || 'BDT';
  const isAdmin = user?.role === 'admin';

  const suppliersApi = useApi('/suppliers');
  const suggestionsApi = useApi('/suppliers/reorder/suggestions');
  const ordersApi = useApi('/suppliers/purchase-orders/list');
  const productsApi = useApi('/products');

  const [supplierOpen, setSupplierOpen] = useState(false);
  const [supplierForm, setSupplierForm] = useState(EMPTY_SUPPLIER);
  const [poOpen, setPoOpen] = useState(false);
  const [poForm, setPoForm] = useState(EMPTY_PO);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const suppliers = suppliersApi.data?.suppliers || [];
  const suggestions = suggestionsApi.data?.suggestions || [];
  const orders = ordersApi.data?.purchaseOrders || [];
  const products = productsApi.data?.products || [];

  const supplierById = useMemo(
    () => new Map(suppliers.map((supplier) => [supplier.id, supplier])),
    [suppliers],
  );

  const reloadAll = () => {
    suppliersApi.reload();
    suggestionsApi.reload();
    ordersApi.reload();
    productsApi.reload();
  };

  const saveSupplier = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api.post('/suppliers', {
        name: supplierForm.name.trim(),
        contactName: supplierForm.contactName || null,
        email: supplierForm.email || null,
        phone: supplierForm.phone || null,
        whatsapp: supplierForm.whatsapp || null,
        address: supplierForm.address || null,
        leadTimeDays: Number(supplierForm.leadTimeDays) || 3,
        notes: supplierForm.notes || null,
      });
      setSupplierOpen(false);
      setSupplierForm(EMPTY_SUPPLIER);
      setNotice(t('common.saved'));
      reloadAll();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const openPo = (suggestion) => {
    setPoForm({
      supplierId: suggestion?.supplier_id || '',
      productId: suggestion?.id || '',
      qty: suggestion?.suggested_qty ? String(suggestion.suggested_qty) : '',
      unitCost: suggestion?.cost_price !== undefined ? String(suggestion.cost_price) : '',
      expectedDate: '',
      notes: '',
    });
    setError('');
    setPoOpen(true);
  };

  const savePo = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api.post('/suppliers/purchase-orders', {
        supplierId: poForm.supplierId || null,
        expectedDate: poForm.expectedDate || null,
        notes: poForm.notes || null,
        items: [{
          productId: poForm.productId,
          qty: Number(poForm.qty),
          unitCost: poForm.unitCost === '' ? undefined : Number(poForm.unitCost),
        }],
      });
      setPoOpen(false);
      setNotice(t('sup.poCreated'));
      reloadAll();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const receivePo = async (order) => {
    if (!window.confirm(`${t('sup.receive')} ${order.po_no}?`)) return;
    try {
      await api.patch(`/suppliers/purchase-orders/${order.id}/receive`, {});
      setNotice(t('common.saved'));
      reloadAll();
    } catch (err) {
      setNotice(err.message);
    }
  };

  const statusTone = (status) =>
    status === 'received' ? 'ok' : status === 'cancelled' ? 'danger' : status === 'sent' ? 'info' : 'warn';

  return (
    <div className="space-y-5">
      <PageHeader
        title={t('sup.title')}
        subtitle={t('sup.subtitle')}
        actions={
          isAdmin && (
            <>
              <button type="button" onClick={() => openPo(null)} className="btn btn-ghost btn-sm">
                <ClipboardList size={14} /> {t('sup.createPo')}
              </button>
              <button type="button" onClick={() => { setSupplierForm(EMPTY_SUPPLIER); setSupplierOpen(true); }} className="btn btn-primary btn-sm">
                <Plus size={15} /> {t('sup.add')}
              </button>
            </>
          )
        }
      />

      <ErrorNote message={suppliersApi.error || suggestionsApi.error || ordersApi.error} onRetry={reloadAll} />

      <GlassCard className="overflow-hidden">
        <div className="flex items-start justify-between gap-3 px-5 pt-5">
          <div>
            <h2 className="section-title">{t('sup.reorderTitle')}</h2>
            <p className="mt-0.5 text-[11px] muted">{t('sup.reorderSub')}</p>
          </div>
          <Badge tone={suggestions.length ? 'warn' : 'ok'}>{suggestions.length}</Badge>
        </div>

        {suggestionsApi.loading ? (
          <Loader label={t('common.loading')} />
        ) : suggestions.length === 0 ? (
          <EmptyState icon={PackagePlus} title={t('common.noData')} subtitle={t('sup.reorderSub')} />
        ) : (
          <div className="table-wrap mt-3">
            <table className="data">
              <thead>
                <tr>
                  <th>{t('br.product')}</th>
                  <th>{t('common.stock')}</th>
                  <th>{t('sup.suggested')}</th>
                  <th>{t('sup.directory')}</th>
                  <th className="text-right">{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {suggestions.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <p className="text-xs font-semibold">{item.name}</p>
                      <p className="font-mono text-[10px] muted">{item.sku}</p>
                    </td>
                    <td>
                      <span className={`badge ${item.stock_qty <= 0 ? 'badge-danger' : 'badge-warn'}`}>
                        {item.stock_qty} / {item.reorder_level} {item.unit}
                      </span>
                    </td>
                    <td className="text-xs font-semibold text-cyan-300">+{item.suggested_qty} {item.unit}</td>
                    <td className="text-xs muted">
                      {item.supplier_name || '—'}
                      {item.lead_time_days != null && <span className="ml-1 text-[10px]">({item.lead_time_days}d)</span>}
                    </td>
                    <td className="text-right">
                      {isAdmin && (
                        <button type="button" onClick={() => openPo(item)} className="btn btn-ghost btn-sm">
                          {t('sup.order')} <ArrowRight size={12} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </GlassCard>

      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="section-title">{t('sup.directory')}</h2>
          <span className="text-[11px] muted">{number(suppliers.length)}</span>
        </div>

        {suppliersApi.loading ? (
          <Loader label={t('common.loading')} />
        ) : suppliers.length === 0 ? (
          <GlassCard>
            <EmptyState icon={Truck} title={t('sup.empty')} subtitle={t('sup.subtitle')} />
          </GlassCard>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {suppliers.map((supplier) => (
              <GlassCard key={supplier.id} className="card-hover p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="grid h-9 w-9 place-items-center rounded-lg border border-white/10 bg-gradient-to-br from-indigo-500/15 to-cyan-400/10 text-indigo-300">
                      <Truck size={15} />
                    </span>
                    <div>
                      <p className="text-sm font-semibold">{supplier.name}</p>
                      <p className="text-[10px] muted">{supplier.contact_name || '—'}</p>
                    </div>
                  </div>
                  {supplier.low_stock > 0 && <Badge tone="warn">{supplier.low_stock} {t('sup.low')}</Badge>}
                </div>

                <div className="mt-3 space-y-1.5 text-[11px] muted">
                  {supplier.phone && (
                    <p className="flex items-center gap-1.5"><Phone size={11} /> {supplier.phone}</p>
                  )}
                  {supplier.email && (
                    <p className="flex items-center gap-1.5 truncate"><Mail size={11} /> {supplier.email}</p>
                  )}
                  {supplier.whatsapp && (
                    <a
                      href={`https://wa.me/${String(supplier.whatsapp).replace(/[^0-9]/g, '')}`}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-1.5 text-emerald-300 hover:underline"
                    >
                      <MessageCircle size={11} /> {supplier.whatsapp}
                    </a>
                  )}
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3 text-[10px] muted">
                  <span>{supplier.products} {t('sup.products')}</span>
                  <span>{t('sup.leadTime')}: {supplier.lead_time_days}d</span>
                </div>
              </GlassCard>
            ))}
          </div>
        )}
      </div>

      <GlassCard className="overflow-hidden">
        <div className="flex items-start justify-between gap-3 px-5 pt-5">
          <div>
            <h2 className="section-title">{t('sup.poTitle')}</h2>
            <p className="mt-0.5 text-[11px] muted">{t('sup.poSub')}</p>
          </div>
          {isAdmin && (
            <button type="button" onClick={() => openPo(null)} className="btn btn-ghost btn-sm">
              <Plus size={13} /> {t('sup.createPo')}
            </button>
          )}
        </div>

        {ordersApi.loading ? (
          <Loader label={t('common.loading')} />
        ) : orders.length === 0 ? (
          <EmptyState icon={ClipboardList} title={t('sup.noPo')} subtitle={t('sup.poSub')} />
        ) : (
          <div className="table-wrap mt-3">
            <table className="data">
              <thead>
                <tr>
                  <th>PO</th>
                  <th>{t('sup.directory')}</th>
                  <th>{t('common.date')}</th>
                  <th>{t('sup.items')}</th>
                  <th className="text-right">{t('common.total')}</th>
                  <th>{t('common.status')}</th>
                  <th className="text-right">{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id}>
                    <td className="font-mono text-[11px] text-slate-300">{order.po_no}</td>
                    <td className="text-xs">{order.supplier_name || '—'}</td>
                    <td className="whitespace-nowrap text-xs muted">{dateShort(order.created_at)}</td>
                    <td className="text-xs muted">{order.item_count}</td>
                    <td className="text-right text-xs font-semibold">{money(order.total, currency)}</td>
                    <td>
                      <Badge tone={statusTone(order.status)}>{order.status}</Badge>
                    </td>
                    <td className="text-right">
                      {isAdmin && order.status !== 'received' && order.status !== 'cancelled' && (
                        <button type="button" onClick={() => receivePo(order)} className="btn btn-ghost btn-sm">
                          {t('sup.receive')}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </GlassCard>

      <Modal open={supplierOpen} onClose={() => setSupplierOpen(false)} title={t('sup.new')} subtitle={t('sup.directory')}>
        <form onSubmit={saveSupplier} className="space-y-4">
          {error && <p className="rounded-xl border border-rose-400/25 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">{error}</p>}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="label">{t('common.name')}</label>
              <input required className="input" value={supplierForm.name} onChange={(event) => setSupplierForm({ ...supplierForm, name: event.target.value })} />
            </div>
            <div>
              <label className="label">{t('sup.contact')}</label>
              <input className="input" value={supplierForm.contactName} onChange={(event) => setSupplierForm({ ...supplierForm, contactName: event.target.value })} />
            </div>
            <div>
              <label className="label">{t('common.phone')}</label>
              <input className="input" value={supplierForm.phone} onChange={(event) => setSupplierForm({ ...supplierForm, phone: event.target.value })} />
            </div>
            <div>
              <label className="label">{t('common.email')}</label>
              <input type="email" className="input" value={supplierForm.email} onChange={(event) => setSupplierForm({ ...supplierForm, email: event.target.value })} />
            </div>
            <div>
              <label className="label">{t('sup.whatsapp')}</label>
              <input className="input" value={supplierForm.whatsapp} onChange={(event) => setSupplierForm({ ...supplierForm, whatsapp: event.target.value })} />
            </div>
            <div className="sm:col-span-2">
              <label className="label">{t('common.address')}</label>
              <input className="input" value={supplierForm.address} onChange={(event) => setSupplierForm({ ...supplierForm, address: event.target.value })} />
            </div>
            <div>
              <label className="label">{t('sup.leadTime')}</label>
              <input type="number" min="0" className="input" value={supplierForm.leadTimeDays} onChange={(event) => setSupplierForm({ ...supplierForm, leadTimeDays: event.target.value })} />
            </div>
            <div>
              <label className="label">{t('common.notes')}</label>
              <input className="input" value={supplierForm.notes} onChange={(event) => setSupplierForm({ ...supplierForm, notes: event.target.value })} />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" className="btn btn-ghost" onClick={() => setSupplierOpen(false)}>{t('common.cancel')}</button>
            <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? t('common.saving') : t('common.save')}</button>
          </div>
        </form>
      </Modal>

      <Modal open={poOpen} onClose={() => setPoOpen(false)} title={t('sup.createPo')} subtitle={t('sup.poSub')}>
        <form onSubmit={savePo} className="space-y-4">
          {error && <p className="rounded-xl border border-rose-400/25 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">{error}</p>}

          <div>
            <label className="label">{t('sup.selectSupplier')}</label>
            <select className="input" value={poForm.supplierId} onChange={(event) => setPoForm({ ...poForm, supplierId: event.target.value })}>
              <option value="">{t('common.none')}</option>
              {suppliers.map((supplier) => (
                <option key={supplier.id} value={supplier.id}>{supplier.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="label">{t('br.product')}</label>
            <select required className="input" value={poForm.productId} onChange={(event) => {
              const product = products.find((item) => item.id === event.target.value);
              setPoForm({
                ...poForm,
                productId: event.target.value,
                unitCost: product ? String(product.cost_price) : poForm.unitCost,
              });
            }}>
              <option value="">—</option>
              {products.map((product) => (
                <option key={product.id} value={product.id}>{product.name} ({product.stock_qty} {product.unit})</option>
              ))}
            </select>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">{t('sup.orderQty')}</label>
              <input required type="number" min="1" className="input" value={poForm.qty} onChange={(event) => setPoForm({ ...poForm, qty: event.target.value })} />
            </div>
            <div>
              <label className="label">{t('sup.unitCost')} ({currency})</label>
              <input type="number" min="0" step="0.01" className="input" value={poForm.unitCost} onChange={(event) => setPoForm({ ...poForm, unitCost: event.target.value })} />
            </div>
            <div>
              <label className="label">{t('sup.expected')}</label>
              <input type="date" className="input" value={poForm.expectedDate} onChange={(event) => setPoForm({ ...poForm, expectedDate: event.target.value })} />
            </div>
            <div>
              <label className="label">{t('common.notes')}</label>
              <input className="input" value={poForm.notes} onChange={(event) => setPoForm({ ...poForm, notes: event.target.value })} />
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-3 text-xs">
            <span className="muted">{t('sup.poTotal')}: </span>
            <span className="font-semibold">
              {money((Number(poForm.qty) || 0) * (Number(poForm.unitCost) || 0), currency)}
            </span>
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" className="btn btn-ghost" onClick={() => setPoOpen(false)}>{t('common.cancel')}</button>
            <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? t('common.saving') : t('common.save')}</button>
          </div>
        </form>
      </Modal>

      {notice && (
        <div className="card fixed bottom-5 right-5 z-[90] max-w-sm px-4 py-3 text-xs animate-fade-up">{notice}</div>
      )}
    </div>
  );
}
