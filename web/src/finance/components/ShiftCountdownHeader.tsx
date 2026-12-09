import { useState, useEffect } from 'react';
import type { ShiftType, SentinelLiveFeed } from '../types/portfolio';
import { isFeedStale } from '../data/opportunityBuilder';
import { Sun, Moon, Radio, Clock, RefreshCw } from 'lucide-react';

interface ShiftCountdownHeaderProps {
  activeShift: ShiftType;
  onSelectShift: (shift: ShiftType) => void;
  sentinelFeed: SentinelLiveFeed | null;
  onRefreshFeed: () => void;
}

export const ShiftCountdownHeader = ({
  activeShift,
  onSelectShift,
  sentinelFeed,
  onRefreshFeed,
}: ShiftCountdownHeaderProps) => {
  const [timeLeft, setTimeLeft] = useState<string>('');
  const [nextShiftLabel, setNextShiftLabel] = useState<string>('');

  useEffect(() => {
    const calculateCountdown = () => {
      const now = new Date();
      const currentHours = now.getHours();
      const currentMinutes = now.getMinutes();
      const currentSeconds = now.getSeconds();

      let targetHour = 8;
      let label = 'Turno AM (08:00)';

      if (currentHours >= 8 && currentHours < 18) {
        targetHour = 18;
        label = 'Turno PM (18:00)';
      } else if (currentHours >= 18) {
        targetHour = 8 + 24;
        label = 'Turno AM Mañana (08:00)';
      }

      const totalTargetSeconds = targetHour * 3600;
      const totalCurrentSeconds = currentHours * 3600 + currentMinutes * 60 + currentSeconds;
      let diffSeconds = totalTargetSeconds - totalCurrentSeconds;
      if (diffSeconds < 0) diffSeconds += 24 * 3600;

      const hrs = Math.floor(diffSeconds / 3600);
      const mins = Math.floor((diffSeconds % 3600) / 60);
      const secs = diffSeconds % 60;

      setTimeLeft(
        `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
      );
      setNextShiftLabel(label);
    };

    calculateCountdown();
    const interval = setInterval(calculateCountdown, 1000);
    return () => clearInterval(interval);
  }, []);

  const trafficLight = sentinelFeed?.trafficLight || 'AMARILLO';

  // Estado de la fuente de datos: nunca presentar respaldo o datos viejos como reales
  const stale = isFeedStale(sentinelFeed);
  const dataStatus = !sentinelFeed
    ? { label: 'SIN FEED: ejecuta backend/feed_sentinel.py', cls: 'bg-amber-500/20 text-amber-300 border-amber-400' }
    : sentinelFeed.dataMode === 'reference' || sentinelFeed.dataMode === 'partial'
    ? {
        label: sentinelFeed.dataMode === 'reference' ? 'REFERENCIA / SIN CONEXIÓN' : 'PARCIAL: FUENTE EN REFERENCIA',
        cls: 'bg-amber-500/20 text-amber-300 border-amber-400',
      }
    : !sentinelFeed.dataMode
    ? { label: 'FEED ANTIGUO: origen desconocido', cls: 'bg-amber-500/20 text-amber-300 border-amber-400' }
    : stale
    ? { label: 'DESACTUALIZADO', cls: 'bg-amber-500/20 text-amber-300 border-amber-400' }
    : { label: 'EN VIVO', cls: 'bg-emerald-500/20 text-emerald-300 border-emerald-400' };
  const generatedLabel = sentinelFeed
    ? new Date(sentinelFeed.generatedAt).toLocaleString('es-ES', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '';

  return (
    <div className="hud-panel rounded-3xl p-4 sm:p-5 relative overflow-hidden transition-all duration-300">
      <div className="hud-corner-tl" />
      <div className="hud-corner-tr" />
      <div className="hud-corner-bl" />
      <div className="hud-corner-br" />

      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
        {/* Left: Semaphore status pill and live scanner info */}
        <div className="flex items-center gap-3.5">
          <div
            className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border-2 shadow-[0_0_20px_rgba(6,182,212,0.4)] ${
              trafficLight === 'VERDE'
                ? 'hud-card-inner border-emerald-400 text-emerald-300 shadow-[0_0_20px_rgba(16,185,129,0.5)]'
                : trafficLight === 'ROJO'
                ? 'hud-card-inner border-rose-400 text-rose-300 shadow-[0_0_20px_rgba(244,63,94,0.5)]'
                : 'hud-card-inner border-amber-400 text-amber-300 shadow-[0_0_20px_rgba(245,158,11,0.5)]'
            }`}
          >
            <Radio className="w-6 h-6 animate-pulse" />
          </div>

          <div>
            <div className="flex items-center gap-2">
              <span
                className={`text-[11px] font-mono font-black uppercase px-2.5 py-0.5 rounded-full border tracking-wider ${
                  trafficLight === 'VERDE'
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.4)]'
                    : trafficLight === 'ROJO'
                    ? 'bg-rose-500/20 text-rose-300 border-rose-400 shadow-[0_0_10px_rgba(244,63,94,0.4)]'
                    : 'bg-amber-500/20 text-amber-300 border-amber-400 shadow-[0_0_10px_rgba(245,158,11,0.4)]'
                }`}
              >
                Semáforo {trafficLight}
              </span>
              <span className={`text-[10px] font-mono font-black uppercase px-2 py-0.5 rounded-full border ${dataStatus.cls}`}>
                {dataStatus.label}
                {sentinelFeed && ` · ${generatedLabel}`}
              </span>
              <span className="text-[11px] text-cyan-200 font-mono hidden sm:inline">
                REGLA TALEB: MÁXIMO 2 CHEQUEOS DIARIOS
              </span>
            </div>
            <h2 className="text-sm sm:text-base font-black text-white mt-1 leading-snug text-neon-cyan">
              {sentinelFeed?.verdictTitle || 'Escáner Centinela de Oportunidades'}
            </h2>
            <p className="text-xs text-slate-200 line-clamp-1">
              {sentinelFeed?.verdictSummary || 'Monitoreo de Funding Rates y contratos convexos en vivo.'}
            </p>
            {sentinelFeed?.marketRegime && (
              <div className="mt-2 flex flex-wrap items-center gap-2.5 text-[11px] font-mono">
                <span className="px-2 py-0.5 rounded-md hud-card-inner border border-cyan-400/40 text-cyan-200 font-bold">
                  RÉGIMEN: <strong className="text-white">{sentinelFeed.marketRegime.label}</strong>
                </span>
                {/* Micro-gauge SVG horizontal (MIEDO -> EUFORIA) */}
                <div className="flex items-center gap-1.5" title={sentinelFeed.marketRegime.summary}>
                  <span className="text-[9px] text-rose-300 font-bold">MIEDO</span>
                  <svg width="86" height="10" viewBox="0 0 86 10" className="overflow-visible">
                    <defs>
                      <linearGradient id="regimeBar" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#fb7185" />
                        <stop offset="50%" stopColor="#fbbf24" />
                        <stop offset="100%" stopColor="#34d399" />
                      </linearGradient>
                    </defs>
                    <rect x="0" y="3" width="86" height="4" rx="2" fill="url(#regimeBar)" opacity="0.45" />
                    <circle
                      cx={Math.max(4, Math.min(82, (sentinelFeed.marketRegime.score / 100) * 86))}
                      cy="5"
                      r="4"
                      fill="#22d3ee"
                      stroke="#08182e"
                      strokeWidth="1.5"
                    />
                  </svg>
                  <span className="text-[9px] text-emerald-300 font-bold">EUFORIA</span>
                </div>
                <span className="text-[10px] text-cyan-200/80 hidden xl:inline">
                  {sentinelFeed.marketRegime.fearGreedValue !== null
                    ? `F&G ${sentinelFeed.marketRegime.fearGreedValue}`
                    : 'F&G n/d'}{' '}
                  · Funding medio {sentinelFeed.marketRegime.avgFundingApyPct.toFixed(1)}% APY
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Center: Shift Switcher Tabs */}
        <div className="flex items-center gap-2 hud-card-inner p-1.5 rounded-2xl border border-cyan-400/40 self-center lg:self-auto">
          <button
            onClick={() => onSelectShift('AM')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-black transition-all ${
              activeShift === 'AM'
                ? 'bg-amber-500 text-slate-950 shadow-[0_0_20px_rgba(245,158,11,0.6)] ring-1 ring-amber-300'
                : 'text-slate-300 hover:text-white hover:bg-cyan-500/10'
            }`}
          >
            <Sun className="w-4 h-4" />
            <span>Turno AM (08:00)</span>
          </button>
          <button
            onClick={() => onSelectShift('PM')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-black transition-all ${
              activeShift === 'PM'
                ? 'bg-indigo-600 text-white shadow-[0_0_20px_rgba(99,102,241,0.6)] ring-1 ring-indigo-300'
                : 'text-slate-300 hover:text-white hover:bg-cyan-500/10'
            }`}
          >
            <Moon className="w-4 h-4" />
            <span>Turno PM (18:00)</span>
          </button>
        </div>

        {/* Right: Anti-overtrading countdown timer */}
        <div className="flex items-center justify-between lg:justify-end gap-3 border-t lg:border-t-0 pt-3 lg:pt-0 border-cyan-400/20">
          <div className="hud-card-inner px-4 py-2 rounded-2xl border border-cyan-400/50 text-right shadow-[0_0_15px_rgba(6,182,212,0.2)]">
            <div className="text-[10px] text-cyan-300 uppercase font-mono tracking-wider flex items-center gap-1 justify-end font-bold">
              <Clock className="w-3 h-3 text-cyan-400" />
              <span>Próxima Ventana ({nextShiftLabel})</span>
            </div>
            <div className="text-lg font-black font-mono text-white text-neon-cyan tracking-widest mt-0.5">
              {timeLeft || '--:--:--'}
            </div>
          </div>

          <button
            onClick={onRefreshFeed}
            className="p-2.5 rounded-2xl hud-card-inner hover:bg-cyan-500/20 border border-cyan-400/50 text-cyan-300 hover:text-white transition-all shadow-[0_0_15px_rgba(6,182,212,0.2)]"
            title="Recargar datos del centinela"
          >
            <RefreshCw className="w-4 h-4 text-cyan-300" />
          </button>
        </div>
      </div>
    </div>
  );
};
