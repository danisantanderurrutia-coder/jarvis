import { useCallback, useEffect, useState } from 'react'
import { LayoutDashboard, TrendingUp, ShieldCheck, Send, Volume2, VolumeX, FolderGit2, Terminal } from 'lucide-react'
import { Neural3DCanvas, type AreaId, type NodeSelection } from './Neural3DCanvas'
import { FinancePanel } from './finance/FinancePanel'
import { SecurityPanel } from './SecurityPanel'
import { getJson } from './api'

type View = 'command' | AreaId
const NAV: { id: View; label: string; icon: any }[] = [
  { id: 'command', label: 'Centro de Mando', icon: LayoutDashboard },
  { id: 'finance', label: 'Inversiones', icon: TrendingUp },
  { id: 'security', label: 'Seguridad', icon: ShieldCheck },
]

export function App() {
  const [view, setView] = useState<View>((location.hash.slice(1) as View) || 'command')
  const [status, setStatus] = useState<any>({})
  const [feed, setFeed] = useState<any>(null)
  const [tracker, setTracker] = useState<any[] | null>(null)
  const [projects, setProjects] = useState<any[]>([])
  const [activeProject, setActiveProject] = useState<any>(null)
  const [selectedNode, setSelectedNode] = useState<NodeSelection | null>(null)
  
  // Asistente Operador integrado
  const [chatInput, setChatInput] = useState('')
  const [chatMessages, setChatMessages] = useState<Array<{ sender: 'user' | 'jarvis'; text: string; time: string }>>([
    { sender: 'jarvis', text: 'Operador neural activo. Conectado al espacio de trabajo y bóveda Obsidian.', time: 'ONLINE' }
  ])
  const [isAudioEnabled, setIsAudioEnabled] = useState(false)
  const [isThinking, setIsThinking] = useState(false)

  const go = useCallback((v: View) => {
    setView(v)
    location.hash = v
  }, [])

  const loadData = async () => {
    const st = await getJson('/hub/status')
    if (st) setStatus(st)
    const fd = await getJson('/feed/finance')
    if (fd) setFeed(fd)
    const tr = await getJson('/api/sentinel/api/tracker')
    if (tr) setTracker(tr)
    const pj = await getJson('/api/jarvis/api/projects')
    if (pj) {
      setProjects(pj.projects || [])
      setActiveProject(pj.activeProject || pj.projects?.[0] || null)
    }
  }

  useEffect(() => {
    loadData()
    const i = setInterval(loadData, 20000)
    return () => clearInterval(i)
  }, [])

  // Enviar mensaje al Operador
  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    const query = chatInput.trim()
    if (!query || isThinking) return

    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    setChatMessages(prev => [...prev, { sender: 'user', text: query, time: now }])
    setChatInput('')
    setIsThinking(true)

    try {
      const res = await fetch('/api/jarvis/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: query, context: { activeProject } })
      })
      if (res.ok) {
        const data = await res.json()
        setChatMessages(prev => [...prev, { sender: 'jarvis', text: data.reply, time: now }])
        if (isAudioEnabled && data.reply) {
          playAudio(data.reply)
        }
      } else {
        throw new Error('Fallback')
      }
    } catch {
      // Fallback local / demo
      setTimeout(() => {
        let reply = `Comprendido. He contextualizado "${query}" sobre el workspace ${activeProject?.name || 'activo'}. Red de seguridad y finanzas operando bajo parámetros normales.`
        if (query.toLowerCase().includes('proyecto') || query.toLowerCase().includes('workspace')) {
          reply = `Actualmente hay ${projects.length} workspaces detectados. El nodo activo en foco es ${activeProject?.name || 'Agritwin'}.`
        }
        setChatMessages(prev => [...prev, { sender: 'jarvis', text: reply, time: now }])
        if (isAudioEnabled) playAudio(reply)
      }, 500)
    } finally {
      setIsThinking(false)
    }
  }

  const playAudio = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel()
      const u = new SpeechSynthesisUtterance(text)
      u.lang = 'es-ES'
      u.rate = 1.05
      window.speechSynthesis.speak(u)
    }
  }

  const switchProject = async (name: string) => {
    try {
      await fetch('/api/jarvis/api/projects/switch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name })
      })
      loadData()
    } catch {
      const found = projects.find(p => p.name === name)
      if (found) setActiveProject(found)
    }
  }

  const alerts = [
    feed ? {
      area: 'Inversiones',
      text: feed.verdictTitle,
      sub: feed.verdictSummary,
      tone: feed.trafficLight === 'ROJO' ? 'bad' : feed.trafficLight === 'AMARILLO' ? 'warn' : 'ok',
      to: 'finance' as AreaId
    } : {
      area: 'Inversiones',
      text: 'Sin datos de mercado',
      sub: 'Conectando con feed...',
      tone: 'off',
      to: 'finance' as AreaId
    },
    tracker ? {
      area: 'Seguridad',
      text: `${tracker.length} activos bajo monitoreo`,
      sub: 'Superficie de ataque y credenciales estables.',
      tone: 'ok',
      to: 'security' as AreaId
    } : {
      area: 'Seguridad',
      text: 'Sentinel en espera',
      sub: 'Sin eventos críticos registrados.',
      tone: 'off',
      to: 'security' as AreaId
    },
  ]
  const dot = { bad: 'bg-rose-500', warn: 'bg-amber-400', ok: 'bg-emerald-400', off: 'bg-slate-600' }

  return (
    <div className="h-full flex bg-[#090c10] text-[#cbd5e1] font-sans selection:bg-slate-700 selection:text-white">
      {/* SIDEBAR TÉCNICO SOBRIO */}
      <aside className="w-64 shrink-0 border-r border-white/[0.07] bg-[#0c1017] flex flex-col p-4">
        {/* BRANDING: JAGUAR LOGO COMO SELLO TÉCNICO */}
        <div className="flex items-center gap-3 px-2 py-1">
          <div className="w-8 h-8 rounded-lg bg-[#111622] border border-white/10 flex items-center justify-center overflow-hidden">
            <img src="/jaguar_logo.png" alt="Jaguar Logo" className="w-6 h-6 object-contain" />
          </div>
          <div>
            <div className="text-[12px] font-semibold tracking-wider text-slate-100 flex items-center gap-1.5">
              J.A.R.V.I.S.
              <span className="text-[9px] font-mono px-1 py-0.2 bg-white/[0.05] border border-white/10 rounded text-slate-400">CORE</span>
            </div>
            <div className="text-[10px] text-slate-500 font-mono">Operator & Workspace Hub</div>
          </div>
        </div>

        {/* NAVEGACIÓN */}
        <nav className="mt-6 space-y-1">
          {NAV.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => go(id)}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                view === id
                  ? 'bg-white/[0.07] text-white border border-white/[0.08]'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.02]'
              }`}
            >
              <Icon className="w-4 h-4 text-slate-400" strokeWidth={1.7} />
              {label}
            </button>
          ))}
        </nav>

        {/* WORKSPACE ACTIVO */}
        <div className="mt-6 pt-4 border-t border-white/[0.06]">
          <div className="text-[10px] uppercase tracking-wider text-slate-500 font-mono px-2 mb-2 flex items-center justify-between">
            <span>Workspace Activo</span>
            <FolderGit2 className="w-3 h-3 text-slate-500" />
          </div>
          <div className="bg-[#101520] border border-white/[0.06] rounded-lg p-2.5">
            <div className="text-xs font-medium text-slate-200 truncate">
              {activeProject?.name || 'Seleccione un proyecto'}
            </div>
            <div className="text-[10px] text-slate-500 font-mono mt-0.5 truncate">
              rama: {activeProject?.branch || 'main'} · {activeProject?.type || 'Workspace'}
            </div>
          </div>
        </div>

        {/* STATUS DE PROCESOS */}
        <div className="mt-auto pt-4 border-t border-white/[0.06] space-y-2 text-[11px] font-mono">
          <div className="text-[10px] uppercase text-slate-500">Módulos de Sistema</div>
          {[
            { id: 'operator', name: 'Operator' },
            { id: 'finance', name: 'Inversiones' },
            { id: 'security', name: 'Sentinel' }
          ].map(m => {
            const isOnline = status[m.id]?.online ?? true
            return (
              <div key={m.id} className="flex items-center justify-between text-slate-400 text-[10px]">
                <span>{m.name}</span>
                <span className="flex items-center gap-1.5">
                  <span className={`w-1.5 h-1.5 rounded-full ${isOnline ? 'bg-emerald-400' : 'bg-slate-600'}`} />
                  <span className="text-[9px] text-slate-500">{isOnline ? 'ONLINE' : 'STANDBY'}</span>
                </span>
              </div>
            )
          })}
        </div>
      </aside>

      {/* CONTENIDO PRINCIPAL */}
      <main className="flex-1 min-w-0 overflow-auto flex flex-col">
        {view === 'command' && (
          <div className="h-full flex flex-col">
            {/* SUB-HEADER TÉCNICO SOBRIO */}
            <div className="h-12 border-b border-white/[0.06] px-6 flex items-center justify-between bg-[#0b0e14]">
              <div className="flex items-center gap-3 text-xs">
                <span className="text-slate-400 font-medium">CENTRO DE MANDO // RED ESPACIAL</span>
                <span className="text-slate-600 font-mono">|</span>
                <span className="text-[11px] font-mono text-slate-400">
                  {projects.length} Workspaces · {activeProject?.name || 'Standby'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsAudioEnabled(!isAudioEnabled)}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-mono border transition-all ${
                    isAudioEnabled
                      ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-400'
                      : 'bg-white/[0.02] border-white/10 text-slate-400 hover:text-slate-200'
                  }`}
                  title={isAudioEnabled ? 'Síntesis de voz activa' : 'Activar voz neural'}
                >
                  {isAudioEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                  <span>{isAudioEnabled ? 'AUDIO ON' : 'AUDIO MUTE'}</span>
                </button>
              </div>
            </div>

            {/* SPLIT VIEW: GRAFO A LA IZQUIERDA + OPERADOR / TELEMETRÍA A LA DERECHA */}
            <div className="flex-1 min-h-0 flex">
              {/* ÁREA DE GRAFO INTERACTIVO */}
              <div className="flex-1 relative bg-[#090c10]">
                <Neural3DCanvas
                  selectedId={selectedNode?.id}
                  onSelectNode={(node) => {
                    setSelectedNode(node)
                    if (node.kind === 'project' && node.details) {
                      setActiveProject(node.details)
                    }
                  }}
                  onOpenArea={go}
                />
                
                {/* Overlay de leyenda discreta */}
                <div className="absolute left-5 bottom-4 flex items-center gap-4 text-[10px] font-mono text-slate-500 bg-[#0c1017]/90 px-3 py-1.5 rounded border border-white/[0.06]">
                  <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-slate-300"></span> Core</span>
                  <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-blue-400"></span> Workspace</span>
                  <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-400"></span> Inversiones</span>
                  <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-400"></span> Seguridad</span>
                </div>
              </div>

              {/* PANEL DERECHO: OPERADOR CHAT & TELEMETRÍA */}
              <div className="w-96 shrink-0 border-l border-white/[0.06] bg-[#0c1017] flex flex-col">
                {/* TARJETAS DE ATENCIÓN ESTRATÉGICA */}
                <div className="p-4 border-b border-white/[0.06] space-y-2">
                  <div className="text-[10px] uppercase font-mono tracking-wider text-slate-500 mb-2">Telemetría de Áreas</div>
                  <div className="grid grid-cols-2 gap-2">
                    {alerts.map(a => (
                      <button
                        key={a.area}
                        onClick={() => go(a.to)}
                        className="text-left p-2.5 rounded-lg bg-[#101520] border border-white/[0.06] hover:border-white/20 transition-all"
                      >
                        <div className="flex items-center justify-between text-[11px] font-medium text-slate-300 mb-1">
                          <span>{a.area}</span>
                          <span className={`w-1.5 h-1.5 rounded-full ${dot[a.tone as keyof typeof dot]}`} />
                        </div>
                        <div className="text-[10px] text-slate-400 line-clamp-1">{a.text}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* DETALLE DEL NODO SELECCIONADO (SI LO HAY) */}
                {selectedNode && (
                  <div className="px-4 py-3 border-b border-white/[0.06] bg-[#10141e] text-xs">
                    <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 uppercase">
                      <span>Nodo seleccionado: {selectedNode.kind}</span>
                      <button onClick={() => setSelectedNode(null)} className="hover:text-slate-200">×</button>
                    </div>
                    <div className="font-semibold text-slate-200 mt-1">{selectedNode.label}</div>
                    {selectedNode.kind === 'project' && (
                      <button
                        onClick={() => switchProject(selectedNode.label)}
                        className="mt-2 text-[10px] font-mono px-2 py-1 rounded bg-blue-950/40 border border-blue-500/40 text-blue-400 hover:bg-blue-900/50"
                      >
                        Establecer como activo
                      </button>
                    )}
                  </div>
                )}

                {/* CONSOLA DE DIÁLOGO DEL OPERADOR */}
                <div className="p-3 border-b border-white/[0.06] bg-[#0b0e14] flex items-center justify-between">
                  <span className="text-[11px] font-mono font-medium text-slate-300 flex items-center gap-1.5">
                    <Terminal className="w-3.5 h-3.5 text-blue-400" />
                    CONSOLA OPERADOR // NEURAL ADVISOR
                  </span>
                  {isThinking && (
                    <span className="text-[9px] font-mono text-blue-400 animate-pulse">PROCESANDO...</span>
                  )}
                </div>

                {/* MENSAJES */}
                <div className="flex-1 p-3 overflow-y-auto space-y-3 font-mono text-xs">
                  {chatMessages.map((m, idx) => (
                    <div key={idx} className={m.sender === 'user' ? 'text-right' : 'text-left'}>
                      <div className="text-[9px] text-slate-500 mb-0.5">
                        {m.sender === 'user' ? 'OPERADOR DANIEL' : 'J.A.R.V.I.S.'} · {m.time}
                      </div>
                      <div
                        className={`inline-block p-2.5 rounded-lg text-left leading-relaxed ${
                          m.sender === 'user'
                            ? 'bg-blue-950/40 border border-blue-500/30 text-blue-200'
                            : 'bg-[#101522] border border-white/[0.07] text-slate-300'
                        }`}
                      >
                        {m.text}
                      </div>
                    </div>
                  ))}
                </div>

                {/* INPUT DE CHAT */}
                <form onSubmit={handleSendMessage} className="p-2 border-t border-white/[0.06] bg-[#0b0e14] flex gap-2">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={e => setChatInput(e.target.value)}
                    placeholder="Instrucción u orden para Jarvis..."
                    className="flex-1 bg-[#101520] border border-white/10 rounded px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-blue-500/50 font-mono"
                  />
                  <button
                    type="submit"
                    disabled={isThinking}
                    className="px-3 py-1.5 rounded bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium transition-all disabled:opacity-40"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}

        {view === 'finance' && (
          <div className="p-8 max-w-7xl">
            <Header t="Inversiones & Preservación" s="Terminal cuantitativa asimétrica · Telemetría en vivo y Criterio de Kelly" />
            <FinancePanel />
          </div>
        )}

        {view === 'security' && (
          <div className="p-8 max-w-7xl">
            <Header t="Seguridad Digital & Sentinel" s="DevSecOps · Monitoreo de activos, secretos y huella digital" />
            <SecurityPanel />
          </div>
        )}
      </main>
    </div>
  )
}

const Header = ({ t, s }: { t: string; s: string }) => (
  <div className="mb-6 pb-4 border-b border-white/[0.06]">
    <h1 className="text-lg font-semibold text-slate-100">{t}</h1>
    <div className="text-xs text-slate-500 mt-0.5 font-mono">{s}</div>
  </div>
)
