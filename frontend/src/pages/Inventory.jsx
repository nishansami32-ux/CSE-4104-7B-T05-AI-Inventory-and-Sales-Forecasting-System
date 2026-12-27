import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Warehouse, AlertTriangle, Clock } from 'lucide-react'
import api from '../services/api'
import { useLanguage } from '../contexts/LanguageContext'

export default function Inventory() {
  const [inventory, setInventory] = useState([])
  const [alerts, setAlerts] = useState({ low_stock: [], expiring_soon: [] })
  const { t } = useLanguage()

  useEffect(() => {
    api.get('/inventory/overview').then(res => setInventory(res.data.inventory || []))
    api.get('/inventory/alerts').then(res => setAlerts(res.data))
  }, [])

  const statusColor = (status) => {
    if (status === 'out_of_stock') return 'bg-red-500/15 text-red-500'
    if (status === 'low_stock') return 'bg-amber-500/15 text-amber-500'
    return 'bg-teal-500/15 text-teal-500'
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold flex items-center gap-2">
        <Warehouse size={24} className="text-teal-500" /> {t('inventory')}
      </h1>

      {/* Alert Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="glass rounded-2xl p-4 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-amber-500/15"><AlertTriangle className="text-amber-500" size={22} /></div>
          <div>
            <p className="text-2xl font-bold">{alerts.low_stock?.length || 0}</p>
            <p className="text-sm text-slate-500">Low Stock Items</p>
          </div>
        </div>
        <div className="glass rounded-2xl p-4 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-red-500/15"><Clock className="text-red-500" size={22} /></div>
          <div>
            <p className="text-2xl font-bold">{alerts.expiring_soon?.length || 0}</p>
            <p className="text-sm text-slate-500">Expiring Soon (30 days)</p>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="glass rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-100/50 dark:bg-slate-800/50">
              <tr>
                <th className="text-left p-4 font-semibold">Product</th>
                <th className="text-left p-4 font-semibold">SKU</th>
                <th className="text-right p-4 font-semibold">Stock</th>
                <th className="text-right p-4 font-semibold">Reorder</th>
                <th className="text-left p-4 font-semibold">Status</th>
                <th className="text-left p-4 font-semibold">Nearest Expiry</th>
              </tr>
            </thead>
            <tbody>
              {inventory.map((item, i) => (
                <motion.tr
                  key={item.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: i * 0.03 }}
                  className="border-t border-slate-200/50 dark:border-slate-700/50 hover:bg-slate-50/50 dark:hover:bg-slate-800/30"
                >
                  <td className="p-4 font-medium">{item.name}</td>
                  <td className="p-4 text-slate-500">{item.sku || '—'}</td>
                  <td className="p-4 text-right font-bold">{item.total_stock}</td>
                  <td className="p-4 text-right text-slate-500">{item.reorder_level}</td>
                  <td className="p-4">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${statusColor(item.status)}`}>
                      {item.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="p-4 text-slate-500">{item.nearest_expiry || '—'}</td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
