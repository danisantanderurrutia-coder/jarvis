import { useState } from 'react';
import type { ForwardPosition, ForwardWeekSummary } from '../types/portfolio';
import { Layers, Calendar, CheckSquare, XCircle, AlertCircle, RefreshCw } from 'lucide-react';

interface WeeklyForwardTrackerProps {
  currentBalance: number;
  openPositions: ForwardPosition[];
  currentWeek?: ForwardWeekSummary;
  onResolvePosition: (positionId: string, outcome: 'WIN' | 'LOSS', finalDeltaPnl: number) => void;
  onResetWeeklySprint: () => void;
}

export const WeeklyForwardTracker = ({
  currentBalance,
  openPositions = [],
  currentWeek,
  onResolvePosition,
  onResetWeeklySprint,
}: WeeklyForwardTrackerProps) => {
  const [selectedResolvingId, setSelectedResolvingId] = useState<string | null>(null);
  const [customPnl, setCustomPnl] = useState<number>(0);

  // Rendimiento frente a T-Bills pasivo de los $100 base
  const initialBase = currentWeek?.initialBalance || 100.0;
  const netWeeklyReturnPct = (((currentBalance - initialBase) / initialBase) * 100).toFixed(2);
  const passiveBenchmark = 100.14; // +$0.14 estimado por 7 días a ~4.5% anual
  const alphaVsBenchmark = (currentBalance - passiveBenchmark).toFixed(2);

  return (
    <div className="hud-panel rounded-3xl p-6 relative overflow-hidden transition-all duration-300">
      <div className="hud-corner-tl" />
      <div className="hud-corner-tr" />
      <div className="hud-corner-bl" />
      <div className="hud-corner-br" />

      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-4 border-b border-cyan-400/30 gap-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-2xl hud-card-inner text-cyan-300 border border-cyan-400/40 shadow-[0_0_15px_rgba(6,182,212,0.3)]">
            <Layers className="w-5 h-5 text-cyan-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-black text-white flex items-center gap-2 text-neon-cyan">
                SPRINT SEMANAL DE FORWARD TESTING (100 UNIDADES)
              </h3>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-950 text-cyan-300 border border-cyan-400/50">
                AUDITORÍA REAL
              </span>
            </div>
            <p className="text-xs text-slate-200">
              Prueba empírica de 7 días: evalúa si la asimetría y el filtrado por IA generaron Alfa vs el benchmark pasivo
            </p>
          </div>
        </div>

        <button
          onClick={onResetWeeklySprint}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold hud-card-inner text-cyan-300 hover:text-white border border-cyan-400/40 hover:border-cyan-300 transition-all shadow-[0_0_15px_rgba(6,182,212,0.2)]"
          title="Reiniciar sprint semanal con saldo base de $100"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Nuevo Sprint Semanal ($100)</span>
        </button>
      </div>

      {/* KPI Comparison Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4 text-xs font-mono">
        <div className="hud-card-inner p-3 rounded-2xl border border-cyan-400/30">
          <span className="text-[10px] uppercase text-cyan-300 block font-bold">Retorno Semanal</span>
          <span
            className={`text-base font-black ${
              Number(netWeeklyReturnPct) >= 0 ? 'text-neon-emerald' : 'text-neon-rose'
            }`}
          >
            {Number(netWeeklyReturnPct) >= 0 ? `+${netWeeklyReturnPct}%` : `${netWeeklyReturnPct}%`}
          </span>
          <span className="text-[10px] text-cyan-200/70 block mt-0.5">Base: ${initialBase.toFixed(2)}</span>
        </div>

        <div className="hud-card-inner p-3 rounded-2xl border border-cyan-400/30">
          <span className="text-[10px] uppercase text-blue-300 block font-bold">Benchmark T-Bills</span>
          <span className="text-base font-black text-blue-300 drop-shadow-[0_0_10px_rgba(96,165,250,0.8)]">
            ${passiveBenchmark.toFixed(2)}
          </span>
          <span className="text-[10px] text-cyan-200/70 block mt-0.5">+4.5% anual sin operar</span>
        </div>

        <div className="hud-card-inner p-3 rounded-2xl border border-cyan-400/30">
          <span className="text-[10px] uppercase text-cyan-300 block font-bold">Alfa Generado</span>
          <span
            className={`text-base font-black ${
              Number(alphaVsBenchmark) >= 0 ? 'text-neon-emerald' : 'text-neon-rose'
            }`}
          >
            {Number(alphaVsBenchmark) >= 0 ? `+$${alphaVsBenchmark}` : `-$${Math.abs(Number(alphaVsBenchmark)).toFixed(2)}`}
          </span>
          <span className="text-[10px] text-cyan-200/70 block mt-0.5">Vs no haber hecho nada</span>
        </div>

        <div className="hud-card-inner p-3 rounded-2xl border border-cyan-400/30">
          <span className="text-[10px] uppercase text-amber-300 block font-bold">Posiciones Abiertas</span>
          <span className="text-base font-black text-amber-300 drop-shadow-[0_0_10px_rgba(245,158,11,0.8)]">
            {openPositions.length} en vuelo
          </span>
          <span className="text-[10px] text-cyan-200/70 block mt-0.5">Pendientes de auditoría</span>
        </div>
      </div>

      {/* Active Forward Positions Table */}
      <div className="mt-5">
        <h4 className="text-xs font-mono font-bold text-cyan-300 uppercase tracking-wider mb-2 flex items-center gap-1.5">
          <Calendar className="w-3.5 h-3.5 text-cyan-400" />
          <span>Posiciones del Forward Test en Seguimiento:</span>
        </h4>

        {openPositions.length === 0 ? (
          <div className="hud-card-inner p-4 rounded-2xl border border-cyan-400/20 text-center text-xs text-slate-300 font-mono">
            No hay posiciones abiertas esta semana. Cuando ejecutes una tesis en la consola, quedará registrada aquí para auditar su rendimiento real al final de la semana.
          </div>
        ) : (
          <div className="space-y-3">
            {openPositions.map((pos) => {
              const isResolving = selectedResolvingId === pos.id;
              return (
                <div
                  key={pos.id}
                  className="hud-card-inner p-3.5 rounded-2xl border border-cyan-400/30 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 text-xs font-mono"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="px-2 py-0.5 rounded font-black bg-cyan-500/20 text-cyan-300 border border-cyan-400/40">
                        {pos.ticker}
                      </span>
                      <span className="text-white font-bold">{pos.title}</span>
                      <span className="text-[10px] text-cyan-200/70">({pos.openedAt})</span>
                    </div>
                    <div className="text-[11px] text-slate-300">
                      Ticket asignado: <strong className="text-neon-cyan">${pos.ticketAmount.toFixed(2)}</strong> |{' '}
                      {pos.notes}
                    </div>
                  </div>

                  {/* Resolution trigger */}
                  <div className="flex items-center gap-2 self-end md:self-auto">
                    {!isResolving ? (
                      <button
                        onClick={() => {
                          setSelectedResolvingId(pos.id);
                          setCustomPnl(0);
                        }}
                        className="px-3 py-1.5 rounded-xl font-bold bg-slate-900/80 hover:bg-cyan-950/80 text-cyan-300 border border-cyan-400/50 hover:border-cyan-300 transition-all text-xs flex items-center gap-1"
                      >
                        <CheckSquare className="w-3.5 h-3.5 text-cyan-400" />
                        <span>Auditar / Liquidar</span>
                      </button>
                    ) : (
                      <div className="flex items-center gap-2 p-1.5 rounded-xl hud-card-inner border border-cyan-400/50">
                        <span className="text-[10px] text-slate-200">PnL real ($):</span>
                        <input
                          type="number"
                          step="0.05"
                          value={customPnl}
                          onChange={(e) => setCustomPnl(Number(e.target.value))}
                          className="w-16 px-1.5 py-0.5 rounded bg-slate-950 border border-cyan-400 text-white font-mono text-xs text-center"
                        />
                        <button
                          onClick={() => {
                            onResolvePosition(pos.id, customPnl >= 0 ? 'WIN' : 'LOSS', customPnl);
                            setSelectedResolvingId(null);
                          }}
                          className="px-2 py-1 rounded bg-emerald-500/30 hover:bg-emerald-500/50 text-emerald-300 border border-emerald-400 text-xs font-bold"
                          title="Confirmar resultado"
                        >
                          Guardar
                        </button>
                        <button
                          onClick={() => setSelectedResolvingId(null)}
                          className="p-1 rounded text-slate-400 hover:text-white"
                          title="Cancelar"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Didactic disclaimer footer */}
      <div className="mt-4 pt-3 border-t border-cyan-400/20 text-[11px] font-mono text-cyan-200/70 flex items-center gap-1.5">
        <AlertCircle className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
        <span>
          Entorno pedagógico local: Este forward-test compara la asimetría teórica con la realidad del mercado al final de cada ciclo semanal sin arriesgar capital real.
        </span>
      </div>
    </div>
  );
};
