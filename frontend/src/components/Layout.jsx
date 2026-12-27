import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  BarChart3,
  ChevronDown,
  GitBranch,
  History,
  Languages,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Package,
  ScanLine,
  Settings,
  Sparkles,
  Sun,
  Truck,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import { flushQueue, getQueue } from '../lib/api.js';
import { initials } from '../lib/format.js';
import Logo from './Logo.jsx';

const WORKSPACE = [
  { to: '/dashboard', key: 'nav.dashboard', icon: LayoutDashboard, end: true },
  { to: '/products', key: 'nav.products', icon: Package },
  { to: '/pos', key: 'nav.pos', icon: ScanLine },
  { to: '/suppliers', key: 'nav.suppliers', icon: Truck },
  { to: '/branches', key: 'nav.branches', icon: GitBranch },
];

const INTELLIGENCE = [
  { to: '/reports', key: 'nav.reports', icon: BarChart3 },
  { to: '/assistant', key: 'nav.assistant', icon: Sparkles },
  { to: '/activity', key: 'nav.activity', icon: History },
];

const TITLES = {
  '/dashboard': 'nav.dashboard',
  '/products': 'nav.products',
  '/pos': 'nav.pos',
  '/suppliers': 'nav.suppliers',
  '/branches': 'nav.branches',
  '/reports': 'nav.reports',
  '/assistant': 'nav.assistant',
  '/activity': 'nav.activity',
  '/settings': 'nav.settings',
};

function NavItem({ item, onNavigate }) {
  const { t } = useI18n();
  const Icon = item.icon;
  return (
    <NavLink
      to={item.to}
      end={item.end}
      onClick={onNavigate}
      className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`}
    >
      <Icon size={17} strokeWidth={1.9} />
      <span className="truncate">{t(item.key)}</span>
    </NavLink>
  );
}

function SidebarContent({ onNavigate }) {
  const { user, logout } = useAuth();
  const { t } = useI18n();

  return (
    <div className="no-scrollbar flex h-full flex-col gap-5 overflow-y-auto px-4 py-5">
      <div className="flex items-center justify-between">
        <Logo />
        <button
          type="button"
          onClick={onNavigate}
          className="grid h-9 w-9 place-items-center rounded-lg border border-white/10 text-slate-300 lg:hidden"
          aria-label="Close menu"
        >
          <X size={16} />
        </button>
      </div>

      <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5">
        <p className="text-[9px] font-semibold uppercase tracking-[0.2em] muted">{t('nav.workspace')}</p>
        <p className="mt-0.5 truncate text-sm font-semibold">{user?.companyName || 'Veltory'}</p>
      </div>

      <nav className="space-y-1" aria-label="Workspace">
        {WORKSPACE.map((item) => (
          <NavItem key={item.to} item={item} onNavigate={onNavigate} />
        ))}
      </nav>

      <div>
        <p className="px-3 text-[9px] font-semibold uppercase tracking-[0.2em] muted">{t('nav.intelligence')}</p>
        <nav className="mt-2 space-y-1" aria-label="Intelligence">
          {INTELLIGENCE.map((item) => (
            <NavItem key={item.to} item={item} onNavigate={onNavigate} />
          ))}
        </nav>
      </div>

      <div className="mt-auto space-y-2">
        <NavItem item={{ to: '/settings', key: 'nav.settings', icon: Settings }} onNavigate={onNavigate} />

        <div className="relative overflow-hidden rounded-2xl border border-indigo-400/25 bg-gradient-to-br from-indigo-500/15 via-violet-500/10 to-cyan-400/10 p-3.5">
          <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-cyan-400/20 blur-2xl" />
          <Sparkles size={16} className="text-cyan-300" />
          <p className="mt-2 text-xs font-semibold">{t('nav.copilot')}</p>
          <p className="mt-0.5 text-[11px] leading-relaxed muted">{t('nav.copilotSub')}</p>
          <Link
            to="/assistant"
            onClick={onNavigate}
            className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-200 transition hover:text-white"
          >
            {t('nav.openCopilot')} <ArrowRight size={12} />
          </Link>
        </div>

        <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5">
          <span
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[11px] font-bold text-white"
            style={{ background: user?.avatarColor || '#6366f1' }}
          >
            {initials(user?.name || 'V')}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold">{user?.name}</p>
            <p className="truncate text-[10px] capitalize muted">{user?.role}</p>
          </div>
          <button
            type="button"
            onClick={logout}
            className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition hover:bg-white/10 hover:text-rose-300"
            title={t('nav.logout')}
          >
            <LogOut size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Layout() {
  const { user, logout } = useAuth();
  const { theme, toggle: toggleTheme } = useTheme();
  const { lang, toggle: toggleLang, t } = useI18n();
  const location = useLocation();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [online, setOnline] = useState(navigator.onLine);
  const [queued, setQueued] = useState(getQueue().length);
  const profileRef = useRef(null);

  useEffect(() => {
    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);
    const handleQueue = () => setQueued(getQueue().length);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('veltory:queue', handleQueue);
    window.addEventListener('veltory:synced', handleQueue);

    if (navigator.onLine) flushQueue().catch(() => {});

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('veltory:queue', handleQueue);
      window.removeEventListener('veltory:synced', handleQueue);
    };
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setProfileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handler = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const currentTitle = TITLES[location.pathname] ? t(TITLES[location.pathname]) : t('nav.dashboard');

  return (
    <div className="min-h-screen">
      <div className="app-bg" aria-hidden="true">
        <div
          className="aurora animate-drift"
          style={{ width: 540, height: 540, left: '-10%', top: '-14%', background: 'radial-gradient(circle, rgba(56,189,248,0.22), transparent 65%)' }}
        />
        <div
          className="aurora animate-drift"
          style={{ width: 620, height: 620, right: '-12%', top: '8%', background: 'radial-gradient(circle, rgba(168,85,247,0.18), transparent 65%)', animationDelay: '-6s' }}
        />
        <div
          className="aurora animate-drift"
          style={{ width: 520, height: 520, left: '30%', bottom: '-20%', background: 'radial-gradient(circle, rgba(99,102,241,0.16), transparent 65%)', animationDelay: '-11s' }}
        />
      </div>

      <aside
        className="fixed inset-y-0 left-0 z-40 hidden w-[272px] flex-col border-r lg:flex"
        style={{ borderColor: 'var(--border)', background: 'var(--bg-soft)' }}
      >
        <SidebarContent onNavigate={() => {}} />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside
            className="absolute inset-y-0 left-0 w-[284px] border-r shadow-2xl"
            style={{ borderColor: 'var(--border)', background: 'var(--bg-soft)' }}
          >
            <SidebarContent onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}

      <div className="lg:pl-[272px]">
        <header
          className="sticky top-0 z-30 border-b"
          style={{
            borderColor: 'var(--border)',
            background: 'color-mix(in srgb, var(--bg) 78%, transparent)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
          }}
        >
          <div className="mx-auto flex h-[64px] w-full max-w-[1400px] items-center gap-3 px-4 sm:px-6 lg:px-8">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="grid h-9 w-9 place-items-center rounded-lg border border-white/10 text-slate-300 lg:hidden"
              aria-label="Open menu"
            >
              <Menu size={17} />
            </button>

            <div className="hidden min-w-0 items-center gap-2 text-xs sm:flex">
              <span className="muted">{t('app.name')}</span>
              <span className="text-slate-600">/</span>
              <span className="truncate font-semibold">{currentTitle}</span>
            </div>

            <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
              <span
                className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold sm:inline-flex ${
                  online ? 'border-emerald-400/25 bg-emerald-500/10 text-emerald-300' : 'border-amber-400/25 bg-amber-500/10 text-amber-300'
                }`}
              >
                {online ? <Wifi size={11} /> : <WifiOff size={11} />}
                {online ? t('pos.online') : t('pos.offline')}
              </span>

              {queued > 0 && (
                <button
                  type="button"
                  onClick={() => navigate('/pos')}
                  className="inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-500/10 px-2.5 py-1 text-[10px] font-semibold text-amber-300"
                  title="Offline sales waiting to sync"
                >
                  {queued} {t('pos.queue')}
                </button>
              )}

              <button
                type="button"
                onClick={toggleLang}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/10 px-2.5 text-[11px] font-semibold text-slate-300 transition hover:bg-white/5"
                title="Switch language"
              >
                <Languages size={14} />
                {lang === 'en' ? 'EN' : 'বাং'}
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                className="grid h-9 w-9 place-items-center rounded-lg border border-white/10 text-slate-300 transition hover:bg-white/5"
                title="Toggle theme"
              >
                {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
              </button>

              <Link
                to="/activity"
                className="hidden h-9 w-9 place-items-center rounded-lg border border-white/10 text-slate-300 transition hover:bg-white/5 sm:grid"
                title={t('nav.activity')}
              >
                <Activity size={15} />
              </Link>

              <div className="relative" ref={profileRef}>
                <button
                  type="button"
                  onClick={() => setProfileOpen((open) => !open)}
                  className="flex items-center gap-2 rounded-lg border border-white/10 py-1 pl-1 pr-2 transition hover:bg-white/5"
                >
                  <span
                    className="grid h-7 w-7 place-items-center rounded-md text-[10px] font-bold text-white"
                    style={{ background: user?.avatarColor || '#6366f1' }}
                  >
                    {initials(user?.name || 'V')}
                  </span>
                  <span className="hidden max-w-[110px] truncate text-xs font-semibold md:block">{user?.name}</span>
                  <ChevronDown size={13} className="text-slate-400" />
                </button>

                {profileOpen && (
                  <div className="card absolute right-0 top-full z-50 mt-2 w-60 overflow-hidden p-2 animate-fade-up">
                    <div className="border-b border-white/10 px-2.5 pb-2.5 pt-1">
                      <p className="truncate text-sm font-semibold">{user?.name}</p>
                      <p className="truncate text-[11px] muted">{user?.email}</p>
                      <p className="mt-1.5 inline-flex rounded-full border border-indigo-400/25 bg-indigo-500/10 px-2 py-0.5 text-[10px] font-semibold capitalize text-indigo-300">
                        {user?.role} · {user?.companyName}
                      </p>
                    </div>
                    <Link to="/settings" className="mt-1 flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-slate-300 transition hover:bg-white/5">
                      <Settings size={14} /> {t('nav.settings')}
                    </Link>
                    <button
                      type="button"
                      onClick={logout}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-rose-300 transition hover:bg-rose-500/10"
                    >
                      <LogOut size={14} /> {t('nav.logout')}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
