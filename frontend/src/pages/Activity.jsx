import { useEffect, useState } from 'react'
import { History } from 'lucide-react'
import api from '../services/api'
import { format } from 'date-fns'

export default function Activity() {
  const [activities, setActivities] = useState([])

  useEffect(() => {
    api.get('/activity').then(res => setActivities(res.data.activities || [])).catch(() => {})
  }, [])

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold flex items-center gap-2">
        <History size={24} className="text-teal-500" /> Activity History
      </h1>

      <div className="glass rounded-2xl divide-y divide-slate-200/50 dark:divide-slate-700/50">
        {activities.length === 0 ? (
          <p className="p-8 text-center text-slate-500">No activity yet</p>
        ) : (
          activities.map(a => (
            <div key={a.id} className="p-4 flex items-start gap-4">
              <div className="w-2 h-2 mt-2 rounded-full bg-teal-500 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium">{a.action.replace(/_/g, ' ')}</p>
                <p className="text-xs text-slate-500">
                  by {a.user_name || 'System'} · {format(new Date(a.created_at), 'PPp')}
                </p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
