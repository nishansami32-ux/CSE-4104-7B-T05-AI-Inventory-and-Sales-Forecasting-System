import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Plus, Search, Package } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../services/api'
import { useLanguage } from '../contexts/LanguageContext'
import { useAuth } from '../contexts/AuthContext'

export default function Products() {
  const [products, setProducts] = useState([])
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({ name: '', sku: '', barcode: '', cost_price: '', selling_price: '', reorder_level: 10, initial_quantity: 0 })
  const [loading, setLoading] = useState(false)
  const { t } = useLanguage()
  const { isAdmin } = useAuth()

  const fetchProducts = () => {
    api.get('/products', { params: { search } })
      .then(res => setProducts(res.data.products || []))
      .catch(() => toast.error('Failed to load products'))
  }

  useEffect(() => { fetchProducts() }, [search])

  const handleCreate = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await api.post('/products', {
        ...form,
        cost_price: Number(form.cost_price),
        selling_price: Number(form.selling_price),
        reorder_level: Number(form.reorder_level),
        initial_quantity: Number(form.initial_quantity),
        branch_id: 1 // default main branch - improve later
      })
      toast.success('Product added')
      setShowModal(false)
      setForm({ name: '', sku: '', barcode: '', cost_price: '', selling_price: '', reorder_level: 10, initial_quantity: 0 })
      fetchProducts()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">{t('products')}</h1>
        {isAdmin && (
          <button onClick={() => setShowModal(true)} className="btn-primary flex items-center gap-2">
            <Plus size={18} /> {t('addProduct')}
          </button>
        )}
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder={t('search')}
          className="input-field pl-10"
        />
      </div>

      {/* Product Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {products.map((p, i) => (
          <motion.div
            key={p.id}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="glass rounded-2xl p-4 card-3d hover:shadow-glow transition-shadow"
          >
            <div className="flex items-start gap-3">
              <div className="w-12 h-12 rounded-xl bg-teal-500/10 flex items-center justify-center">
                <Package size={22} className="text-teal-500" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold truncate">{p.name}</h3>
                <p className="text-xs text-slate-500">{p.sku || p.barcode || '—'}</p>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between text-sm">
              <div>
                <p className="text-slate-500 text-xs">Stock</p>
                <p className={`font-bold ${p.total_stock <= p.reorder_level ? 'text-amber-500' : 'text-teal-500'}`}>
                  {p.total_stock}
                </p>
              </div>
              <div className="text-right">
                <p className="text-slate-500 text-xs">Price</p>
                <p className="font-bold">৳{Number(p.selling_price).toLocaleString()}</p>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {products.length === 0 && (
        <div className="text-center py-16 text-slate-500">
          <Package size={48} className="mx-auto mb-3 opacity-30" />
          <p>No products yet. Add your first product!</p>
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="glass-strong rounded-2xl p-6 w-full max-w-md"
          >
            <h2 className="text-xl font-bold mb-4">{t('addProduct')}</h2>
            <form onSubmit={handleCreate} className="space-y-3">
              <input name="name" placeholder="Product Name *" value={form.name} onChange={e => setForm({...form, name: e.target.value})} className="input-field" required />
              <div className="grid grid-cols-2 gap-3">
                <input placeholder="SKU" value={form.sku} onChange={e => setForm({...form, sku: e.target.value})} className="input-field" />
                <input placeholder="Barcode" value={form.barcode} onChange={e => setForm({...form, barcode: e.target.value})} className="input-field" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input type="number" placeholder="Cost Price" value={form.cost_price} onChange={e => setForm({...form, cost_price: e.target.value})} className="input-field" />
                <input type="number" placeholder="Selling Price" value={form.selling_price} onChange={e => setForm({...form, selling_price: e.target.value})} className="input-field" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input type="number" placeholder="Reorder Level" value={form.reorder_level} onChange={e => setForm({...form, reorder_level: e.target.value})} className="input-field" />
                <input type="number" placeholder="Initial Qty" value={form.initial_quantity} onChange={e => setForm({...form, initial_quantity: e.target.value})} className="input-field" />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="btn-secondary flex-1">{t('cancel')}</button>
                <button type="submit" disabled={loading} className="btn-primary flex-1">{loading ? '...' : t('save')}</button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  )
}
