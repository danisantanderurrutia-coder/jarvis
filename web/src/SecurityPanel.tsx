import { SecurityHubEmbedded } from './SecurityHubEmbedded'

export function SecurityPanel() {
  return (
    <div className="space-y-6">
      <div className="border-b border-white/[0.08] pb-4">
        <div className="flex items-center gap-2.5">
          <span className="text-2xl">🛡️</span>
          <div>
            <h1 className="text-lg font-bold text-white tracking-wide">SENTINEL // Centro de Seguridad & Huella Digital</h1>
            <p className="text-xs text-slate-400">Auditoría web, blindaje contra vulnerabilidades, rastreo OSINT y control de higiene.</p>
          </div>
        </div>
      </div>
      <SecurityHubEmbedded />
    </div>
  )
}
