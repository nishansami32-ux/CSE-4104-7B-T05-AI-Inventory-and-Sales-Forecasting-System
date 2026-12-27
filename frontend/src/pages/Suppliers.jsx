import { useEffect, useState } from 'react'
import { Truck, Plus } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../services/api'
import { useAuth } from '../contexts/AuthContext'

export default function Suppliers() {
  const [suppliers, setSuppliers] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({ name: '', contact_person: '', email: '', phone: '', address: '' })
  const { isAdmin } = useAuth()

  const fetch = () => api.get('/suppliers').then(res => setSuppliers(res.data.suppliers || []))
  useEffect(() => { fetch() }, [])

  const handleCreate = async (e) => {
    e.preventDefault()
    try {
      await api.post('/suppliers', form)
      toast.success('Supplier added')
      setShowModal(false)
      setForm({ name: '', contact_person: '', email: '', phone: '', address: '' })
      fetch()
    } catch {
      toast.error('Failed')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Truck size={24} className="text-teal-500" /> Suppliers
        </h1>
        {isAdmin && (
          <button onClick={() => setShowModal(true)} className="btn-primary flex items-center gap-2">
            <Plus size={16} /> Add Supplier
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {suppliers.map(s => (
          <div key={s.id} className="glass rounded-2xl p-5">
            <h3 className="font-semibold text-lg">{s.name}</h3>
            <p className="text-sm text-slate-500 mt-1">{s.contact_person}</p>
            <p className="text-sm text-slate-500">{s.phone}</p>
            <p className="text-sm text-slate-500">{s.email}</p>
          </div>
        ))}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="glass-strong rounded-2xl p-6 w-full max-w-md">
            <h2 className="text-xl font-bold mb-4">Add Supplier</h2>
            <form onSubmit={handleCreate} className="space-y-3">
              <input placeholder="Supplier Name *" value={form.name} onChange={e => setForm({...form, name: e.target.value})} className="input-field" required />
              <input placeholder="Contact Person" value={form.contact_person} onChange={e => setForm({...form, contact_person: e.target.value})} className="input-field" />
              <input placeholder="Email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} className="input-field" />
              <input placeholder="Phone" value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} className="input-field" />
              <input placeholder="Address" value={form.address} onChange={e => setForm({...form, address: e.target.value})} className="input-field" />
              <div className="flex gap-3">
                <button type="button" onClick={() => setShowModal(false)} className="btn-secondary flex-1">Cancel</button>
                <button type="submit" className="btn-primary flex-1">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
