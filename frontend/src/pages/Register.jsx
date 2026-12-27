import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Building2, Eye, EyeOff, Loader2, Lock, Mail, User } from 'lucide-react';
import AuthShell from '../components/AuthShell.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useI18n } from '../context/I18nContext.jsx';

export default function Register() {
  const { register } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();

  const [form, setForm] = useState({ companyName: '', name: '', email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const update = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await register({
        companyName: form.companyName.trim(),
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
      });
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell>
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-indigo-300/80">
          {t('auth.accountCreated')}
        </p>
        <h2 className="mt-2 font-display text-2xl font-bold tracking-tight">{t('auth.createAccount')}</h2>
        <p className="mt-1.5 text-sm muted">{t('auth.createSub')}</p>
      </div>

      {error && (
        <div className="mt-5 rounded-xl border border-rose-400/25 bg-rose-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-rose-200">
          {error}
        </div>
      )}

      <form className="mt-6 space-y-4" onSubmit={submit}>
        <div>
          <label className="label" htmlFor="companyName">{t('auth.companyName')}</label>
          <div className="relative">
            <Building2 size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              id="companyName"
              required
              minLength={2}
              className="input pl-10"
              placeholder="Rahman General Store"
              value={form.companyName}
              onChange={update('companyName')}
            />
          </div>
        </div>

        <div>
          <label className="label" htmlFor="name">{t('auth.fullName')}</label>
          <div className="relative">
            <User size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              id="name"
              required
              minLength={2}
              className="input pl-10"
              placeholder="Arif Rahman"
              value={form.name}
              onChange={update('name')}
            />
          </div>
        </div>

        <div>
          <label className="label" htmlFor="email">{t('auth.email')}</label>
          <div className="relative">
            <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              className="input pl-10"
              placeholder="you@company.com"
              value={form.email}
              onChange={update('email')}
            />
          </div>
        </div>

        <div>
          <label className="label" htmlFor="password">{t('auth.password')}</label>
          <div className="relative">
            <Lock size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              required
              minLength={8}
              autoComplete="new-password"
              className="input px-10"
              placeholder={t('auth.passwordHint')}
              value={form.password}
              onChange={update('password')}
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              className="absolute right-2.5 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-md text-slate-500 transition hover:bg-white/10 hover:text-slate-300"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          </div>
          <p className="mt-1.5 text-[10px] muted">{t('auth.passwordHint')}</p>
        </div>

        <button type="submit" className="btn btn-primary w-full" disabled={busy}>
          {busy ? <Loader2 size={16} className="animate-spin" /> : null}
          {busy ? t('common.saving') : t('auth.signUp')}
          {!busy && <ArrowRight size={16} />}
        </button>
      </form>

      <p className="mt-6 text-center text-xs muted">
        {t('auth.haveAccount')}{' '}
        <Link to="/login" className="font-semibold text-indigo-300 underline-offset-4 hover:underline">
          {t('auth.signIn')}
        </Link>
      </p>
    </AuthShell>
  );
}
