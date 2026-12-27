import { useEffect, useState } from 'react'
import { BarChart3, Download, Sparkles } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../services/api'

export default function Reports() {
  const [deadStock, setDeadStock] = useState([])
  const [discounts, setDiscounts] = useState([])
  const [loadingReport, setLoadingReport] = useState(false)

  useEffect(() => {
    api.get('/ai/dead-stock').then(res => setDeadStock(res.data.dead_stock || [])).catch(() => {})
    api.get('/ai/smart-discounts').then(res => setDiscounts(res.data.suggestions || [])).catch(() => {})
  }, [])

  const generateWeekly = async () => {
    setLoadingReport(true)
    try {
      const res = await api.post('/ai/weekly-report')
      toast.success('Weekly AI report generated!')
      console.log(res.data)
    } catch {
      toast.error('Failed to generate report')
    } finally {
      setLoadingReport(false)
    }
  }

  const exportData = async (type) => {
    try {
      const res = await api.get(`/reports/export/${type}`)
      const data = res.data.data
      if (!data.length) return toast.error('No data')
      const csv = [Object.keys(data[0]).join(','), ...data.map(r => Object.values(r).join(','))].join('\n')
      const blob = new Blob([csv], { type: 'text/csv' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `veltory-${type}.csv`
      a.click()
      toast.success('Exported!')
    } catch {
      toast.error('Export failed')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <BarChart3 size={24} className="text-teal-500" /> Reports & Insights
        </h1>
        <div className="flex gap-2 flex-wrap">
          <button onClick={() => exportData('products')} className="btn-secondary flex items-center gap-1 text-sm">
            <Download size={14} /> Products CSV
          </button>
          <button onClick={() => exportData('sales')} className="btn-secondary flex items-center gap-1 text-sm">
            <Download size={14} /> Sales CSV
          </button>
          <button onClick={generateWeekly} disabled={loadingReport} className="btn-primary flex items-center gap-1 text-sm">
            <Sparkles size={14} /> {loadingReport ? 'Generating...' : 'AI Weekly Report'}
          </button>
        </div>
      </div>

      {/* Smart Discounts */}
      <div className="glass rounded-2xl p-5">
        <h2 className="font-semibold text-lg mb-4">Smart Discount Suggestions (Near Expiry)</h2>
        {discounts.length === 0 ? (
          <p className="text-slate-500 text-sm">No near-expiry items</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-slate-500">
                  <th className="pb-2">Product</th>
                  <th className="pb-2">Days Left</th>
                  <th className="pb-2">Current Price</th>
                  <th className="pb-2">Suggested Discount</th>
                  <th className="pb-2">New Price</th>
                </tr>
              </thead>
              <tbody>
                {discounts.map((d, i) => (
                  <tr key={i} className="border-t border-slate-200/30">
                    <td className="py-2 font-medium">{d.name}</td>
                    <td className="py-2">{d.days_left} days</td>
                    <td className="py-2">৳{Number(d.selling_price).toFixed(0)}</td>
                    <td className="py-2 text-amber-500 font-semibold">{d.suggested_discount_percent}%</td>
                    <td className="py-2 text-teal-500 font-bold">৳{d.suggested_price}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Dead Stock */}
      <div className="glass rounded-2xl p-5">
        <h2 className="font-semibold text-lg mb-4">Dead / Slow-Moving Stock</h2>
        {deadStock.length === 0 ? (
          <p className="text-slate-500 text-sm">No dead stock detected 🎉</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {deadStock.map(item => (
              <div key={item.id} className="p-3 rounded-xl bg-slate-100/50 dark:bg-slate-800/50">
                <p className="font-medium">{item.name}</p>
                <p className="text-xs text-slate-500">Stock: {item.stock} | Sold (90d): {item.sold_last_90_days}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
