import { SentinelPanel } from './sentinel/SentinelPanel'

export function SecurityPanel() {
  return (
    <div className="space-y-6 pb-10">
      <div className="border-b border-white/[0.08] pb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-xl shadow-[0_0_20px_rgba(6,182,212,0.2)]">
            🛡️
          </div>
          <div>
            <h1 className="text-lg font-bold text-white tracking-wide">
              SENTINEL // Auditoría de Calidad Web, DevSecOps & Huella Digital
            </h1>
            <p className="text-xs text-slate-400">
              Verificador integral de tus páginas web en ~/Documents y GitHub Pages · 100% independiente del módulo financiero.
            </p>
          </div>
        </div>
      </div>
      <SentinelPanel />
    </div>
  )
}
