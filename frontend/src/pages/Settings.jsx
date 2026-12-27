import { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Check,
  Copy,
  Globe,
  KeyRound,
  Languages,
  Mail,
  MessageCircle,
  Moon,
  Plug,
  Plus,
  Send,
  Sun,
  Trash2,
  UserPlus,
  Users,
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
import { useTheme } from '../context/ThemeContext.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import { dateTime, initials } from '../lib/format.js';

const EMPTY_STAFF = { name: '', email: '', password: '', role: 'staff', branchId: '' };
const EMPTY_INTEGRATION = { name: '', channel: 'custom' };
const EMPTY_TEST = { channel: 'email', to: '', subject: 'Veltory test', message: 'This is a test notification from Veltory.' };

function CopyField({ label, value }) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <div>
      <label className="label">{label}</label>
      <div className="flex gap-2">
        <input readOnly className="input font-mono text-[10px]" value={value} onFocus={(event) => event.target.select()} />
        <button type="button" onClick={copy} className="btn btn-ghost btn-sm shrink-0" title={t('set.copy')}>
          {copied ? <Check size={13} className="text-emerald-300" /> : <Copy size={13} />}
        </button>
      </div>
    </div>
  );
}

export default function Settings() {
  const { user, setUser } = useAuth();
  const { theme, setTheme } = useTheme();
  const { t, lang, setLang } = useI18n();
  const isAdmin = user?.role === 'admin';

  const companyApi = useApi('/company');
  const staffApi = useApi('/company/staff');
  const branchesApi = useApi('/branches');
  const integrationsApi = useApi('/integrations');
  const notificationsApi = useApi('/ops/notifications');

  const company = companyApi.data?.company;
  const staff = staffApi.data?.staff || [];
  const branches = branchesApi.data?.branches || [];
  const integrations = integrationsApi.data?.integrations || [];
  const notifications = notificationsApi.data?.notifications || [];

  const [form, setForm] = useState({ name: '', currency: 'BDT', taxRate: '0', lowStockAlerts: true, weeklyReport: true });
  const [savingCompany, setSavingCompany] = useState(false);

  const [staffOpen, setStaffOpen] = useState(false);
  const [staffForm, setStaffForm] = useState(EMPTY_STAFF);

  const [integrationOpen, setIntegrationOpen] = useState(false);
  const [integrationForm, setIntegrationForm] = useState(EMPTY_INTEGRATION);
  const [createdIntegration, setCreatedIntegration] = useState(null);

  const [testForm, setTestForm] = useState(EMPTY_TEST);
  const [sendingTest, setSendingTest] = useState(false);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const settings = useMemo(() => company?.settings || {}, [company]);

  useEffect(() => {
    if (!company) return;
    setForm({
      name: company.name || '',
      currency: company.currency || 'BDT',
      taxRate: String(settings.taxRate ?? 0),
      lowStockAlerts: settings.lowStockAlerts !== false,
      weeklyReport: settings.weeklyReport !== false,
    });
  }, [company, settings]);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(''), 3200);
    return () => clearTimeout(timer);
  }, [notice]);

  const reloadAll = () => {
    companyApi.reload();
    staffApi.reload();
    integrationsApi.reload();
    notificationsApi.reload();
  };

  const saveCompany = async (event) => {
    event.preventDefault();
    setSavingCompany(true);
    setError('');
    try {
      const data = await api.patch('/company', {
        name: form.name.trim(),
        currency: form.currency.trim().toUpperCase(),
        settings: {
          taxRate: Number(form.taxRate) || 0,
          lowStockAlerts: form.lowStockAlerts,
          weeklyReport: form.weeklyReport,
          language: lang,
        },
      });
      setUser((current) => ({ ...current, companyName: data.company.name, currency: data.company.currency }));
      setNotice(t('common.saved'));
      companyApi.reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingCompany(false);
    }
  };

  const saveStaff = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api.post('/company/staff', {
        name: staffForm.name.trim(),
        email: staffForm.email.trim(),
        password: staffForm.password,
        role: staffForm.role,
        branchId: staffForm.branchId || null,
      });
      setStaffOpen(false);
      setStaffForm(EMPTY_STAFF);
      setNotice(t('common.saved'));
      reloadAll();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const toggleStaff = async (member) => {
    try {
      await api.patch(`/company/staff/${member.id}`, { isActive: !member.is_active });
      setNotice(t('common.saved'));
      reloadAll();
    } catch (err) {
      setNotice(err.message);
    }
  };

  const changeRole = async (member, role) => {
    try {
      await api.patch(`/company/staff/${member.id}`, { role });
      setNotice(t('common.saved'));
      reloadAll();
    } catch (err) {
      setNotice(err.message);
    }
  };

  const saveIntegration = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const data = await api.post('/integrations', {
        name: integrationForm.name.trim(),
        channel: integrationForm.channel,
      });
      setCreatedIntegration(data.integration);
      setIntegrationOpen(false);
      setIntegrationForm(EMPTY_INTEGRATION);
      setNotice(t('set.integrationCreated'));
      reloadAll();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const toggleIntegration = async (integration) => {
    try {
      await api.patch(`/integrations/${integration.id}`, { isActive: !integration.is_active });
      reloadAll();
    } catch (err) {
      setNotice(err.message);
    }
  };

  const removeIntegration = async (integration) => {
    if (!window.confirm(`Remove ${integration.name}?`)) return;
    try {
      await api.del(`/integrations/${integration.id}`);
      setNotice(t('common.saved'));
      reloadAll();
    } catch (err) {
      setNotice(err.message);
    }
  };

  const sendTest = async (event) => {
    event.preventDefault();
    setSendingTest(true);
    setError('');
    try {
      await api.post('/ops/notifications/send', {
        channel: testForm.channel,
        to: testForm.to.trim(),
        subject: testForm.channel === 'email' ? testForm.subject : undefined,
        message: testForm.message.trim(),
      });
      setNotice(t('common.saved'));
      notificationsApi.reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setSendingTest(false);
    }
  };

  if (companyApi.loading && !company) return <Loader label={t('common.loading')} />;

  return (
    <div className="space-y-5">
      <PageHeader title={t('set.title')} subtitle={t('set.subtitle')} />

      <ErrorNote message={error || companyApi.error} onRetry={reloadAll} />

      <div className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
        <GlassCard className="p-5">
          <div className="flex items-center gap-2">
            <Building2 size={15} className="text-indigo-300" />
            <h2 className="section-title">{t('set.companyInfo')}</h2>
          </div>

          <form onSubmit={saveCompany} className="mt-4 space-y-3.5">
            <div>
              <label className="label">{t('set.companyName')}</label>
              <input
                className="input"
                required
                minLength={2}
                disabled={!isAdmin}
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="label">{t('set.currency')}</label>
                <input
                  className="input font-mono uppercase"
                  maxLength={8}
                  disabled={!isAdmin}
                  value={form.currency}
                  onChange={(event) => setForm({ ...form, currency: event.target.value })}
                />
              </div>
              <div>
                <label className="label">{t('set.taxRate')}</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.5"
                  className="input"
                  disabled={!isAdmin}
                  value={form.taxRate}
                  onChange={(event) => setForm({ ...form, taxRate: event.target.value })}
                />
              </div>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <label className="flex items-center gap-2.5 rounded-xl border border-white/10 px-3.5 py-2.5 text-xs">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-indigo-400"
                  disabled={!isAdmin}
                  checked={form.lowStockAlerts}
                  onChange={(event) => setForm({ ...form, lowStockAlerts: event.target.checked })}
                />
                {t('set.alerts')}
              </label>
              <label className="flex items-center gap-2.5 rounded-xl border border-white/10 px-3.5 py-2.5 text-xs">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-indigo-400"
                  disabled={!isAdmin}
                  checked={form.weeklyReport}
                  onChange={(event) => setForm({ ...form, weeklyReport: event.target.checked })}
                />
                {t('set.weekly')}
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <button type="button" onClick={() => setLang('en')} className={`chip ${lang === 'en' ? 'chip-active' : ''}`}>
                  <Languages size={12} /> {t('set.english')}
                </button>
                <button type="button" onClick={() => setLang('bn')} className={`chip ${lang === 'bn' ? 'chip-active' : ''}`}>
                  <Languages size={12} /> {t('set.bangla')}
                </button>
                <button type="button" onClick={() => setTheme('dark')} className={`chip ${theme === 'dark' ? 'chip-active' : ''}`}>
                  <Moon size={12} /> {t('set.dark')}
                </button>
                <button type="button" onClick={() => setTheme('light')} className={`chip ${theme === 'light' ? 'chip-active' : ''}`}>
                  <Sun size={12} /> {t('set.light')}
                </button>
              </div>

              {isAdmin && (
                <button type="submit" className="btn btn-primary btn-sm" disabled={savingCompany}>
                  {savingCompany ? t('common.saving') : t('set.save')}
                </button>
              )}
            </div>
          </form>
        </GlassCard>

        <GlassCard className="overflow-hidden">
          <div className="flex items-center justify-between gap-2 px-5 pt-5">
            <div className="flex items-center gap-2">
              <Users size={15} className="text-cyan-300" />
              <div>
                <h2 className="section-title">{t('set.staff')}</h2>
                <p className="mt-0.5 text-[10px] muted">{t('set.staffSub')}</p>
              </div>
            </div>
            {isAdmin && (
              <button
                type="button"
                onClick={() => { setStaffForm(EMPTY_STAFF); setStaffOpen(true); }}
                className="btn btn-ghost btn-sm"
              >
                <UserPlus size={13} /> {t('set.addStaff')}
              </button>
            )}
          </div>

          {staffApi.loading ? (
            <Loader label={t('common.loading')} />
          ) : (
            <div className="mt-3 divide-y divide-white/5">
              {staff.map((member) => (
                <div key={member.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                  <span
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[10px] font-bold text-white"
                    style={{ background: member.avatar_color || '#6366f1' }}
                  >
                    {initials(member.name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold">{member.name}</p>
                    <p className="truncate text-[10px] muted">
                      {member.email}{member.branch_name ? ` · ${member.branch_name}` : ''}
                    </p>
                  </div>

                  {isAdmin && member.id !== user?.id ? (
                    <select
                      className="input w-auto py-1 text-[11px]"
                      value={member.role}
                      onChange={(event) => changeRole(member, event.target.value)}
                    >
                      <option value="admin">{t('set.admin')}</option>
                      <option value="staff">{t('set.staffRole')}</option>
                    </select>
                  ) : (
                    <Badge tone={member.role === 'admin' ? 'info' : 'ok'}>{member.role}</Badge>
                  )}

                  <Badge tone={member.is_active ? 'ok' : 'danger'}>
                    {member.is_active ? t('set.active') : t('set.inactive')}
                  </Badge>

                  {isAdmin && member.id !== user?.id && (
                    <button
                      type="button"
                      onClick={() => toggleStaff(member)}
                      className="text-[10px] font-semibold text-rose-300 hover:text-rose-200"
                    >
                      {member.is_active ? t('set.remove') : t('set.active')}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      </div>

      <GlassCard className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <Plug size={15} className="text-violet-300" />
            <div>
              <h2 className="section-title">{t('set.integrationTitle')}</h2>
              <p className="mt-0.5 text-[11px] muted">{t('set.integrationSub')}</p>
            </div>
          </div>
          {isAdmin && (
            <button
              type="button"
              onClick={() => { setIntegrationForm(EMPTY_INTEGRATION); setIntegrationOpen(true); }}
              className="btn btn-ghost btn-sm"
            >
              <Plus size={13} /> {t('set.addIntegration')}
            </button>
          )}
        </div>

        {integrations.length === 0 ? (
          <EmptyState icon={Globe} title={t('set.noIntegrations')} subtitle={t('set.integrationHint')} />
        ) : (
          <div className="mt-4 space-y-3">
            {integrations.map((integration) => (
              <div key={integration.id} className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="grid h-8 w-8 place-items-center rounded-lg border border-violet-400/25 bg-violet-500/10 text-violet-300">
                    <Globe size={14} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold">{integration.name}</p>
                    <p className="text-[10px] capitalize muted">
                      {integration.channel}
                      {integration.last_sync_at ? ` · synced ${dateTime(integration.last_sync_at)}` : ''}
                    </p>
                  </div>
                  <Badge tone={integration.is_active ? 'ok' : 'danger'}>
                    {integration.is_active ? t('set.activeToggle') : t('set.inactive')}
                  </Badge>
                  {isAdmin && (
                    <>
                      <button type="button" onClick={() => toggleIntegration(integration)} className="btn btn-ghost btn-sm">
                        {integration.is_active ? t('set.inactive') : t('set.activeToggle')}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeIntegration(integration)}
                        className="grid h-8 w-8 place-items-center rounded-lg border border-rose-400/20 text-rose-300 hover:bg-rose-500/10"
                        title={t('common.delete')}
                      >
                        <Trash2 size={13} />
                      </button>
                    </>
                  )}
                </div>

                <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                  <CopyField label={t('set.webhook')} value={integration.webhook_url} />
                  <CopyField label={t('set.apiKey')} value={integration.api_key} />
                </div>
              </div>
            ))}
          </div>
        )}

        <p className="mt-3 flex items-start gap-1.5 text-[10px] leading-relaxed muted">
          <KeyRound size={11} className="mt-0.5 shrink-0" /> {t('set.integrationHint')}
        </p>
      </GlassCard>

      <div className="grid gap-4 xl:grid-cols-2">
        <GlassCard className="p-5">
          <div className="flex items-center gap-2">
            <Send size={15} className="text-cyan-300" />
            <div>
              <h2 className="section-title">{t('set.testTitle')}</h2>
              <p className="mt-0.5 text-[11px] muted">{t('set.testSub')}</p>
            </div>
          </div>

          <form onSubmit={sendTest} className="mt-4 space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setTestForm({ ...testForm, channel: 'email' })}
                className={`rounded-lg border px-2 py-2 text-[11px] font-semibold transition ${
                  testForm.channel === 'email'
                    ? 'border-indigo-400/50 bg-indigo-500/15 text-indigo-200'
                    : 'border-white/10 text-slate-400 hover:bg-white/5'
                }`}
              >
                <Mail size={12} className="mr-1 inline" /> {t('set.channelEmail')}
              </button>
              <button
                type="button"
                onClick={() => setTestForm({ ...testForm, channel: 'whatsapp' })}
                className={`rounded-lg border px-2 py-2 text-[11px] font-semibold transition ${
                  testForm.channel === 'whatsapp'
                    ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                    : 'border-white/10 text-slate-400 hover:bg-white/5'
                }`}
              >
                <MessageCircle size={12} className="mr-1 inline" /> {t('set.channelWhatsapp')}
              </button>
            </div>

            <div>
              <label className="label">{t('set.recipient')}</label>
              <input
                required
                className="input"
                placeholder={testForm.channel === 'email' ? 'owner@shop.com' : '+8801700000000'}
                value={testForm.to}
                onChange={(event) => setTestForm({ ...testForm, to: event.target.value })}
              />
            </div>

            {testForm.channel === 'email' && (
              <div>
                <label className="label">{t('set.message')} · subject</label>
                <input
                  className="input"
                  value={testForm.subject}
                  onChange={(event) => setTestForm({ ...testForm, subject: event.target.value })}
                />
              </div>
            )}

            <div>
              <label className="label">{t('set.message')}</label>
              <textarea
                rows={3}
                required
                className="input resize-none"
                value={testForm.message}
                onChange={(event) => setTestForm({ ...testForm, message: event.target.value })}
              />
            </div>

            <button type="submit" className="btn btn-primary w-full" disabled={sendingTest || !isAdmin}>
              {sendingTest ? t('common.saving') : t('set.sendTest')}
            </button>
          </form>
        </GlassCard>

        <GlassCard className="overflow-hidden">
          <div className="px-5 pt-5">
            <h2 className="section-title">{t('set.outbox')}</h2>
          </div>

          {notificationsApi.loading ? (
            <Loader label={t('common.loading')} />
          ) : notifications.length === 0 ? (
            <EmptyState icon={Mail} title={t('set.noOutbox')} subtitle={t('set.testSub')} />
          ) : (
            <div className="mt-3 divide-y divide-white/5">
              {notifications.slice(0, 8).map((item) => (
                <div key={item.id} className="flex items-start gap-3 px-5 py-3">
                  <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-white/10 bg-white/[0.04] text-slate-300">
                    {item.channel === 'whatsapp' ? <MessageCircle size={13} /> : <Mail size={13} />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[11px] font-semibold">{item.recipient}</p>
                    <p className="line-clamp-2 text-[10px] leading-relaxed muted">{item.body}</p>
                    <p className="mt-0.5 text-[9px] uppercase tracking-wider muted">{dateTime(item.created_at)}</p>
                  </div>
                  <Badge tone={item.status === 'sent' ? 'ok' : item.status === 'failed' ? 'danger' : 'warn'}>
                    {t(`status.${item.status}`) === `status.${item.status}` ? item.status : t(`status.${item.status}`)}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      </div>

      <Modal open={staffOpen} onClose={() => setStaffOpen(false)} title={t('set.newStaff')} subtitle={t('set.staffSub')}>
        <form onSubmit={saveStaff} className="space-y-4">
          {error && <p className="rounded-xl border border-rose-400/25 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">{error}</p>}

          <div>
            <label className="label">{t('common.name')}</label>
            <input required minLength={2} className="input" value={staffForm.name} onChange={(event) => setStaffForm({ ...staffForm, name: event.target.value })} />
          </div>

          <div>
            <label className="label">{t('common.email')}</label>
            <input required type="email" className="input" value={staffForm.email} onChange={(event) => setStaffForm({ ...staffForm, email: event.target.value })} />
          </div>

          <div>
            <label className="label">{t('set.password')}</label>
            <input required minLength={8} type="text" className="input font-mono" value={staffForm.password} onChange={(event) => setStaffForm({ ...staffForm, password: event.target.value })} />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label">{t('set.role')}</label>
              <select className="input" value={staffForm.role} onChange={(event) => setStaffForm({ ...staffForm, role: event.target.value })}>
                <option value="staff">{t('set.staffRole')}</option>
                <option value="admin">{t('set.admin')}</option>
              </select>
            </div>
            <div>
              <label className="label">{t('set.branch')} <span className="normal-case">({t('set.branchOptional')})</span></label>
              <select className="input" value={staffForm.branchId} onChange={(event) => setStaffForm({ ...staffForm, branchId: event.target.value })}>
                <option value="">{t('common.none')}</option>
                {branches.map((branch) => (
                  <option key={branch.id} value={branch.id}>{branch.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" className="btn btn-ghost" onClick={() => setStaffOpen(false)}>{t('common.cancel')}</button>
            <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? t('common.saving') : t('common.save')}</button>
          </div>
        </form>
      </Modal>

      <Modal open={integrationOpen} onClose={() => setIntegrationOpen(false)} title={t('set.addIntegration')} subtitle={t('set.integrationSub')}>
        <form onSubmit={saveIntegration} className="space-y-4">
          {error && <p className="rounded-xl border border-rose-400/25 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">{error}</p>}

          <div>
            <label className="label">{t('common.name')}</label>
            <input required minLength={2} className="input" placeholder="My Shopify store" value={integrationForm.name} onChange={(event) => setIntegrationForm({ ...integrationForm, name: event.target.value })} />
          </div>

          <div>
            <label className="label">{t('set.channel')}</label>
            <select className="input" value={integrationForm.channel} onChange={(event) => setIntegrationForm({ ...integrationForm, channel: event.target.value })}>
              <option value="custom">Custom storefront</option>
              <option value="shopify">Shopify</option>
              <option value="woocommerce">WooCommerce</option>
            </select>
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" className="btn btn-ghost" onClick={() => setIntegrationOpen(false)}>{t('common.cancel')}</button>
            <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? t('common.saving') : t('common.save')}</button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(createdIntegration)}
        onClose={() => setCreatedIntegration(null)}
        title={t('set.integrationCreated')}
        subtitle={t('set.integrationHint')}
      >
        {createdIntegration && (
          <div className="space-y-3">
            <CopyField label={t('set.webhook')} value={createdIntegration.webhook_url} />
            <CopyField label={t('set.apiKey')} value={createdIntegration.api_key} />
            <button type="button" onClick={() => setCreatedIntegration(null)} className="btn btn-primary w-full">
              {t('common.close')}
            </button>
          </div>
        )}
      </Modal>

      {notice && (
        <div className="card fixed bottom-5 right-5 z-[90] max-w-sm px-4 py-3 text-xs animate-fade-up">{notice}</div>
      )}
    </div>
  );
}
