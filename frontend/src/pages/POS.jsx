import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { ShoppingCart, Plus, Minus, Trash2, Receipt } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../services/api'

export default function POS() {
  const [products, setProducts] = useState([])
  const [cart, setCart] = useState([])
  const [search, setSearch] = useState('')
  const [customer, setCustomer] = useState({ name: '', phone: '' })
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    api.get('/products', { params: { search, limit: 50 } })
      .then(res => setProducts(res.data.products || []))
  }, [search])

  const addToCart = (product) => {
    setCart(prev => {
      const existing = prev.find(i => i.product_id === product.id)
      if (existing) {
        return prev.map(i => i.product_id === product.id ? { ...i, quantity: i.quantity + 1 } : i)
      }
      return [...prev, {
        product_id: product.id,
        name: product.name,
        unit_price: Number(product.selling_price),
        quantity: 1,
        discount: 0
      }]
    })
  }

  const updateQty = (id, delta) => {
    setCart(prev => prev.map(i => {
      if (i.product_id !== id) return i
      const q = Math.max(1, i.quantity + delta)
      return { ...i, quantity: q }
    }))
  }

  const removeItem = (id) => setCart(prev => prev.filter(i => i.product_id !== id))

  const subtotal = cart.reduce((s, i) => s + i.unit_price * i.quantity - i.discount, 0)

  const checkout = async () => {
    if (cart.length === 0) return toast.error('Cart is empty')
    setLoading(true)
    try {
      const res = await api.post('/sales', {
        items: cart,
        customer_name: customer.name,
        customer_phone: customer.phone,
        payment_method: 'cash',
        branch_id: 1
      })
      toast.success(`Sale completed! Invoice: ${res.data.invoice_number}`)
      // Download invoice
      window.open(`${api.defaults.baseURL}/sales/${res.data.sale.id}/invoice`, '_blank')
      setCart([])
      setCustomer({ name: '', phone: '' })
    } catch (err) {
      toast.error(err.response?.data?.message || 'Sale failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[calc(100vh-8rem)]">
      {/* Products */}
      <div className="lg:col-span-2 space-y-4 overflow-hidden flex flex-col">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <ShoppingCart size={24} className="text-teal-500" /> Point of Sale
        </h1>
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search product or scan barcode..."
          className="input-field"
        />
        <div className="flex-1 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 gap-3 content-start">
          {products.map(p => (
            <button
              key={p.id}
              onClick={() => addToCart(p)}
              className="glass rounded-xl p-3 text-left hover:ring-2 hover:ring-teal-500/50 transition-all"
            >
              <p className="font-medium text-sm truncate">{p.name}</p>
              <p className="text-teal-500 font-bold mt-1">৳{Number(p.selling_price).toLocaleString()}</p>
              <p className="text-xs text-slate-500">Stock: {p.total_stock}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Cart */}
      <div className="glass rounded-2xl p-5 flex flex-col">
        <h2 className="font-semibold text-lg mb-4">Current Sale</h2>
        
        <div className="space-y-2 mb-4">
          <input placeholder="Customer Name" value={customer.name} onChange={e => setCustomer({...customer, name: e.target.value})} className="input-field text-sm" />
          <input placeholder="Phone" value={customer.phone} onChange={e => setCustomer({...customer, phone: e.target.value})} className="input-field text-sm" />
        </div>

        <div className="flex-1 overflow-y-auto space-y-2 mb-4">
          {cart.map(item => (
            <div key={item.product_id} className="flex items-center gap-2 p-2 rounded-lg bg-slate-100/50 dark:bg-slate-800/50">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{item.name}</p>
                <p className="text-xs text-slate-500">৳{item.unit_price} × {item.quantity}</p>
              </div>
              <div className="flex items-center gap-1">
                <button onClick={() => updateQty(item.product_id, -1)} className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700"><Minus size={14} /></button>
                <span className="w-6 text-center text-sm">{item.quantity}</span>
                <button onClick={() => updateQty(item.product_id, 1)} className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700"><Plus size={14} /></button>
                <button onClick={() => removeItem(item.product_id)} className="p-1 text-red-500"><Trash2 size={14} /></button>
              </div>
            </div>
          ))}
          {cart.length === 0 && <p className="text-center text-slate-500 text-sm py-8">Cart is empty</p>}
        </div>

        <div className="border-t border-slate-200 dark:border-slate-700 pt-4 space-y-3">
          <div className="flex justify-between text-lg font-bold">
            <span>Total</span>
            <span className="text-teal-500">৳{subtotal.toLocaleString()}</span>
          </div>
          <button
            onClick={checkout}
            disabled={loading || cart.length === 0}
            className="btn-primary w-full flex items-center justify-center gap-2"
          >
            <Receipt size={18} />
            {loading ? 'Processing...' : 'Complete Sale & Print'}
          </button>
        </div>
      </div>
    </div>
  )
}
