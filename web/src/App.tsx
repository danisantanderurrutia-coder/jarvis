import { useState, useEffect } from 'react'
import { TrendingUp, ShieldCheck } from 'lucide-react'
import { FinancePanel } from './finance/FinancePanel'
import { SecurityPanel } from './SecurityPanel'
import { getJson } from './api'

type Mode = 'command' | 'finance' | 'security'

const parseHashMode = (): Mode => {
  const hash = (location.hash.slice(1) || '').toLowerCase()
  if (['finance', 'inversiones', 'investments', 'portfolio', 'quant'].includes(hash)) {
    return 'finance'
  }
  if (['security', 'sentinel', 'seguridad'].includes(hash)) {
    return 'security'
  }
  return 'command'
}

export function App() {
  const [mode, setMode] = useState<Mode>(parseHashMode())
  const [_status, setStatus] = useState<any>({})
  const [feed, setFeed] = useState<any>(null)
  const [_tracker, setTracker] = useState<any[] | null>(null)

  useEffect(() => {
    const handleHashChange = () => {
      setMode(parseHashMode())
    }
    window.addEventListener('hashchange', handleHashChange)
    return () => window.removeEventListener('hashchange', handleHashChange)
  }, [])

  const switchMode = (m: Mode) => {
    setMode(m)
    location.hash = m
  }

  useEffect(() => {
    const load = async () => {
      const st = await getJson('/hub/status')
      if (st) setStatus(st)
      const fd = await getJson('/feed/finance')
      if (fd) setFeed(fd)
      const tr = await getJson('/api/sentinel/api/tracker')
      if (tr) setTracker(tr)
    }
    load()
    const onMsg = (e: MessageEvent) => { if (e.data?.type === 'OPEN_MODE' && (e.data.mode === 'finance' || e.data.mode === 'security')) switchMode(e.data.mode) }
    window.addEventListener('message', onMsg)
    const i = setInterval(load, 25000)
    return () => { clearInterval(i); window.removeEventListener('message', onMsg) }
  }, [])

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#090d16] text-[#f8fafc] font-sans select-none">
      {/* HEADER HUD FLOTANTE SUPERIOR UNIFICADO */}
      <header className="absolute top-3 left-4 right-4 z-40 h-14 bg-[#0d1321]/90 backdrop-blur-xl border border-amber-500/20 rounded-xl px-4 flex items-center justify-between shadow-[0_4px_30px_rgba(0,0,0,0.6)]">
        {/* BRAND & LOGO (CLIC PARA IR A MANDO) */}
        <button
          onClick={() => switchMode('command')}
          className="flex items-center gap-3 text-left group transition-transform active:scale-95 cursor-pointer bg-transparent border-0 p-0"
          title="Ir al Centro de Mando"
        >
          <div className="w-8 h-8 rounded-lg overflow-hidden border border-amber-500/40 shadow-[0_0_12px_rgba(245,158,11,0.3)] bg-black/60 flex items-center justify-center group-hover:border-amber-400 transition-colors">
            <img src="./operator/assets/branding/option_02.png" alt="Jaguar" className="w-full h-full object-cover" />
          </div>
          <div className="flex items-center gap-2">
            <span className="font-bold text-sm tracking-widest text-white drop-shadow-[0_0_8px_rgba(245,158,11,0.4)] group-hover:text-amber-300 transition-colors">
              Jaguar Operator
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/30 text-amber-400 font-semibold">
              v3.8
            </span>
          </div>
        </button>

        {/* MODOS TÁCTICOS PRINCIPALES */}
        <nav className="flex items-center gap-1.5 bg-black/40 p-1 rounded-lg border border-white/5">
          

          <button
            onClick={() => switchMode('finance')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-mono font-medium transition-all ${
              mode === 'finance'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/50 shadow-[0_0_15px_rgba(245,158,11,0.3)]'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Inversiones</span>
            {feed && (
              <span
                className={`w-2 h-2 rounded-full ${
                  feed.trafficLight === 'ROJO' ? 'bg-rose-500' : feed.trafficLight === 'AMARILLO' ? 'bg-amber-400' : 'bg-emerald-400'
                }`}
              />
            )}
          </button>

          <button
            onClick={() => switchMode('security')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-mono font-medium transition-all ${
              mode === 'security'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/50 shadow-[0_0_15px_rgba(245,158,11,0.3)]'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Sentinel</span>

          </button>
        </nav>


      </header>

      {/* CONTENIDO PRINCIPAL: LA CABINA COMPLETA DEL JAGUAR */}
      <div className="w-full h-full pt-0">
        {/* MODO 1: CABINA DE MANDO COMPLETA ORIGINAL */}
        <div className={`w-full h-full relative ${mode === 'command' ? 'block' : 'hidden'}`}>
          <iframe
            src="./operator/index.html"
            title="Jaguar Operator"
            className="w-full h-full border-0 block"
            allow="microphone; camera; display-capture"
          />
        </div>

        {/* MODO 2: DASHBOARD DE INVERSIONES (HUD HOLOGRÁFICO FULL-WIDTH) */}
        {mode === 'finance' && (
          <div className="hud-quant-scope relative w-full h-full overflow-y-auto select-text">
            <div
              className="fixed inset-0 z-0 bg-cover bg-center bg-no-repeat pointer-events-none"
              style={{ backgroundImage: `url('./stark_batcave_lab_bg.jpg')` }}
            >
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/45 to-black/65" />
              <div className="absolute inset-0 hud-grid-overlay opacity-40" />
            </div>
            <div className="relative z-10 w-full pt-20 px-4 sm:px-8 pb-12">
              <FinancePanel />
            </div>
          </div>
        )}

        {/* MODO 3: DASHBOARD DE SEGURIDAD SENTINEL */}
        {mode === 'security' && (
          <div className="w-full h-full pt-20 px-6 pb-8 overflow-y-auto bg-[#090d16]/95 backdrop-blur-2xl">
            <div className="max-w-7xl mx-auto">
              <SecurityPanel />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
