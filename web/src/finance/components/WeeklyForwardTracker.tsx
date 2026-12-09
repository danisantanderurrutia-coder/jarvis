import { useState, useMemo } from 'react';
import type {
  ForwardPosition,
  ForwardWeekSummary,
  JournalEntry,
  SegmentId,
  WeeklyLabState,
} from '../types/portfolio';
import {
  Layers,
  Calendar,
  CheckSquare,
  XCircle,
  AlertCircle,
  RefreshCw,
  Scale,
  History,
} from 'lucide-react';

interface WeeklyForwardTrackerProps {
  currentBalance: number;
  openPositions: ForwardPosition[];
  currentWeek?: ForwardWeekSummary;
  weeklyLab?: WeeklyLabState;
  history: JournalEntry[];
  onRefreshFeed: () => void;
  onResolvePosition: (positionId: string, outcome: 'WIN' | 'LOSS', finalDeltaPnl: number) => void;
  onResetWeeklySprint: () => void;
}

const CATEGORY_PILL: Record<SegmentId, { label: string; cls: string }> = {
  dry_powder: { label: 'AZUL · RESERVA', cls: 'bg-blue-500/20 text-blue-300 border-blue-400/50' },
  small_caps: { label: 'VERDE · SMALL CAP', cls: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50' },
  delta_neutral: { label: 'AMARILLO · CARRY', cls: 'bg-yellow-500/20 text-yellow-300 border-yellow-400/50' },
  prediction_markets: { label: 'ROJO · POLYMARKET', cls: 'bg-rose-500/20 text-rose-300 border-rose-400/50' },
};

export const WeeklyForwardTracker = ({
  currentBalance,
  openPositions = [],
  currentWeek,
  weeklyLab,
  history,
  onRefreshFeed,
  onResolvePosition,
  onResetWeeklySprint,
}: WeeklyForwardTrackerProps) => {
  const [selectedResolvingId, setSelectedResolvingId] = useState<string | null>(null);
  const [customPnl, setCustomPnl] = useState<number>(0);
  const [showArchivedWeeks, setShowArchivedWeeks] = useState<boolean>(false);

  const basket = weeklyLab?.activeBasket || null;
  const completedWeeks = weeklyLab?.completedWeeks || [];

  // Métricas consolidadas: prioridad al motor semanal a ciegas si existe en el feed
  const initialBase = basket ? basket.initialCapital : currentWeek?.initialBalance || 100.0;
  const totalValue = basket ? basket.summary.currentTotalValue : currentBalance;
  const netReturnPct = basket
    ? basket.summary.totalReturnPct.toFixed(2)
    : (((currentBalance - initialBase) / initialBase) * 100).toFixed(2);
  const passiveBenchmark = basket ? basket.summary.passiveBenchmarkValue : 100.14;
  const alphaUsd = basket
    ? basket.summary.alphaVsBenchmarkUsd.toFixed(2)
    : (currentBalance - passiveBenchmark).toFixed(2);

  // Juez Estadístico Anti-Overfitting (inspirado en alpha-graveyard / QuantDinger)
  const statsJudge = useMemo(() => {
    const executed = history.filter((h) => h.action === 'EJECUTADA');
    const discarded = history.filter((h) => h.action === 'DESCARTADA');
    const totalDecisions = executed.length + discarded.length;
    const riskTradesCount = executed.length + (basket?.summary.activeRiskPositions || 0);

    const avgEvPerTrade =
      executed.length > 0
        ? executed.reduce((acc, item) => acc + item.deltaPnl, 0) / executed.length
        : basket
        ? basket.summary.totalPnlUsd / Math.max(1, basket.summary.activeRiskPositions)
        : 0;

    const selectivityPct = totalDecisions > 0 ? Math.round((discarded.length / totalDecisions) * 100) : 100;

    let sampleStatus = 'MUESTRA INSUFICIENTE';
    let sampleCls = 'text-amber-300 border-amber-400/50 bg-amber-500/15';
    if (riskTradesCount >= 15 && completedWeeks.length >= 2) {
      sampleStatus = avgEvPerTrade > 0 ? 'ALFA ESTADÍSTICO VALIDADO' : 'REVISAR TESIS (-EV)';
      sampleCls =
        avgEvPerTrade > 0
          ? 'text-emerald-300 border-emerald-400/50 bg-emerald-500/15'
          : 'text-rose-300 border-rose-400/50 bg-rose-500/15';
    }

    return {
      avgEvPerTrade,
      selectivityPct,
      riskTradesCount,
      sampleStatus,
      sampleCls,
    };
  }, [history, basket, completedWeeks.length]);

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
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-black text-white flex items-center gap-2 text-neon-cyan">
                CESTA SEMANAL A CIEGAS ({basket ? basket.weekId : '100 UNIDADES'})
              </h3>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full hud-card-inner text-cyan-300 border border-cyan-400/50">
                DOMINGO → DOMINGO · {basket ? `${basket.daysElapsed.toFixed(1)}d / 7d` : 'AUDITORÍA REAL'}
              </span>
            </div>
            <p className="text-xs text-slate-200">
              Modelado automático sobre $100 al abrir la semana; cada movimiento se liquida contra el mercado real al cierre.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={onRefreshFeed}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold hud-card-inner text-cyan-300 hover:text-white border border-cyan-400/40 hover:border-cyan-300 transition-all"
            title="Recargar auditoría real del feed"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Actualizar Auditoría</span>
          </button>
          {completedWeeks.length > 0 && (
            <button
              onClick={() => setShowArchivedWeeks(!showArchivedWeeks)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold hud-card-inner text-slate-200 hover:text-white border border-cyan-400/30 transition-all"
            >
              <History className="w-3.5 h-3.5 text-cyan-300" />
              <span>Historial ({completedWeeks.length})</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI Comparison Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4 text-xs font-mono">
        <div className="hud-card-inner p-3 rounded-2xl border border-cyan-400/30">
          <span className="text-[10px] uppercase text-cyan-300 block font-bold">Total Cesta ($100 Base)</span>
          <span
            className={`text-base font-black ${
              Number(netReturnPct) >= 0 ? 'text-neon-emerald' : 'text-neon-rose'
            }`}
          >
            ${totalValue.toFixed(2)}{' '}
            <span className="text-xs">
              ({Number(netReturnPct) >= 0 ? `+${netReturnPct}%` : `${netReturnPct}%`})
            </span>
          </span>
          <span className="text-[10px] text-cyan-200/70 block mt-0.5">
            Régimen apertura: {basket?.regimeAtOpen || 'LOCAL'}
          </span>
        </div>

        <div className="hud-card-inner p-3 rounded-2xl border border-cyan-400/30">
          <span className="text-[10px] uppercase text-blue-300 block font-bold">Benchmark T-Bills</span>
          <span className="text-base font-black text-blue-300 drop-shadow-[0_0_10px_rgba(96,165,250,0.8)]">
            ${passiveBenchmark.toFixed(2)}
          </span>
          <span className="text-[10px] text-cyan-200/70 block mt-0.5">+4.5% anual sin operar</span>
        </div>

        <div className="hud-card-inner p-3 rounded-2xl border border-cyan-400/30">
          <span className="text-[10px] uppercase text-cyan-300 block font-bold">Alfa Neto Semanal</span>
          <span
            className={`text-base font-black ${
              Number(alphaUsd) >= 0 ? 'text-neon-emerald' : 'text-neon-rose'
            }`}
          >
            {Number(alphaUsd) >= 0 ? `+$${alphaUsd}` : `-$${Math.abs(Number(alphaUsd)).toFixed(2)}`}
          </span>
          <span className="text-[10px] text-cyan-200/70 block mt-0.5">Vs 100% en liquidez T-Bills</span>
        </div>

        <div className="hud-card-inner p-3 rounded-2xl border border-cyan-400/30">
          <span className="text-[10px] uppercase text-amber-300 block font-bold">Desglose de Movimientos</span>
          <span className="text-base font-black text-white text-neon-cyan">
            {basket ? `${basket.positions.length} activos` : `${openPositions.length} manuales`}
          </span>
          <span className="text-[10px] text-cyan-200/70 block mt-0.5">
            {basket
              ? `${basket.summary.winnersCount} ganan · ${basket.summary.losersCount} pierden`
              : 'Evaluación individual'}
          </span>
        </div>
      </div>

      {/* Blind Weekly Basket Positions (Evaluated individually) */}
      {basket && (
        <div className="mt-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
            <h4 className="text-xs font-mono font-bold text-cyan-300 uppercase tracking-wider flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-cyan-400" />
              <span>Movimientos Modelados a Ciegas (Evaluación Individual + Total):</span>
            </h4>
            <span className="text-[10px] font-mono text-cyan-200/80">
              Cierre semanal: <code className="text-cyan-300">python3 modules/finance/feed_sentinel.py --rollover</code>
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {basket.positions.map((pos) => {
              const cat = CATEGORY_PILL[pos.category] || CATEGORY_PILL.dry_powder;
              const isPos = pos.pnlUsd >= 0;
              return (
                <div
                  key={pos.id}
                  className="hud-card-inner p-3.5 rounded-2xl border border-cyan-400/30 flex flex-col justify-between gap-2 text-xs font-mono"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 mb-1">
                        <span className={`px-2 py-0.5 rounded-md text-[9px] font-black border ${cat.cls}`}>
                          {cat.label}
                        </span>
                        <span className="text-white font-black">{pos.ticker}</span>
                        <span className="text-cyan-300 font-bold">${pos.allocatedUsd.toFixed(2)}</span>
                      </div>
                      <p className="text-slate-200 font-sans text-xs font-semibold line-clamp-1" title={pos.title}>
                        {pos.title}
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      <span
                        className={`text-sm font-black block ${
                          isPos ? 'text-neon-emerald' : 'text-neon-rose'
                        }`}
                      >
                        {isPos ? `+$${pos.pnlUsd.toFixed(2)}` : `-$${Math.abs(pos.pnlUsd).toFixed(2)}`}
                      </span>
                      <span className={`text-[10px] ${isPos ? 'text-emerald-300' : 'text-rose-300'}`}>
                        ({pos.pnlPct >= 0 ? `+${pos.pnlPct.toFixed(2)}%` : `${pos.pnlPct.toFixed(2)}%`})
                      </span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-cyan-400/15 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-300">
                    <span>
                      Entrada: <strong className="text-white">{pos.entryMetricLabel}</strong> → Actual:{' '}
                      <strong className="text-cyan-200">{pos.currentMetricLabel}</strong>
                    </span>
                    <span className="text-cyan-200/75 font-sans">{pos.auditNote}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Archived Closed Weeks */}
      {showArchivedWeeks && completedWeeks.length > 0 && (
        <div className="mt-5 pt-4 border-t border-cyan-400/25">
          <h4 className="text-xs font-mono font-bold text-cyan-300 uppercase mb-2">
            Semanas Liquidadas (Domingo → Domingo):
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs font-mono">
            {completedWeeks.map((wk) => (
              <div key={wk.weekId} className="hud-card-inner p-3 rounded-xl border border-cyan-400/25">
                <div className="flex justify-between font-bold text-white mb-1">
                  <span>{wk.weekId}</span>
                  <span className={wk.summary.totalPnlUsd >= 0 ? 'text-neon-emerald' : 'text-neon-rose'}>
                    ${wk.summary.currentTotalValue.toFixed(2)} ({wk.summary.totalPnlUsd >= 0 ? '+' : ''}
                    {wk.summary.totalReturnPct.toFixed(2)}%)
                  </span>
                </div>
                <div className="text-[10px] text-slate-300">
                  Régimen: {wk.regimeAtOpen} · Alfa vs T-Bills:{' '}
                  <strong className="text-cyan-200">{wk.summary.alphaVsBenchmarkUsd >= 0 ? '+' : ''}${wk.summary.alphaVsBenchmarkUsd.toFixed(2)}</strong>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Manual Console Positions (si el usuario abrió alguna desde TurnConsole) */}
      {openPositions.length > 0 && (
        <div className="mt-5 pt-4 border-t border-cyan-400/20">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-xs font-mono font-bold text-cyan-300 uppercase tracking-wider">
              Simulaciones Manuales de Consola ({openPositions.length}):
            </h4>
            <button
              onClick={onResetWeeklySprint}
              className="text-[10px] font-mono text-cyan-300 hover:text-white underline"
            >
              Limpiar simulaciones manuales
            </button>
          </div>
          <div className="space-y-2">
            {openPositions.map((pos) => {
              const isResolving = selectedResolvingId === pos.id;
              return (
                <div
                  key={pos.id}
                  className="hud-card-inner p-3 rounded-2xl border border-cyan-400/30 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 text-xs font-mono"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="px-2 py-0.5 rounded font-black bg-cyan-500/20 text-cyan-300 border border-cyan-400/40">
                        {pos.ticker}
                      </span>
                      <span className="text-white font-bold">{pos.title}</span>
                      <span className="text-[10px] text-cyan-200/70">({pos.openedAt})</span>
                    </div>
                    <div className="text-[11px] text-slate-300">
                      Ticket: <strong className="text-neon-cyan">${pos.ticketAmount.toFixed(2)}</strong> · {pos.notes}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end md:self-auto">
                    {!isResolving ? (
                      <button
                        onClick={() => {
                          setSelectedResolvingId(pos.id);
                          setCustomPnl(0);
                        }}
                        className="px-3 py-1.5 rounded-xl font-bold hud-card-inner hover:bg-cyan-500/20 text-cyan-300 border border-cyan-400/50 transition-all text-xs flex items-center gap-1"
                      >
                        <CheckSquare className="w-3.5 h-3.5 text-cyan-400" />
                        <span>Auditar</span>
                      </button>
                    ) : (
                      <div className="flex items-center gap-2 p-1.5 rounded-xl hud-card-inner border border-cyan-400/50">
                        <span className="text-[10px] text-slate-200">PnL ($):</span>
                        <input
                          type="number"
                          step="0.05"
                          value={customPnl}
                          onChange={(e) => setCustomPnl(Number(e.target.value))}
                          className="w-16 px-1.5 py-0.5 rounded hud-card-inner border border-cyan-400 text-white font-mono text-xs text-center"
                        />
                        <button
                          onClick={() => {
                            onResolvePosition(pos.id, customPnl >= 0 ? 'WIN' : 'LOSS', customPnl);
                            setSelectedResolvingId(null);
                          }}
                          className="px-2 py-1 rounded bg-emerald-500/30 hover:bg-emerald-500/50 text-emerald-300 border border-emerald-400 text-xs font-bold"
                        >
                          Guardar
                        </button>
                        <button
                          onClick={() => setSelectedResolvingId(null)}
                          className="p-1 rounded text-slate-400 hover:text-white"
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
        </div>
      )}

      {/* Juez Estadístico Anti-Overfitting (Pieza 3: QuantDinger / alpha-graveyard) */}
      <div className="mt-5 pt-3 border-t border-cyan-400/25 grid grid-cols-1 md:grid-cols-3 gap-2.5 text-[11px] font-mono">
        <div className="hud-card-inner px-3 py-2 rounded-xl border border-cyan-400/25 flex items-center justify-between">
          <span className="text-cyan-300 flex items-center gap-1.5 font-bold">
            <Scale className="w-3.5 h-3.5" /> Expectativa (+EV/trade):
          </span>
          <strong className={statsJudge.avgEvPerTrade >= 0 ? 'text-neon-emerald' : 'text-neon-rose'}>
            {statsJudge.avgEvPerTrade >= 0 ? `+$${statsJudge.avgEvPerTrade.toFixed(2)}` : `-$${Math.abs(statsJudge.avgEvPerTrade).toFixed(2)}`}
          </strong>
        </div>

        <div className="hud-card-inner px-3 py-2 rounded-xl border border-cyan-400/25 flex items-center justify-between">
          <span className="text-cyan-300 font-bold">Disciplina (% Descarte):</span>
          <strong className="text-white">{statsJudge.selectivityPct}% sin forzar</strong>
        </div>

        <div className={`px-3 py-2 rounded-xl border flex items-center justify-between ${statsJudge.sampleCls}`}>
          <span className="font-bold">Juez Anti-Overfitting:</span>
          <strong className="text-[10px]">
            {statsJudge.sampleStatus} ({statsJudge.riskTradesCount} ops)
          </strong>
        </div>
      </div>

      {/* Didactic disclaimer footer */}
      <div className="mt-3 text-[11px] font-mono text-cyan-200/70 flex items-center gap-1.5">
        <AlertCircle className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
        <span>
          Entorno pedagógico local: las cestas semanales modelan $100 sin capital real en juego y se liquidan contra datos de Binance y Polymarket.
        </span>
      </div>
    </div>
  );
};