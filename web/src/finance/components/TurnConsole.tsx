import { useState } from 'react';
import type { TurnOpportunity, ShiftType } from '../types/portfolio';
import { Sun, Moon, Shield, Target, AlertTriangle, Play, CheckCircle2, XCircle } from 'lucide-react';

interface TurnConsoleProps {
  opportunities: TurnOpportunity[];
  currentBalance: number;
  activeShift: ShiftType;
  onShiftChange: (shift: ShiftType) => void;
  onExecuteThesis: (opportunity: TurnOpportunity, outcomeSuccess: boolean) => void;
  onDiscardThesis: (opportunity: TurnOpportunity) => void;
}

const SOURCE_BADGE: Record<string, { label: string; cls: string } | undefined> = {
  live: { label: 'DATO EN VIVO', cls: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/60' },
  reference: { label: 'REFERENCIA / SIN CONEXIÓN', cls: 'bg-amber-500/20 text-amber-300 border-amber-400/60' },
  example: { label: 'EJEMPLO ILUSTRATIVO', cls: 'bg-fuchsia-500/20 text-fuchsia-300 border-fuchsia-400/60' },
};

export const TurnConsole = ({
  opportunities,
  currentBalance,
  activeShift,
  onShiftChange,
  onExecuteThesis,
  onDiscardThesis,
}: TurnConsoleProps) => {
  const [selectedOppIndex, setSelectedOppIndex] = useState<number>(0);
  const [simulatedOutcome, setSimulatedOutcome] = useState<'WIN' | 'LOSS'>('WIN');

  const filteredOpportunities = opportunities.filter(o => o.shift === activeShift);
  const activeOpp = filteredOpportunities[selectedOppIndex] || filteredOpportunities[0];

  const handleShiftChange = (shift: ShiftType) => {
    onShiftChange(shift);
    setSelectedOppIndex(0);
  };

  const hasBackendScan = filteredOpportunities.some((o) => o.source === 'live' || o.source === 'reference');
  const badge = activeOpp ? SOURCE_BADGE[activeOpp.source] : undefined;

  if (!activeOpp) {
    return (
      <div className="hud-panel rounded-3xl p-6 text-center text-slate-300">
        No hay oportunidades configuradas para este turno.
      </div>
    );
  }

  const isPreserveOnly = activeOpp.ticker === 'CASH-PRESERVE' || activeOpp.capitalRequired === 0;
  // El carry delta-neutral no tiene precio de entrada/stop/objetivo; la preservación tampoco.
  const noPrices = isPreserveOnly || activeOpp.category === 'delta_neutral';
  const fmtPrice = (v: number) => (noPrices ? '—' : `$${v.toFixed(2)}`);

  return (
    <div className="hud-panel rounded-3xl p-6 sm:p-7 relative overflow-hidden transition-all duration-300">
      <div className="hud-corner-tl" />
      <div className="hud-corner-tr" />
      <div className="hud-corner-bl" />
      <div className="hud-corner-br" />

      {/* Shift Switcher Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-6 border-b border-cyan-400/30 gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
            <h2 className="text-lg sm:text-xl font-black tracking-tight text-white text-neon-cyan">
              CONSOLA DE DECISIÓN HOLOGRÁFICA (2 CHEQUEOS)
            </h2>
          </div>
          <p className="text-xs text-slate-200 mt-1">
            Regla de oro: No operar por aburrimiento. Solo se evalúa en Turno AM (08:00) y Turno PM (18:00).
          </p>
        </div>

        {/* Shift selector pills */}
        <div className="hud-card-inner p-1.5 rounded-2xl border border-cyan-400/40 flex items-center gap-1.5 self-stretch sm:self-auto">
          <button
            onClick={() => handleShiftChange('AM')}
            className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeShift === 'AM'
                ? 'bg-amber-500 text-slate-950 shadow-[0_0_20px_rgba(245,158,11,0.6)] font-black'
                : 'text-slate-300 hover:text-white hover:bg-cyan-500/10'
            }`}
          >
            <Sun className="w-4 h-4" />
            <span>Turno AM (08:00 Apertura)</span>
          </button>
          <button
            onClick={() => handleShiftChange('PM')}
            className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeShift === 'PM'
                ? 'bg-indigo-600 text-white shadow-[0_0_20px_rgba(99,102,241,0.6)] font-black'
                : 'text-slate-300 hover:text-white hover:bg-cyan-500/10'
            }`}
          >
            <Moon className="w-4 h-4" />
            <span>Turno PM (18:00 Cierre)</span>
          </button>
        </div>
      </div>

      {!hasBackendScan && (
        <div className="mt-4 text-xs font-mono text-amber-200 hud-card-inner border border-amber-400/50 rounded-xl px-3 py-2">
          No hay escaneo del backend para este turno. Ejecuta <strong>python3 backend/feed_sentinel.py</strong> en este
          turno para cargar datos de mercado; mientras tanto solo ves el ejemplo y la opción de preservar.
        </div>
      )}

      {/* Multiple opportunities tabs if available for this shift */}
      {filteredOpportunities.length > 1 && (
        <div className="flex items-center gap-2 mt-4 overflow-x-auto pb-1">
          <span className="text-xs text-cyan-300 font-mono font-bold">Alertas del turno:</span>
          {filteredOpportunities.map((opp, idx) => (
            <button
              key={opp.id}
              onClick={() => setSelectedOppIndex(idx)}
              className={`px-3 py-1 rounded-lg text-xs font-medium border transition-all ${
                selectedOppIndex === idx
                  ? 'bg-cyan-500/30 text-white border-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.4)]'
                  : 'hud-card-inner text-slate-300 border-cyan-400/30 hover:border-cyan-400/60'
              }`}
            >
              {opp.ticker}
            </button>
          ))}
        </div>
      )}

      {/* Main Opportunity Card */}
      <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 hud-card-inner border border-cyan-400/40 rounded-2xl p-6 flex flex-col justify-between">
          <div>
            {/* Badges row */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-md text-xs font-mono font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-400/50 shadow-[0_0_10px_rgba(6,182,212,0.3)]">
                  {activeOpp.ticker}
                </span>
                {badge && (
                  <span className={`px-2 py-1 rounded-md text-[10px] font-mono font-black border ${badge.cls}`}>
                    {badge.label}
                  </span>
                )}
                <span className="px-2.5 py-1 rounded-md text-xs font-medium hud-card-inner text-slate-200 border border-cyan-400/30">
                  Riesgo / Beneficio: <strong className="text-neon-emerald">{activeOpp.riskRewardRatio}</strong>
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-mono text-cyan-200">
                  Probabilidad implícita:
                </span>
                <span className={`text-xs font-bold font-mono px-2 py-0.5 rounded ${
                  activeOpp.winProbPercent === null
                    ? 'hud-card-inner text-slate-300 border border-cyan-400/30'
                    : activeOpp.winProbPercent >= 60 ? 'bg-emerald-500/30 text-emerald-300 border border-emerald-400/50' : 'bg-amber-500/30 text-amber-300 border border-amber-400/50'
                }`}>
                  {activeOpp.winProbPercent === null ? 'n/d' : `${activeOpp.winProbPercent}%`}
                </span>
              </div>
            </div>

            <h3 className="text-lg font-black text-white mb-2 leading-snug">
              {activeOpp.title}
            </h3>

            <p className="text-xs text-slate-200 leading-relaxed hud-card-inner p-3.5 rounded-xl border border-cyan-400/30 mb-5">
              {activeOpp.thesis}
            </p>

            {/* Trading Metrics Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
              <div className="hud-card-inner p-3 rounded-xl border border-cyan-400/30">
                <span className="text-[10px] uppercase font-mono text-cyan-300 block font-bold">Precio Entrada</span>
                <span className="text-sm font-black font-mono text-white text-neon-cyan">
                  {fmtPrice(activeOpp.entryPrice)}
                </span>
              </div>
              <div className="hud-card-inner p-3 rounded-xl border border-cyan-400/30">
                <span className="text-[10px] uppercase font-mono text-rose-300 block flex items-center gap-1 font-bold">
                  <AlertTriangle className="w-2.5 h-2.5" /> Stop-Loss
                </span>
                <span className="text-sm font-black font-mono text-rose-300 text-neon-rose">
                  {fmtPrice(activeOpp.stopLoss)}
                </span>
              </div>
              <div className="hud-card-inner p-3 rounded-xl border border-cyan-400/30">
                <span className="text-[10px] uppercase font-mono text-emerald-300 block flex items-center gap-1 font-bold">
                  <Target className="w-2.5 h-2.5" /> Precio Objetivo
                </span>
                <span className="text-sm font-black font-mono text-emerald-300 text-neon-emerald">
                  {fmtPrice(activeOpp.targetPrice)}
                </span>
              </div>
              <div className="hud-card-inner p-3 rounded-xl border border-cyan-400/30">
                <span className="text-[10px] uppercase font-mono text-cyan-300 block font-bold">Ticket Requerido</span>
                <span className="text-sm font-black font-mono text-cyan-300 text-neon-cyan">
                  ${activeOpp.capitalRequired.toFixed(2)}
                </span>
              </div>
            </div>

            <div className="text-[11px] text-cyan-200 flex items-center gap-2 mb-2 font-mono">
              <span className="text-cyan-400">Catalizador temporal:</span>
              <span className="text-white font-semibold">{activeOpp.catalystDate}</span>
            </div>

            {/* Comité Multi-Agente (Bull / Bear / Risk Manager) */}
            {activeOpp.agentCommittee && (
              <div className="mt-4 pt-3 border-t border-cyan-400/25">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                  <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-cyan-300">
                    Mesa de Debate Multi-Agente (TradingAgents / Kelly)
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono text-slate-300">
                      Convicción: <strong className="text-white">{activeOpp.agentCommittee.convictionScore}/100</strong>
                    </span>
                    <svg width="70" height="8" viewBox="0 0 70 8" aria-label="Convicción">
                      {Array.from({ length: 10 }).map((_, i) => {
                        const active = (i + 1) * 10 <= activeOpp.agentCommittee!.convictionScore;
                        const fill =
                          activeOpp.agentCommittee!.convictionScore >= 70
                            ? '#34d399'
                            : activeOpp.agentCommittee!.convictionScore >= 45
                            ? '#fbbf24'
                            : '#fb7185';
                        return (
                          <rect
                            key={i}
                            x={i * 7}
                            y="1"
                            width="5"
                            height="6"
                            rx="1"
                            fill={active ? fill : 'rgba(255,255,255,0.12)'}
                          />
                        );
                      })}
                    </svg>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-[11px]">
                  <div className="hud-card-inner p-2.5 rounded-xl border-l-2 border-l-emerald-400 border-cyan-400/25">
                    <span className="font-mono font-black text-emerald-300 block mb-0.5">AGENTE BULL</span>
                    <p className="text-slate-200 leading-snug line-clamp-3">{activeOpp.agentCommittee.bull}</p>
                  </div>
                  <div className="hud-card-inner p-2.5 rounded-xl border-l-2 border-l-amber-400 border-cyan-400/25">
                    <span className="font-mono font-black text-amber-300 block mb-0.5">AGENTE BEAR</span>
                    <p className="text-slate-200 leading-snug line-clamp-3">{activeOpp.agentCommittee.bear}</p>
                  </div>
                  <div
                    className={`hud-card-inner p-2.5 rounded-xl border-l-2 ${
                      activeOpp.agentCommittee.riskManager.verdict === 'APROBADO'
                        ? 'border-l-cyan-400 border-cyan-400/35'
                        : activeOpp.agentCommittee.riskManager.verdict === 'PRECAUCIÓN'
                        ? 'border-l-amber-400 border-amber-400/35'
                        : 'border-l-rose-400 border-rose-400/45'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-0.5 font-mono font-black">
                      <span className="text-cyan-300">RISK VETO</span>
                      <span
                        className={
                          activeOpp.agentCommittee.riskManager.verdict === 'APROBADO'
                            ? 'text-emerald-300'
                            : activeOpp.agentCommittee.riskManager.verdict === 'PRECAUCIÓN'
                            ? 'text-amber-300'
                            : 'text-rose-300'
                        }
                      >
                        {activeOpp.agentCommittee.riskManager.verdict}
                      </span>
                    </div>
                    <p className="text-slate-200 leading-snug line-clamp-3">
                      {activeOpp.agentCommittee.riskManager.note}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Educational Note */}
          <div className="mt-4 pt-3 border-t border-cyan-400/30 text-xs text-amber-200 hud-card-inner p-3 rounded-xl border border-amber-500/40">
            <span className="font-bold text-amber-300 block mb-0.5">Lección de Asimetría:</span>
            {activeOpp.pedagogicalLesson}
          </div>
        </div>

        {/* Action Panel */}
        <div className="lg:col-span-4 hud-card-inner border border-cyan-400/40 rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <h4 className="text-sm font-bold uppercase tracking-wider text-cyan-300 mb-1 flex items-center gap-2">
              <Shield className="w-4 h-4 text-cyan-400" /> Matriz de Ejecución
            </h4>
            <p className="text-xs text-slate-300 mb-4">
              Decide si comprometes capital de riesgo o proteges la reserva.
            </p>

            {/* Simulation toggle */}
            {!isPreserveOnly && (
              <div className="hud-card-inner p-3 rounded-xl border border-cyan-400/30 mb-5">
                <span className="text-[11px] text-cyan-300 block mb-2 font-mono font-bold">
                  Simulación de Mercado (Escenario Pedagógico):
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setSimulatedOutcome('WIN')}
                    className={`py-1.5 px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 border transition-all ${
                      simulatedOutcome === 'WIN'
                        ? 'bg-emerald-500/30 text-white border-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.5)]'
                        : 'hud-card-inner text-slate-300 border-cyan-400/30 hover:bg-cyan-500/10'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Éxito (+${activeOpp.expectedGainOnWin.toFixed(2)})
                  </button>
                  <button
                    type="button"
                    onClick={() => setSimulatedOutcome('LOSS')}
                    className={`py-1.5 px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 border transition-all ${
                      simulatedOutcome === 'LOSS'
                        ? 'bg-rose-500/30 text-white border-rose-400 shadow-[0_0_15px_rgba(244,63,94,0.5)]'
                        : 'hud-card-inner text-slate-300 border-cyan-400/30 hover:bg-cyan-500/10'
                    }`}
                  >
                    <XCircle className="w-3.5 h-3.5" /> Stop (-${activeOpp.expectedLossOnLoss.toFixed(2)})
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-2 text-xs text-slate-200 font-mono hud-card-inner p-3 rounded-xl border border-cyan-400/30 mb-5">
              <div className="flex justify-between">
                <span>Saldo disponible:</span>
                <span className="text-white font-bold text-neon-cyan">${currentBalance.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>Rendimiento pasivo al descartar:</span>
                <span className="text-emerald-300 font-bold">+4.5% anual (~$0.02/día)</span>
              </div>
            </div>
          </div>

            {/* Pedagogical Simulation Disclaimer (Problema 5) */}
            <div className="hud-card-inner p-2.5 rounded-xl border border-cyan-400/20 mb-4 text-[10px] text-cyan-200/80 font-mono flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 shrink-0 animate-pulse" />
              <span>
                <strong>SIMULADOR PEDAGÓGICO LOCAL:</strong> Sin conexión a brokers ni ejecución con fondos reales. Diseñado para entrenar el filtrado y dimensionamiento asimétrico.
              </span>
            </div>
          {/* Action buttons */}
          <div className="space-y-3">
            {!isPreserveOnly ? (
              <button
                onClick={() => onExecuteThesis(activeOpp, simulatedOutcome === 'WIN')}
                className="w-full bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-black font-black py-3 px-4 rounded-xl shadow-[0_0_25px_rgba(16,185,129,0.6)] flex items-center justify-center gap-2 transition-all active:scale-[0.98] group"
              >
                <Play className="w-4 h-4 fill-current group-hover:translate-x-0.5 transition-transform" />
                <span>[DISPARAR TESIS DE INVERSIÓN]</span>
              </button>
            ) : null}

            <button
              onClick={() => onDiscardThesis(activeOpp)}
              className="w-full hud-card-inner hover:bg-cyan-500/20 text-cyan-200 hover:text-white border border-cyan-400/50 hover:border-cyan-300 font-bold py-3 px-4 rounded-xl flex items-center justify-center gap-2 transition-all active:scale-[0.98] shadow-[0_0_15px_rgba(6,182,212,0.2)]"
            >
              <Shield className="w-4 h-4 text-cyan-400" />
              <span>[DESCARTAR / PROTEGER PÓLVORA SECA]</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
