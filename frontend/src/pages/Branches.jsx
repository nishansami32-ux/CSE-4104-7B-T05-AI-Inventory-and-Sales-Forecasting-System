import { useState } from 'react';
import {
  ArrowRightLeft,
  Building2,
  Check,
  MapPin,
  Package,
  Phone,
  Plus,
  Users,
  X,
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
import { dateShort, number } from '../lib/format.js';

const EMPTY_BRANCH = { name: '', address: '', phone: '' };
const EMPTY_TRANSFER = { fromBranch: '', toBranch: '', productId: '', qty: '', note: '' };

export default function Branches() {
  const { user } = useAuth();
  const { t } = useI18n();
  const isAdmin = user?.role === 'admin';

  const branchesApi = useApi('/branches');
  const transfersApi = useApi('/transfers');
  const productsApi = useApi('/products');

  const branches = branchesApi.data?.branches || [];
  const transfers = transfersApi.data?.transfers || [];
  const products = productsApi.data?.products || [];

  const [branchOpen, setBranchOpen] = useState(false);
  const [branchForm, setBranchForm] = useState(EMPTY_BRANCH);
  const [transferForm, setTransferForm] = useState(EMPTY_TRANSFER);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const reloadAll = () => {
    branchesApi.reload();
    transfersApi.reload();
    productsApi.reload();
  };

  const saveBranch = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api.post('/branches', {
        name: branchForm.name.trim(),
        address: branchForm.address || null,
        phone: branchForm.phone || null,
      });
      setBranchOpen(false);
      setBranchForm(EMPTY_BRANCH);
      setNotice(t('common.saved'));
      reloadAll();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const createTransfer = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api.post('/transfers', {
        fromBranch: transferForm.fromBranch,
        toBranch: transferForm.toBranch,
        note: transferForm.note || null,
        items: [{ productId: transferForm.productId, qty: Number(transferForm.qty) }],
      });
      setTransferForm(EMPTY_TRANSFER);
      setNotice(t('common.saved'));
      reloadAll();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const completeTransfer = async (transfer) => {
    try {
      await api.patch(`/transfers/${transfer.id}/complete`, {});
      setNotice(t('common.saved'));
      reloadAll();
    } catch (err) {
      setNotice(err.message);
    }
  };

  const cancelTransfer = async (transfer) => {
    try {
      await api.patch(`/transfers/${transfer.id}/cancel`, {});
      setNotice(t('common.saved'));
      reloadAll();
    } catch (err) {
      setNotice(err.message);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t('br.title')}
        subtitle={t('br.subtitle')}
        actions={
          isAdmin && (
            <button type="button" onClick={() => { setBranchForm(EMPTY_BRANCH); setBranchOpen(true); }} className="btn btn-primary btn-sm">
              <Plus size={15} /> {t('br.add')}
            </button>
          )
        }
      />

      <ErrorNote message={branchesApi.error || transfersApi.error} onRetry={reloadAll} />

      {branchesApi.loading ? (
        <Loader label={t('common.loading')} />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {branches.map((branch) => (
            <GlassCard key={branch.id} className="card-hover relative overflow-hidden p-4">
              {branch.is_default && (
                <span className="absolute right-3 top-3">
                  <Badge tone="info">{t('br.default')}</Badge>
                </span>
              )}
              <span className="grid h-10 w-10 place-items-center rounded-xl border border-white/10 bg-gradient-to-br from-indigo-500/15 to-cyan-400/10 text-indigo-300">
                <Building2 size={17} />
              </span>
              <p className="mt-3 text-sm font-semibold">{branch.name}</p>
              <p className="mt-1 flex items-start gap-1.5 text-[11px] leading-relaxed muted">
                <MapPin size={11} className="mt-0.5 shrink-0" /> {branch.address || '—'}
              </p>
              {branch.phone && (
                <p className="mt-1 flex items-center gap-1.5 text-[11px] muted"><Phone size={11} /> {branch.phone}</p>
              )}

              <div className="mt-4 grid grid-cols-3 gap-2 border-t border-white/10 pt-3 text-center">
                <div>
                  <p className="font-display text-sm font-bold">{number(branch.units)}</p>
                  <p className="text-[9px] uppercase tracking-wider muted">{t('br.units')}</p>
                </div>
                <div>
                  <p className="font-display text-sm font-bold">{number(branch.products)}</p>
                  <p className="text-[9px] uppercase tracking-wider muted">{t('br.products')}</p>
                </div>
                <div>
                  <p className="font-display text-sm font-bold">{number(branch.staff)}</p>
                  <p className="text-[9px] uppercase tracking-wider muted">{t('br.staff')}</p>
                </div>
              </div>
            </GlassCard>
          ))}
        </div>
      )}

      <div className="grid gap-4 xl:grid-cols-[1fr_1.4fr]">
        <GlassCard className="p-5">
          <div className="flex items-center gap-2">
            <ArrowRightLeft size={15} className="text-cyan-300" />
            <h2 className="section-title">{t('br.transferTitle')}</h2>
          </div>
          <p className="mt-0.5 text-[11px] muted">{t('br.transferSub')}</p>

          <form onSubmit={createTransfer} className="mt-4 space-y-3">
            {error && <p className="rounded-lg border border-rose-400/25 bg-rose-500/10 px-3 py-2 text-[11px] text-rose-200">{error}</p>}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">{t('br.from')}</label>
                <select required className="input" value={transferForm.fromBranch} onChange={(event) => setTransferForm({ ...transferForm, fromBranch: event.target.value })}>
                  <option value="">—</option>
                  {branches.map((branch) => <option key={branch.id} value={branch.id}>{branch.name}</option>)}
                </select>
              </div>
              <div>
                <label className="label">{t('br.to')}</label>
                <select required className="input" value={transferForm.toBranch} onChange={(event) => setTransferForm({ ...transferForm, toBranch: event.target.value })}>
                  <option value="">—</option>
                  {branches.map((branch) => <option key={branch.id} value={branch.id}>{branch.name}</option>)}
                </select>
              </div>
            </div>

            <div>
              <label className="label">{t('br.product')}</label>
              <select required className="input" value={transferForm.productId} onChange={(event) => setTransferForm({ ...transferForm, productId: event.target.value })}>
                <option value="">—</option>
                {products.map((product) => (
                  <option key={product.id} value={product.id}>{product.name} · {product.stock_qty} {product.unit}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">{t('br.qty')}</label>
                <input required type="number" min="1" className="input" value={transferForm.qty} onChange={(event) => setTransferForm({ ...transferForm, qty: event.target.value })} />
              </div>
              <div>
                <label className="label">{t('br.note')}</label>
                <input className="input" value={transferForm.note} onChange={(event) => setTransferForm({ ...transferForm, note: event.target.value })} />
              </div>
            </div>

            <button type="submit" className="btn btn-primary w-full" disabled={busy}>
              {busy ? t('common.saving') : t('br.create')}
            </button>
          </form>
        </GlassCard>

        <GlassCard className="overflow-hidden">
          <div className="flex items-center justify-between px-5 pt-5">
            <h2 className="section-title">{t('br.transfers')}</h2>
            <span className="text-[11px] muted">{transfers.length}</span>
          </div>

          {transfersApi.loading ? (
            <Loader label={t('common.loading')} />
          ) : transfers.length === 0 ? (
            <EmptyState icon={ArrowRightLeft} title={t('br.noTransfers')} subtitle={t('br.transferSub')} />
          ) : (
            <div className="mt-3 divide-y divide-white/5">
              {transfers.map((transfer) => (
                <div key={transfer.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold">
                      {transfer.from_branch_name} <span className="text-slate-500">→</span> {transfer.to_branch_name}
                    </p>
                    <p className="mt-0.5 text-[10px] muted">
                      {transfer.item_count} {t('sup.items')} · {transfer.total_qty} {t('common.qty')} · {dateShort(transfer.created_at)}
                    </p>
                  </div>
                  <Badge tone={transfer.status === 'completed' ? 'ok' : transfer.status === 'cancelled' ? 'danger' : 'warn'}>
                    {t(`br.${transfer.status}`)}
                  </Badge>
                  {transfer.status === 'pending' && (
                    <div className="flex gap-1.5">
                      <button type="button" onClick={() => completeTransfer(transfer)} className="btn btn-ghost btn-sm">
                        <Check size={12} /> {t('br.complete')}
                      </button>
                      {isAdmin && (
                        <button type="button" onClick={() => cancelTransfer(transfer)} className="grid h-8 w-8 place-items-center rounded-lg border border-rose-400/20 text-rose-300 hover:bg-rose-500/10" title={t('br.cancel')}>
                          <X size={13} />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      </div>

      <Modal open={branchOpen} onClose={() => setBranchOpen(false)} title={t('br.new')} subtitle={t('br.subtitle')}>
        <form onSubmit={saveBranch} className="space-y-4">
          {error && <p className="rounded-xl border border-rose-400/25 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">{error}</p>}
          <div>
            <label className="label">{t('br.name')}</label>
            <input required className="input" value={branchForm.name} onChange={(event) => setBranchForm({ ...branchForm, name: event.target.value })} />
          </div>
          <div>
            <label className="label">{t('br.address')}</label>
            <input className="input" value={branchForm.address} onChange={(event) => setBranchForm({ ...branchForm, address: event.target.value })} />
          </div>
          <div>
            <label className="label">{t('br.phone')}</label>
            <input className="input" value={branchForm.phone} onChange={(event) => setBranchForm({ ...branchForm, phone: event.target.value })} />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" className="btn btn-ghost" onClick={() => setBranchOpen(false)}>{t('common.cancel')}</button>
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
