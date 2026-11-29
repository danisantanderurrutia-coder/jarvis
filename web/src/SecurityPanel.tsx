import { useEffect, useState } from 'react'
import { getJson } from './api'

type Tracked = { platform: string; username: string; notes?: string; status?: string }

export function SecurityPanel() {
  const [items, setItems] = useState<Tracked[] | null>(null)
  useEffect(() => { getJson<Tracked[]>('/api/sentinel/api/tracker').then(setItems) }, [])
  return (
    <div className="space-y-6">
      <p className="text-sm text-slate-400 max-w-2xl">Sentinel vigila tu huella digital y la seguridad de tus proyectos. Esta área estratégica la gestiona Jarvis: te avisa cuando algo requiere atención.</p>
      <div className="grid gap-4 md:grid-cols-3">
        {[['Cuentas vigiladas', items ? String(items.length) : '—'], ['Auditorías web', 'Próximamente'], ['Escáner de secretos', 'Próximamente']].map(([k, v]) => (
          <div key={k} className="panel p-5"><div className="text-xs text-slate-500 mb-2">{k}</div><div className="text-2xl font-light text-slate-100">{v}</div></div>
        ))}
      </div>
      <div className="panel p-5">
        <div className="text-xs text-slate-500 mb-3">Tracker de huella digital</div>
        {items === null && <div className="text-sm text-amber-400/80">Sentinel no responde. Arranca el Hub con ./start.sh.</div>}
        {items?.length === 0 && <div className="text-sm text-slate-500">Sin cuentas registradas todavía.</div>}
        {items?.map((i, k) => (
          <div key={k} className="flex justify-between py-2 border-b border-white/5 text-sm last:border-0">
            <span>{i.platform} · <span className="text-slate-400">{i.username}</span></span><span className="text-slate-500">{i.notes}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
