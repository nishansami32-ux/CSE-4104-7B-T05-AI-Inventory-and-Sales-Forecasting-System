import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts'
import { Package, ShoppingCart, AlertTriangle, DollarSign, TrendingUp } from 'lucide-react'
import api from '../services/api'
import { useLanguage } from '../contexts/LanguageContext'
import { useAuth } from '../contexts/AuthContext'

const StatCard = ({ icon: Icon, label, value, color, delay }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay, duration: 0.4 }}
    className="glass rounded-2xl p-5 card-3d"
  >
    <div className="flex items-start justify-between">
      <div>
        <p className="text-sm text-slate-500 dark:text-slate-400">{label}</p>
        <p className="text-2xl font-bold mt-1 text-slate-900 dark:text-white">{value}</p>
      </div>
      <div className={`p-3 rounded-xl ${color}`}>
        <Icon size={22} className="text-white" />
      </div>
    </div>
  </motion.div>
)

export default function Dashboard() {
  const [stats, setStats] = useState(null)
  const [chart, setChart] = useState([])
  const [alerts, setAlerts] = useState({ low_stock: [], expiring_soon: [] })
  const { t } = useLanguage()
  const { user } = useAuth()

  useEffect(() => {
    api.get('/reports/dashboard').then(res => {
      setStats(res.data.stats)
      setChart(res.data.chart || [])
    }).catch(() => {})

    api.get('/inventory/alerts').then(res => {
      setAlerts(res.data)
    }).catch(() => {})
  }, [])

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-white">
          {t('welcome')}, {user?.name?.split(' ')[0]} 👋
        </h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">Here's what's happening with your inventory today.</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={Package}
          label={t('totalProducts')}
          value={stats?.total_products ?? '—'}
          color="bg-gradient-to-br from-blue-500 to-blue-600"
          delay={0}
        />
        <StatCard
          icon={ShoppingCart}
          label={t('salesToday')}
          value={stats?.sales_today ?? '—'}
          color="bg-gradient-to-br from-teal-500 to-emerald-600"
          delay={0.1}
        />
        <StatCard
          icon={AlertTriangle}
          label={t('lowStock')}
          value={stats?.low_stock_count ?? '—'}
          color="bg-gradient-to-br from-amber-500 to-orange-600"
          delay={0.2}
        />
        <StatCard
          icon={DollarSign}
          label={t('monthlyRevenue')}
          value={stats ? `৳${Number(stats.monthly_revenue).toLocaleString()}` : '—'}
          color="bg-gradient-to-br from-violet-500 to-purple-600"
          delay={0.3}
        />
      </div>

      {/* Chart + Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Sales Chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="lg:col-span-2 glass rounded-2xl p-5"
        >
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp size={20} className="text-teal-500" />
            <h2 className="font-semibold text-lg">Sales (Last 7 Days)</h2>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chart}>
                <defs>
                  <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#14b8a6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#14b8a6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} stroke="#64748b" />
                <YAxis tick={{ fontSize: 12 }} stroke="#64748b" />
                <Tooltip
                  contentStyle={{
                    background: 'rgba(15,23,42,0.9)',
                    border: '1px solid #334155',
                    borderRadius: '12px',
                    color: '#fff'
                  }}
                />
                <Area type="monotone" dataKey="revenue" stroke="#14b8a6" fill="url(#colorRev)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Alerts */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="glass rounded-2xl p-5"
        >
          <h2 className="font-semibold text-lg mb-4 flex items-center gap-2">
            <AlertTriangle size={18} className="text-amber-500" />
            Alerts
          </h2>
          <div className="space-y-3 max-h-64 overflow-y-auto">
            {alerts.low_stock?.slice(0, 5).map(item => (
              <div key={item.id} className="flex items-center justify-between p-3 rounded-xl bg-amber-500/10 border border-amber-500/20">
                <div>
                  <p className="text-sm font-medium">{item.name}</p>
                  <p className="text-xs text-slate-500">Stock: {item.stock}</p>
                </div>
                <span className="text-xs font-semibold text-amber-600 dark:text-amber-400">Low</span>
              </div>
            ))}
            {alerts.expiring_soon?.slice(0, 3).map((item, i) => (
              <div key={i} className="flex items-center justify-between p-3 rounded-xl bg-red-500/10 border border-red-500/20">
                <div>
                  <p className="text-sm font-medium">{item.name}</p>
                  <p className="text-xs text-slate-500">Expires: {item.expiry_date}</p>
                </div>
                <span className="text-xs font-semibold text-red-500">Expiry</span>
              </div>
            ))}
            {!alerts.low_stock?.length && !alerts.expiring_soon?.length && (
              <p className="text-sm text-slate-500 text-center py-8">No alerts 🎉</p>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  )
}
