import { Settings as SettingsIcon, Moon, Sun, Languages, Link2 } from 'lucide-react'
import { useTheme } from '../contexts/ThemeContext'
import { useLanguage } from '../contexts/LanguageContext'
import { useAuth } from '../contexts/AuthContext'
import toast from 'react-hot-toast'
import api from '../services/api'
import { useState } from 'react'

export default function Settings() {
  const { theme, toggleTheme } = useTheme()
  const { lang, toggleLang, t } = useLanguage()
  const { user, isAdmin } = useAuth()
  const [storeName, setStoreName] = useState('')
  const [integration, setIntegration] = useState(null)

  const createIntegration = async () => {
    if (!storeName) return toast.error('Enter store name')
    try {
      const res = await api.post('/webhooks/integrations', { store_name: storeName })
      setIntegration(res.data)
      toast.success('Integration created!')
    } catch {
      toast.error('Failed')
    }
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-2xl font-bold flex items-center gap-2">
        <SettingsIcon size={24} className="text-teal-500" /> {t('settings')}
      </h1>

      {/* Appearance */}
      <div className="glass rounded-2xl p-5 space-y-4">
        <h2 className="font-semibold">Appearance</h2>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {theme === 'dark' ? <Moon size={18} /> : <Sun size={18} />}
            <span>Theme</span>
          </div>
          <button onClick={toggleTheme} className="btn-secondary text-sm">
            Switch to {theme === 'dark' ? 'Light' : 'Dark'}
          </button>
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Languages size={18} />
            <span>Language</span>
          </div>
          <button onClick={toggleLang} className="btn-secondary text-sm">
            {lang === 'en' ? 'বাংলা' : 'English'}
          </button>
        </div>
      </div>

      {/* Account */}
      <div className="glass rounded-2xl p-5 space-y-3">
        <h2 className="font-semibold">Account</h2>
        <p className="text-sm"><span className="text-slate-500">Name:</span> {user?.name}</p>
        <p className="text-sm"><span className="text-slate-500">Email:</span> {user?.email}</p>
        <p className="text-sm"><span className="text-slate-500">Role:</span> <span className="capitalize">{user?.role}</span></p>
        <p className="text-sm"><span className="text-slate-500">Company:</span> {user?.companyName}</p>
      </div>

      {/* External Store Integration */}
      {isAdmin && (
        <div className="glass rounded-2xl p-5 space-y-4">
          <h2 className="font-semibold flex items-center gap-2">
            <Link2 size={18} /> Connect Selling Website
          </h2>
          <p className="text-sm text-slate-500">
            Connect your online store so sales automatically update inventory.
          </p>
          <div className="flex gap-2">
            <input
              value={storeName}
              onChange={e => setStoreName(e.target.value)}
              placeholder="Store name (e.g. Shopify, WooCommerce)"
              className="input-field flex-1"
            />
            <button onClick={createIntegration} className="btn-primary">Connect</button>
          </div>
          {integration && (
            <div className="p-4 rounded-xl bg-teal-500/10 border border-teal-500/20 text-sm space-y-2">
              <p><strong>Webhook URL:</strong></p>
              <code className="block break-all text-xs bg-slate-900/50 p-2 rounded">{integration.webhook_url}</code>
              <p><strong>API Key:</strong> <code className="text-xs">{integration.integration.api_key}</code></p>
              <p className="text-slate-500 text-xs mt-2">
                Send POST requests with body: {`{ "api_key": "...", "items": [{ "barcode": "...", "quantity": 1 }] }`}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
