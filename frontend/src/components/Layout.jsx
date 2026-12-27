import { useState } from 'react'
import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  LayoutDashboard, Package, Warehouse, ShoppingCart, BarChart3,
  Bot, Truck, History, Settings, Menu, X, LogOut, ScanLine,
  Sun, Moon, Languages
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useTheme } from '../contexts/ThemeContext'
import { useLanguage } from '../contexts/LanguageContext'

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'dashboard' },
  { to: '/products', icon: Package, label: 'products' },
  { to: '/inventory', icon: Warehouse, label: 'inventory' },
  { to: '/pos', icon: ShoppingCart, label: 'sales' },
  { to: '/scanner', icon: ScanLine, label: 'Scanner' },
  { to: '/reports', icon: BarChart3, label: 'reports' },
  { to: '/ai', icon: Bot, label: 'aiChat' },
  { to: '/suppliers', icon: Truck, label: 'suppliers' },
  { to: '/activity', icon: History, label: 'activity' },
  { to: '/settings', icon: Settings, label: 'settings' },
]

export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { user, logout } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const { t, toggleLang, lang } = useLanguage()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-veltory-deep">
      {/* Mobile overlay */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-40 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <aside className={`
        fixed lg:sticky top-0 left-0 z-50 h-screen w-64
        glass-strong border-r border-slate-200/50 dark:border-slate-700/50
        flex flex-col transition-transform duration-300
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        {/* Logo */}
        <div className="p-5 flex items-center gap-3 border-b border-slate-200/50 dark:border-slate-700/50">
          <img src="/logo.png" alt="Veltory" className="h-10 w-auto" />
          <div className="flex-1 min-w-0">
            <h1 className="font-bold text-lg text-slate-900 dark:text-white truncate">Veltory</h1>
            <p className="text-xs text-teal-600 dark:text-teal-400 truncate">Intelligent Inventory</p>
          </div>
          <button className="lg:hidden p-1" onClick={() => setSidebarOpen(false)}>
            <X size={20} />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {navItems.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            >
              <item.icon size={20} />
              <span>{t(item.label) || item.label}</span>
            </NavLink>
          ))}
        </nav>

        {/* User */}
        <div className="p-4 border-t border-slate-200/50 dark:border-slate-700/50">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-teal-400 to-emerald-600 flex items-center justify-center text-white font-bold text-sm">
              {user?.name?.[0]?.toUpperCase() || 'U'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{user?.name}</p>
              <p className="text-xs text-slate-500 truncate capitalize">{user?.role}</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={toggleTheme} className="btn-ghost flex-1 justify-center flex items-center gap-1 text-xs">
              {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
            </button>
            <button onClick={toggleLang} className="btn-ghost flex-1 justify-center flex items-center gap-1 text-xs">
              <Languages size={14} /> {lang.toUpperCase()}
            </button>
            <button onClick={handleLogout} className="btn-ghost text-red-500 hover:bg-red-500/10">
              <LogOut size={14} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar mobile */}
        <header className="lg:hidden sticky top-0 z-30 glass border-b border-slate-200/50 dark:border-slate-700/50 px-4 py-3 flex items-center gap-3">
          <button onClick={() => setSidebarOpen(true)} className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
            <Menu size={22} />
          </button>
          <img src="/logo.png" alt="Veltory" className="h-8" />
        </header>

        <main className="flex-1 p-4 md:p-6 lg:p-8 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
