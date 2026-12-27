import { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Barcode,
  Download,
  Package,
  Pencil,
  Plus,
  ScanLine,
  Search,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import GlassCard from '../components/GlassCard.jsx';
import Modal from '../components/Modal.jsx';
import Badge, { StockBadge } from '../components/Badge.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { ErrorNote, Loader } from '../components/Loader.jsx';
import BarcodeScanner from '../components/BarcodeScanner.jsx';
import { api, download } from '../lib/api.js';
import { useApi, useDebounced } from '../lib/useApi.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import { daysLeft, money, number } from '../lib/format.js';

const EMPTY_FORM = {
  name: '',
  sku: '',
  category: 'General',
  unit: 'pcs',
  barcode: '',
  costPrice: '',
  price: '',
  stockQty: '',
  reorderLevel: '5',
  expiryTracked: true,
  expiryDate: '',
  supplierId: '',
};

const EMPTY_ADJUST = { type: 'in', qty: '', expiryDate: '', batchNo: '', note: '' };

export default function Products() {
  const { user } = useAuth();
  const { t } = useI18n();
  const location = useLocation();
  const currency = user?.currency || 'BDT';

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounced(search, 300);
  const [category, setCategory] = useState('');
  const [lowOnly, setLowOnly] = useState(new URLSearchParams(location.search).get('low') === '1');

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [categories, setCategories] = useState([]);
  const [suppliers, setSuppliers] = useState([]);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const [adjusting, setAdjusting] = useState(null);
  const [adjustForm, setAdjustForm] = useState(EMPTY_ADJUST);
  const [adjustError, setAdjustError] = useState('');

  const [scanOpen, setScanOpen] = useState(false);

  const { data: metaData } = useApi('/products/meta');
  const { data: supplierData } = useApi('/suppliers');

  useEffect(() => {
    if (metaData?.categories) setCategories(metaData.categories);
  }, [metaData]);

  useEffect(() => {
    if (supplierData?.suppliers) setSuppliers(supplierData.suppliers);
  }, [supplierData]);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(''), 3500);
    return () => clearTimeout(timer);
  }, [notice]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (debouncedSearch) params.set('search', debouncedSearch);
      if (category) params.set('category', category);
      if (lowOnly) params.set('low', '1');
      const data = await api.get(`/products?${params.toString()}`);
      setProducts(data.products);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, category, lowOnly]);

  useEffect(() => {
    load();
  }, [load]);

  const openNew = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setFormOpen(true);
  };

  const openEdit = (product) => {
    setEditing(product);
    setForm({
      name: product.name,
      sku: product.sku,
      category: product.category,
      unit: product.unit,
      barcode: product.barcode || '',
      costPrice: String(product.cost_price),
      price: String(product.price),
      stockQty: '',
      reorderLevel: String(product.reorder_level),
      expiryTracked: product.expiry_tracked,
      expiryDate: '',
      supplierId: product.supplier_id || '',
    });
    setFormError('');
    setFormOpen(true);
  };

  const saveProduct = async (event) => {
    event.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      const payload = {
        name: form.name.trim(),
        sku: form.sku.trim() || undefined,
        category: form.category.trim() || 'General',
        unit: form.unit.trim() || 'pcs',
        barcode: form.barcode.trim() || null,
        costPrice: Number(form.costPrice) || 0,
        price: Number(form.price) || 0,
        reorderLevel: Number(form.reorderLevel) || 0,
        expiryTracked: form.expiryTracked,
        supplierId: form.supplierId || null,
      };

      if (editing) {
        await api.patch(`/products/${editing.id}`, payload);
      } else {
        await api.post('/products', {
          ...payload,
          stockQty: Number(form.stockQty) || 0,
          expiryDate: form.expiryDate || null,
        });
      }

      setFormOpen(false);
      setNotice(t('common.saved'));
      load();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const archive = async (product) => {
    if (!window.confirm(t('products.deleteConfirm'))) return;
    try {
      await api.del(`/products/${product.id}`);
      setNotice(t('common.saved'));
      load();
    } catch (err) {
      setNotice(err.message);
    }
  };

  const openAdjust = (product, preset = {}) => {
    setAdjusting(product);
    setAdjustForm({ ...EMPTY_ADJUST, ...preset });
    setAdjustError('');
  };

  const saveAdjust = async (event) => {
    event.preventDefault();
    setSaving(true);
    setAdjustError('');
    try {
      await api.post(`/products/${adjusting.id}/adjust`, {
        type: adjustForm.type,
        qty: Number(adjustForm.qty) || 0,
        expiryDate: adjustForm.expiryDate || null,
        batchNo: adjustForm.batchNo || null,
        note: adjustForm.note || null,
      });
      setAdjusting(null);
      setNotice(t('common.saved'));
      load();
    } catch (err) {
      setAdjustError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleScan = async (code) => {
    setScanOpen(false);
    try {
      const data = await api.get(`/products/barcode/${encodeURIComponent(code)}`);
      setNotice(`${t('products.found')}: ${data.product.name}`);
      openAdjust(data.product);
    } catch (err) {
      setNotice(err.message);
    }
  };

  const exportCsv = async () => {
    try {
      await download('/reports/export?type=products', 'veltory-products.csv');
    } catch (err) {
      setNotice(err.message);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t('products.title')}
        subtitle={t('products.subtitle')}
        actions={
          <>
            <button type="button" onClick={() => setScanOpen(true)} className="btn btn-ghost btn-sm">
              <ScanLine size={14} /> {t('products.scan')}
            </button>
            <button type="button" onClick={exportCsv} className="btn btn-ghost btn-sm">
              <Download size={14} /> {t('common.export')}
            </button>
            <button type="button" onClick={openNew} className="btn btn-primary btn-sm">
              <Plus size={15} /> {t('products.add')}
            </button>
          </>
        }
      />

      <ErrorNote message={error} onRetry={load} />

      <GlassCard className="p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              className="input pl-10"
              placeholder={t('products.search')}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select className="input w-auto min-w-[150px]" value={category} onChange={(event) => setCategory(event.target.value)}>
              <option value="">{t('products.allCategories')}</option>
              {categories.map((item) => (
                <option key={item.category} value={item.category}>
                  {item.category} ({item.products})
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setLowOnly((value) => !value)}
              className={`chip ${lowOnly ? 'chip-active' : ''}`}
            >
              <SlidersHorizontal size={13} /> {t('products.lowOnly')}
            </button>

            <span className="ml-auto text-[11px] muted">
              {number(products.length)} {t('products.count')}
            </span>
          </div>
        </div>
      </GlassCard>

      <GlassCard className="overflow-hidden">
        {loading ? (
          <Loader label={t('common.loading')} />
        ) : products.length === 0 ? (
          <EmptyState
            title={t('products.empty')}
            subtitle={t('products.emptySub')}
            action={<button type="button" onClick={openNew} className="btn btn-primary btn-sm"><Plus size={14} /> {t('products.add')}</button>}
          />
        ) : (
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>{t('products.title')}</th>
                  <th>{t('common.category')}</th>
                  <th>{t('common.stock')}</th>
                  <th className="text-right">{t('products.selling')}</th>
                  <th className="text-right">{t('products.margin')}</th>
                  <th>{t('products.nearestExpiry')}</th>
                  <th className="text-right">{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {products.map((product) => {
                  const expiryDays = daysLeft(product.nearest_expiry);
                  return (
                    <tr key={product.id}>
                      <td>
                        <div className="flex items-center gap-3">
                          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-white/10 bg-gradient-to-br from-indigo-500/15 to-cyan-400/10 text-indigo-300">
                            <Package size={15} />
                          </span>
                          <div className="min-w-0">
                            <p className="max-w-[240px] truncate text-xs font-semibold">{product.name}</p>
                            <p className="mt-0.5 font-mono text-[10px] muted">{product.sku}{product.barcode ? ` · ${product.barcode}` : ''}</p>
                          </div>
                        </div>
                      </td>
                      <td className="text-xs muted">{product.category}</td>
                      <td>
                        <div className="flex flex-col items-start gap-1">
                          <StockBadge stock={product.stock_qty} reorder={product.reorder_level} />
                          <span className="text-[10px] muted">{product.unit} · {t('products.reorder')} {product.reorder_level}</span>
                        </div>
                      </td>
                      <td className="text-right text-xs font-semibold">{money(product.price, currency)}</td>
                      <td className="text-right">
                        <Badge tone={Number(product.margin_pct) >= 25 ? 'ok' : Number(product.margin_pct) >= 10 ? 'warn' : 'danger'}>
                          {product.margin_pct == null ? '—' : `${product.margin_pct}%`}
                        </Badge>
                      </td>
                      <td className="whitespace-nowrap text-xs">
                        {product.nearest_expiry ? (
                          <span className={expiryDays <= 7 ? 'text-rose-300' : 'muted'}>
                            {String(product.nearest_expiry).slice(0, 10)}
                            <span className="ml-1 text-[10px]">({expiryDays}d)</span>
                          </span>
                        ) : (
                          <span className="muted">—</span>
                        )}
                      </td>
                      <td>
                        <div className="flex items-center justify-end gap-1">
                          <button type="button" onClick={() => openAdjust(product)} className="grid h-8 w-8 place-items-center rounded-lg border border-white/10 text-slate-300 transition hover:bg-white/10" title={t('products.adjust')}>
                            <SlidersHorizontal size={14} />
                          </button>
                          <button type="button" onClick={() => openEdit(product)} className="grid h-8 w-8 place-items-center rounded-lg border border-white/10 text-slate-300 transition hover:bg-white/10" title={t('common.edit')}>
                            <Pencil size={14} />
                          </button>
                          <button type="button" onClick={() => archive(product)} className="grid h-8 w-8 place-items-center rounded-lg border border-rose-400/20 text-rose-300 transition hover:bg-rose-500/10" title={t('common.delete')}>
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </GlassCard>

      {/* Create / edit product */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? t('products.edit') : t('products.new')}
        subtitle={t('products.subtitle')}
        wide
      >
        <form onSubmit={saveProduct} className="space-y-4">
          {formError && (
            <p className="rounded-xl border border-rose-400/25 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">{formError}</p>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="label">{t('common.name')}</label>
              <input required minLength={2} className="input" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Cold Brew Coffee 250ml" />
            </div>

            <div>
              <label className="label">{t('common.sku')}</label>
              <input className="input font-mono" value={form.sku} onChange={(event) => setForm({ ...form, sku: event.target.value })} placeholder="BEV-001" />
              <p className="mt-1 text-[10px] muted">{t('products.skuHint')}</p>
            </div>

            <div>
              <label className="label">{t('common.category')}</label>
              <input className="input" list="category-list" value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} />
              <datalist id="category-list">
                {categories.map((item) => <option key={item.category} value={item.category} />)}
              </datalist>
            </div>

            <div>
              <label className="label">{t('common.unit')}</label>
              <input className="input" value={form.unit} onChange={(event) => setForm({ ...form, unit: event.target.value })} placeholder={t('products.unitPlaceholder')} />
            </div>

            <div>
              <label className="label">{t('products.barcode')}</label>
              <div className="relative">
                <Barcode size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                <input className="input pl-10 font-mono" value={form.barcode} onChange={(event) => setForm({ ...form, barcode: event.target.value })} placeholder="8901234500011" />
              </div>
            </div>

            <div>
              <label className="label">{t('products.cost')} ({currency})</label>
              <input type="number" min="0" step="0.01" className="input" value={form.costPrice} onChange={(event) => setForm({ ...form, costPrice: event.target.value })} placeholder="0.00" />
            </div>

            <div>
              <label className="label">{t('products.selling')} ({currency})</label>
              <input type="number" min="0" step="0.01" className="input" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} placeholder="0.00" />
            </div>

            {!editing && (
              <div>
                <label className="label">{t('products.openingQty')}</label>
                <input type="number" min="0" step="1" className="input" value={form.stockQty} onChange={(event) => setForm({ ...form, stockQty: event.target.value })} placeholder="0" />
              </div>
            )}

            <div>
              <label className="label">{t('products.reorder')}</label>
              <input type="number" min="0" step="1" className="input" value={form.reorderLevel} onChange={(event) => setForm({ ...form, reorderLevel: event.target.value })} />
            </div>

            <div>
              <label className="label">{t('products.supplier')}</label>
              <select className="input" value={form.supplierId} onChange={(event) => setForm({ ...form, supplierId: event.target.value })}>
                <option value="">{t('common.none')}</option>
                {suppliers.map((supplier) => (
                  <option key={supplier.id} value={supplier.id}>{supplier.name}</option>
                ))}
              </select>
            </div>

            {!editing && (
              <div>
                <label className="label">{t('products.expiryDate')} <span className="normal-case">({t('common.optional')})</span></label>
                <input type="date" className="input" value={form.expiryDate} onChange={(event) => setForm({ ...form, expiryDate: event.target.value })} />
              </div>
            )}

            <label className="flex items-center gap-2.5 self-end rounded-xl border border-white/10 px-3.5 py-2.5 text-xs">
              <input
                type="checkbox"
                checked={form.expiryTracked}
                onChange={(event) => setForm({ ...form, expiryTracked: event.target.checked })}
                className="h-4 w-4 rounded border-white/20 bg-transparent accent-indigo-400"
              />
              {t('products.expiryTracked')}
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="btn btn-ghost" onClick={() => setFormOpen(false)}>{t('common.cancel')}</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? t('common.saving') : t('common.save')}
            </button>
          </div>
        </form>
      </Modal>

      {/* Stock adjustment */}
      <Modal
        open={Boolean(adjusting)}
        onClose={() => setAdjusting(null)}
        title={t('products.adjustTitle')}
        subtitle={adjusting ? `${adjusting.name} · ${adjusting.stock_qty} ${adjusting.unit} on hand` : ''}
      >
        {adjusting && (
          <form onSubmit={saveAdjust} className="space-y-4">
            {adjustError && (
              <p className="rounded-xl border border-rose-400/25 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">{adjustError}</p>
            )}

            <div>
              <label className="label">{t('products.type')}</label>
              <select className="input" value={adjustForm.type} onChange={(event) => setAdjustForm({ ...adjustForm, type: event.target.value })}>
                <option value="in">{t('products.typeIn')}</option>
                <option value="out">{t('products.typeOut')}</option>
                <option value="adjust">{t('products.typeAdjust')}</option>
                <option value="damage">{t('products.typeDamage')}</option>
                <option value="return">{t('products.typeReturn')}</option>
              </select>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label">{adjustForm.type === 'adjust' ? t('products.typeAdjust') : t('common.qty')}</label>
                <input required type="number" min="0" step="1" className="input" value={adjustForm.qty} onChange={(event) => setAdjustForm({ ...adjustForm, qty: event.target.value })} />
              </div>
              <div>
                <label className="label">{t('products.batchNo')}</label>
                <input className="input" value={adjustForm.batchNo} onChange={(event) => setAdjustForm({ ...adjustForm, batchNo: event.target.value })} placeholder="B-2026-01" />
              </div>
            </div>

            {(adjustForm.type === 'in' || adjustForm.type === 'return') && (
              <div>
                <label className="label">{t('products.expiryDate')} <span className="normal-case">({t('common.optional')})</span></label>
                <input type="date" className="input" value={adjustForm.expiryDate} onChange={(event) => setAdjustForm({ ...adjustForm, expiryDate: event.target.value })} />
              </div>
            )}

            <div>
              <label className="label">{t('products.note')}</label>
              <textarea rows={2} className="input resize-none" value={adjustForm.note} onChange={(event) => setAdjustForm({ ...adjustForm, note: event.target.value })} />
            </div>

            <div className="flex justify-end gap-2">
              <button type="button" className="btn btn-ghost" onClick={() => setAdjusting(null)}>{t('common.cancel')}</button>
              <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? t('common.saving') : t('common.save')}</button>
            </div>
          </form>
        )}
      </Modal>

      {/* Scanner */}
      <Modal open={scanOpen} onClose={() => setScanOpen(false)} title={t('products.scanTitle')} subtitle={t('products.scanHint')}>
        <BarcodeScanner onDetected={handleScan} />
      </Modal>

      {notice && (
        <div className="card fixed bottom-5 right-5 z-[90] max-w-sm px-4 py-3 text-xs animate-fade-up">
          {notice}
        </div>
      )}
    </div>
  );
}
