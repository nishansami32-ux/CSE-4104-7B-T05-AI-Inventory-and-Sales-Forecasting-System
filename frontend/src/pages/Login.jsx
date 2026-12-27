import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Loader2, Lock, Mail } from 'lucide-react';
import AuthShell from '../components/AuthShell.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useI18n } from '../context/I18nContext.jsx';

export default function Login() {
  const { login, facebookLogin } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();

  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const update = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await login(form.email.trim(), form.password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const fillDemo = () => {
    setForm({ email: 'admin@veltory.app', password: 'Admin@123' });
    setError('');
  };

  const handleFacebook = async () => {
    const appId = import.meta.env.VITE_FACEBOOK_APP_ID;
    if (!appId) {
      setError(t('auth.fbUnavailable'));
      return;
    }
    try {
      setError('');
      if (!window.FB) {
        await new Promise((resolve, reject) => {
          const script = document.createElement('script');
          script.src = 'https://connect.facebook.net/en_US/sdk.js';
          script.async = true;
          script.onload = resolve;
          script.onerror = reject;
          document.body.appendChild(script);
        });
        window.FB.init({ appId, cookie: true, xfbml: false, version: 'v19.0' });
      }
      window.FB.login((response) => {
        if (response.authResponse?.accessToken) {
          facebookLogin({ accessToken: response.authResponse.accessToken })
            .then(() => navigate('/dashboard'))
            .catch((err) => setError(err.message));
        }
      }, { scope: 'email,public_profile' });
    } catch {
      setError(t('auth.fbUnavailable'));
    }
  };

  return (
    <AuthShell>
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-indigo-300/80">
          {t('auth.welcomeBack')}
        </p>
        <h2 className="mt-2 font-display text-2xl font-bold tracking-tight">{t('auth.signIn')}</h2>
        <p className="mt-1.5 text-sm muted">{t('auth.signInSub')}</p>
      </div>

      {error && (
        <div className="mt-5 rounded-xl border border-rose-400/25 bg-rose-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-rose-200">
          {error}
        </div>
      )}

      <form className="mt-6 space-y-4" onSubmit={submit}>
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
              autoComplete="current-password"
              className="input px-10"
              placeholder="••••••••"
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
        </div>

        <button type="submit" className="btn btn-primary w-full" disabled={busy}>
          {busy ? <Loader2 size={16} className="animate-spin" /> : null}
          {busy ? t('auth.signingIn') : t('auth.signIn')}
          {!busy && <ArrowRight size={16} />}
        </button>
      </form>

      <button
        type="button"
        onClick={fillDemo}
        className="mt-3 w-full rounded-xl border border-dashed border-white/15 bg-white/[0.02] px-4 py-2.5 text-left transition hover:border-indigo-400/40 hover:bg-indigo-500/5"
      >
        <span className="block text-[11px] font-semibold text-indigo-200">{t('auth.demoTitle')}</span>
        <span className="mt-0.5 block text-[10px] muted">{t('auth.demoHint')}</span>
      </button>

      <div className="my-5 flex items-center gap-3">
        <span className="h-px flex-1 bg-white/10" />
        <span className="text-[10px] font-medium uppercase tracking-[0.2em] muted">{t('auth.or')}</span>
        <span className="h-px flex-1 bg-white/10" />
      </div>

      <button type="button" onClick={handleFacebook} className="btn btn-ghost w-full">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="#1877F2" aria-hidden="true">
          <path d="M24 12.07C24 5.4 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.05V9.41c0-3.02 1.79-4.69 4.53-4.69 1.31 0 2.68.24 2.68.24v2.95h-1.51c-1.49 0-1.95.93-1.95 1.88v2.28h3.32l-.53 3.49h-2.79V24C19.61 23.1 24 18.1 24 12.07Z" />
        </svg>
        {t('auth.facebook')}
      </button>

      <p className="mt-6 text-center text-xs muted">
        {t('auth.noAccount')}{' '}
        <Link to="/register" className="font-semibold text-indigo-300 underline-offset-4 hover:underline">
          {t('auth.signUp')}
        </Link>
      </p>
    </AuthShell>
  );
}
