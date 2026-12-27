import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { UserPlus } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '../contexts/AuthContext'

export default function Register() {
  const [form, setForm] = useState({
    companyName: '', companyId: '', name: '', email: '', password: '', phone: ''
  })
  const [loading, setLoading] = useState(false)
  const { register } = useAuth()
  const navigate = useNavigate()

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await register(form)
      toast.success('Company registered successfully!')
      navigate('/')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-blueprint-grid bg-grainy flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute top-1/4 -left-20 w-96 h-96 bg-teal-500/20 rounded-full blur-3xl" />
      <div className="absolute bottom-1/4 -right-20 w-96 h-96 bg-emerald-500/15 rounded-full blur-3xl" />

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-lg relative z-10"
      >
        <div className="glass-strong rounded-3xl p-8 shadow-glow">
          <div className="text-center mb-6">
            <img src="/logo.png" alt="Veltory" className="h-14 mx-auto mb-3" />
            <h1 className="text-2xl font-bold text-white">Create Your Company</h1>
            <p className="text-slate-400 text-sm">Start managing inventory smarter</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Company Name *</label>
                <input name="companyName" value={form.companyName} onChange={handleChange} className="input-field bg-slate-900/50 border-slate-700 text-white text-sm" required />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Company ID *</label>
                <input name="companyId" value={form.companyId} onChange={handleChange} className="input-field bg-slate-900/50 border-slate-700 text-white text-sm" placeholder="unique-id" required />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Your Name *</label>
              <input name="name" value={form.name} onChange={handleChange} className="input-field bg-slate-900/50 border-slate-700 text-white text-sm" required />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Email *</label>
                <input type="email" name="email" value={form.email} onChange={handleChange} className="input-field bg-slate-900/50 border-slate-700 text-white text-sm" required />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Phone</label>
                <input name="phone" value={form.phone} onChange={handleChange} className="input-field bg-slate-900/50 border-slate-700 text-white text-sm" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Password *</label>
              <input type="password" name="password" value={form.password} onChange={handleChange} className="input-field bg-slate-900/50 border-slate-700 text-white text-sm" required minLength={6} />
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2 mt-4">
              {loading ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <><UserPlus size={18} /> Create Account</>}
            </button>
          </form>

          <p className="mt-5 text-center text-slate-400 text-sm">
            Already have an account? <Link to="/login" className="text-teal-400 hover:text-teal-300 font-medium">Login</Link>
          </p>
        </div>
      </motion.div>
    </div>
  )
}
