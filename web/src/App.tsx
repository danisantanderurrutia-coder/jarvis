import { useCallback, useEffect, useState } from 'react'
import { Network, TrendingUp, ShieldCheck, Terminal } from 'lucide-react'
import { Graph, type AreaId } from './Graph'
import { FinancePanel } from './finance/FinancePanel'
import { SecurityPanel } from './SecurityPanel'
import { getJson } from './api'

type View = 'command' | AreaId
const NAV: { id: View; label: string; icon: typeof Network }[] = [
  { id: 'command', label: 'Mando', icon: Network },
  { id: 'finance', label: 'Inversiones', icon: TrendingUp },
  { id: 'security', label: 'Seguridad', icon: ShieldCheck },
  { id: 'projects', label: 'Operador', icon: Terminal },
]

export function App() {
  const [view, setView] = useState<View>((location.hash.slice(1) as View) || 'command')
  const [status, setStatus] = useState<any>({})
  const [feed, setFeed] = useState<any>(null)
  const [tracker, setTracker] = useState<any[] | null>(null)
  const go = useCallback((v: View) => { setView(v); location.hash = v }, [])

  useEffect(() => {
    const load = async () => {
      setStatus((await getJson('/hub/status')) ?? {})
      setFeed(await getJson('/feed/finance')); setTracker(await getJson('/api/sentinel/api/tracker'))
    }
    load(); const i = setInterval(load, 20000); return () => clearInterval(i)
  }, [])

  const alerts: { area: string; text: string; tone: 'bad' | 'warn' | 'ok' | 'off'; to: AreaId }[] = [
    feed ? { area: 'Inversiones', text: feed.verdictTitle, tone: feed.trafficLight === 'ROJO' ? 'bad' : feed.trafficLight === 'AMARILLO' ? 'warn' : 'ok', to: 'finance' }
         : { area: 'Inversiones', text: 'Sin datos de mercado', tone: 'off', to: 'finance' },
    tracker ? { area: 'Seguridad', text: `${tracker.length} cuentas vigiladas`, tone: 'ok', to: 'security' }
            : { area: 'Seguridad', text: 'Sentinel sin conexión', tone: 'off', to: 'security' },
  ]
  const dot = { bad: 'bg-rose-400', warn: 'bg-amber-400', ok: 'bg-emerald-400', off: 'bg-slate-600' }

  return (
    <div className="h-full flex">
      <aside className="w-56 shrink-0 border-r border-white/[0.06] flex flex-col p-5">
        <div className="text-[13px] tracking-[0.35em] text-slate-200 font-medium">JARVIS</div>
        <div className="text-[10px] text-slate-500 mt-1">Asistente de proyectos</div>
        <nav className="mt-8 space-y-1">
          {NAV.map(({ id, label, icon: Icon }) => (
            <button key={id} onClick={() => go(id)} className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${view === id ? 'bg-white/[0.06] text-slate-100' : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.03]'}`}>
              <Icon className="w-4 h-4" strokeWidth={1.5} />{label}
            </button>
          ))}
        </nav>
        <div className="mt-auto space-y-1.5 text-[11px] text-slate-500">
          {(['operator', 'finance', 'security'] as const).filter(k => status[k]).map(k => { const m: any = status[k]; const names: any = { operator: 'Operador', finance: 'Inversiones', security: 'Seguridad' }; return (
            <div key={k} className="flex items-center justify-between"><span>{names[k]}</span><span className={`w-1.5 h-1.5 rounded-full ${m.online ? 'bg-emerald-400' : 'bg-slate-600'}`} /></div>
          )})}
        </div>
      </aside>

      <main className="flex-1 min-w-0 overflow-auto">
        {view === 'command' && (
          <div className="h-full flex">
            <div className="flex-1 min-w-0 relative"><Graph onOpen={go} />
              <div className="absolute left-6 top-5 text-xs text-slate-500">Centro de mando · haz clic en un área</div></div>
            <div className="w-80 shrink-0 border-l border-white/[0.06] p-5 space-y-4 overflow-auto">
              <div className="text-xs text-slate-500">Requiere atención</div>
              {alerts.map(a => (
                <button key={a.area} onClick={() => go(a.to)} className="panel w-full text-left p-4 hover:bg-white/[0.03] transition-colors">
                  <div className="flex items-center gap-2 text-xs text-slate-400 mb-1.5"><span className={`w-1.5 h-1.5 rounded-full ${dot[a.tone]}`} />{a.area}</div>
                  <div className="text-sm text-slate-200 leading-snug">{a.text}</div>
                </button>
              ))}
            </div>
          </div>
        )}
        {view === 'finance' && <div className="p-8"><Header t="Inversiones" s="Área estratégica · gestionada por Jarvis" /><FinancePanel /></div>}
        {view === 'security' && <div className="p-8"><Header t="Seguridad" s="Área estratégica · gestionada por Jarvis" /><SecurityPanel /></div>}
        {view === 'projects' && <iframe title="operator" src="http://localhost:3000" className="w-full h-full border-0" />}
      </main>
    </div>
  )
}

const Header = ({ t, s }: { t: string; s: string }) => (
  <div className="mb-6"><h1 className="text-xl font-medium text-slate-100">{t}</h1><div className="text-xs text-slate-500 mt-1">{s}</div></div>
)
