import { useState } from 'react';
import { Database, Radio, GitBranch, RefreshCw, ChevronDown, ChevronUp, Bot } from 'lucide-react';
import type { SentinelLiveFeed } from '../types/portfolio';
import { isFeedStale } from '../data/opportunityBuilder';

interface FinanceTelemetryBadgeProps {
  feed: SentinelLiveFeed | null;
  onRefresh: () => void;
  isRefreshing?: boolean;
}

export const FinanceTelemetryBadge = ({ feed, onRefresh, isRefreshing }: FinanceTelemetryBadgeProps) => {
  const [isExpanded, setIsExpanded] = useState<boolean>(false);

  const stale = isFeedStale(feed);
  const dataMode = feed?.dataMode || (feed ? 'live' : 'offline');

  const modeBadge = !feed
    ? { text: 'OFFLINE / SIN FEED', bg: 'bg-rose-500/20 text-rose-300 border-rose-500/40' }
    : dataMode === 'live' && !stale
    ? { text: 'TELEMETRÍA EN VIVO', bg: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' }
    : dataMode === 'reference'
    ? { text: 'DATOS DE REFERENCIA', bg: 'bg-amber-500/20 text-amber-300 border-amber-500/40' }
    : { text: 'DATOS PARCIALES / STALE', bg: 'bg-amber-500/20 text-amber-300 border-amber-500/40' };

  const formattedDate = feed?.generatedAt
    ? new Date(feed.generatedAt).toLocaleString('es-ES', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      })
    : 'No registrado';

  return (
    <div className="hud-card-inner rounded-2xl border border-cyan-400/30 p-3.5 text-xs font-mono mb-6 transition-all shadow-[0_0_20px_rgba(6,182,212,0.15)]">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2.5 w-2.5">
              <span
                className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                  feed?.trafficLight === 'VERDE'
                    ? 'bg-emerald-400'
                    : feed?.trafficLight === 'ROJO'
                    ? 'bg-rose-400'
                    : 'bg-amber-400'
                }`}
              />
              <span
                className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
                  feed?.trafficLight === 'VERDE'
                    ? 'bg-emerald-500'
                    : feed?.trafficLight === 'ROJO'
                    ? 'bg-rose-500'
                    : 'bg-amber-500'
                }`}
              />
            </span>
            <span className="font-bold text-white tracking-wider flex items-center gap-1.5 text-neon-cyan">
              <Radio className="w-3.5 h-3.5 text-cyan-400" />
              <span>JAGUAR QUANT TELEMETRY</span>
            </span>
          </div>

          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border tracking-wider ${modeBadge.bg}`}>
            {modeBadge.text}
          </span>
        </div>

        {/* Action and expand button */}
        <div className="flex items-center gap-2">
          <button
            onClick={onRefresh}
            disabled={isRefreshing}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl hud-card-inner text-cyan-300 hover:text-white border border-cyan-400/40 hover:border-cyan-300 transition-all text-[11px]"
            title="Recargar feed de inversiones"
          >
            <RefreshCw className={`w-3 h-3 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>Sincronizar Feed</span>
          </button>

          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="flex items-center gap-1 px-2 py-1 rounded-xl hud-card-inner text-slate-300 hover:text-white border border-cyan-400/30 text-[11px]"
          >
            <span>{isExpanded ? 'Contraer' : 'Detalles de Fuente'}</span>
            {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>
        </div>
      </div>

      {/* Expanded Metadata Grid */}
      {isExpanded && (
        <div className="mt-3.5 pt-3 border-t border-cyan-400/20 grid grid-cols-1 md:grid-cols-3 gap-3 text-[11px]">
          <div className="hud-card-inner p-2.5 rounded-xl border border-cyan-400/20">
            <span className="text-cyan-300 block font-bold flex items-center gap-1 mb-1">
              <GitBranch className="w-3 h-3" /> Repositorio Fuente (Upstream)
            </span>
            <div className="text-slate-200">
              Módulo local: <code className="text-cyan-200 bg-black/40 px-1 py-0.5 rounded">03_inversiones</code>
            </div>
            <div className="text-slate-400 text-[10px] mt-0.5">
              Reflejado en <code className="text-slate-300">jarvis/web/src/finance</code> (Monorepo GitHub Pages)
            </div>
          </div>

          <div className="hud-card-inner p-2.5 rounded-xl border border-cyan-400/20">
            <span className="text-cyan-300 block font-bold flex items-center gap-1 mb-1">
              <Database className="w-3 h-3" /> Ingestor Cuantitativo
            </span>
            <div className="text-slate-200">
              Script: <code className="text-cyan-200 bg-black/40 px-1 py-0.5 rounded">feed_sentinel.py</code>
            </div>
            <div className="text-slate-300 text-[10px] mt-0.5">
              Último escaneo: <strong className="text-white">{formattedDate}</strong>
            </div>
          </div>

          <div className="hud-card-inner p-2.5 rounded-xl border border-cyan-400/20">
            <span className="text-amber-300 block font-bold flex items-center gap-1 mb-1">
              <Bot className="w-3 h-3" /> Contrato de Operador Autónomo
            </span>
            <div className="text-slate-200">
              Endpoint: <code className="text-amber-200 bg-black/40 px-1 py-0.5 rounded">/feed/finance</code>
            </div>
            <div className="text-slate-400 text-[10px] mt-0.5">
              Próximo: <code className="text-slate-300">POST /api/finance/order</code> para control por voz/agente
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
