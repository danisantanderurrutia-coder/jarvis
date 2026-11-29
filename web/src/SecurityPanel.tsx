import { SecurityHubEmbedded } from './finance/components/SecurityHubEmbedded'

export function SecurityPanel() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <h2 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
          <span>🛡️</span> Sentinel Security Hub
        </h2>
        <p className="text-xs text-slate-400">
          Centro de auditoría web, huella digital, higiene y blindaje de proyectos integrado en Jarvis.
        </p>
      </div>
      <SecurityHubEmbedded />
    </div>
  )
}
