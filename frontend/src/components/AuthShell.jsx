import { Check, Languages, Moon, ScanLine, Sparkles, Sun, TrendingUp } from 'lucide-react';
import { useI18n } from '../context/I18nContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import Logo from './Logo.jsx';

const BARS = [34, 46, 40, 58, 52, 66, 61, 74, 70, 84, 80, 92];

export default function AuthShell({ children }) {
  const { t, lang, toggle: toggleLang } = useI18n();
  const { theme, toggle: toggleTheme } = useTheme();

  const points = [t('auth.point1'), t('auth.point2'), t('auth.point3')];

  return (
    <div className="relative min-h-screen overflow-hidden">
      <div className="app-bg" aria-hidden="true">
        <div
          className="aurora animate-drift"
          style={{ width: 620, height: 620, left: '-12%', top: '-16%', background: 'radial-gradient(circle, rgba(56,189,248,0.26), transparent 65%)' }}
        />
        <div
          className="aurora animate-drift"
          style={{ width: 680, height: 680, right: '-18%', top: '10%', background: 'radial-gradient(circle, rgba(168,85,247,0.22), transparent 65%)', animationDelay: '-7s' }}
        />
      </div>

      <div className="absolute right-4 top-4 z-20 flex items-center gap-2 sm:right-6 sm:top-6">
        <button
          type="button"
          onClick={toggleLang}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 text-[11px] font-semibold text-slate-300 backdrop-blur transition hover:bg-white/10"
        >
          <Languages size={14} /> {lang === 'en' ? 'EN' : 'বাং'}
        </button>
        <button
          type="button"
          onClick={toggleTheme}
          className="grid h-9 w-9 place-items-center rounded-lg border border-white/10 bg-white/5 text-slate-300 backdrop-blur transition hover:bg-white/10"
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
        </button>
      </div>

      <div className="relative mx-auto grid min-h-screen w-full max-w-7xl grid-cols-1 lg:grid-cols-[1.05fr_0.95fr]">
        <section className="relative hidden flex-col justify-between p-10 lg:flex xl:p-14">
          <Logo />

          <div className="max-w-lg">
            <span className="inline-flex items-center gap-2 rounded-full border border-indigo-400/25 bg-indigo-500/10 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-indigo-200">
              <Sparkles size={12} /> Veltory Intelligence
            </span>

            <h1 className="mt-6 font-display text-[52px] font-bold leading-[1.04] tracking-tight xl:text-[62px]">
              {t('auth.brandLine1')}
              <br />
              <span className="text-gradient">{t('auth.brandLine2')}</span>
            </h1>

            <p className="mt-5 max-w-md text-sm leading-relaxed muted">{t('auth.brandSub')}</p>

            <ul className="mt-8 space-y-3">
              {points.map((point) => (
                <li key={point} className="flex items-start gap-2.5 text-sm text-slate-300">
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border border-emerald-400/25 bg-emerald-500/10 text-emerald-300">
                    <Check size={11} strokeWidth={3} />
                  </span>
                  {point}
                </li>
              ))}
            </ul>

            <div className="card mt-10 w-full max-w-[340px] animate-floaty p-4" style={{ transform: 'rotate(-2deg)' }}>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-300">
                  <TrendingUp size={13} className="text-cyan-300" /> Demand forecast
                </span>
                <span className="badge badge-ok">+18.4%</span>
              </div>
              <div className="mt-4 flex h-20 items-end gap-1.5">
                {BARS.map((height, index) => (
                  <div
                    key={index}
                    className="flex-1 rounded-t-[3px] bg-gradient-to-t from-indigo-500/25 to-cyan-300/80"
                    style={{ height: `${height}%`, opacity: 0.45 + index * 0.045 }}
                  />
                ))}
              </div>
              <div className="mt-3 flex items-center justify-between text-[10px] muted">
                <span>Next 14 days</span>
                <span className="inline-flex items-center gap-1 text-cyan-300">
                  <ScanLine size={11} /> AI modelled
                </span>
              </div>
            </div>
          </div>

          <p className="text-[11px] muted">{t('auth.trusted')}</p>
        </section>

        <section className="flex items-center justify-center px-4 py-10 sm:px-8">
          <div className="w-full max-w-md">
            <div className="mb-7 flex items-center justify-between lg:hidden">
              <Logo size={38} />
            </div>

            <div className="card p-6 animate-fade-up sm:p-8">{children}</div>

            <p className="mt-6 text-center text-[11px] muted">
              © {new Date().getFullYear()} Veltory · AI Inventory OS
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
