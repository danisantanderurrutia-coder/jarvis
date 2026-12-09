import { useState, useEffect, useMemo } from 'react';
import { AsymmetricWallet } from './components/AsymmetricWallet';
import { TurnConsole } from './components/TurnConsole';
import { LearningJournal } from './components/LearningJournal';
import { ShiftCountdownHeader } from './components/ShiftCountdownHeader';
import { EquityCurve } from './components/EquityCurve';
import { KellyCalculator } from './components/KellyCalculator';
import { MonteCarloSimulator } from './components/MonteCarloSimulator';
import { DogMentorModal } from './components/DogMentorModal';
import { InfoModal } from './components/InfoModal';
import { WeeklyForwardTracker } from './components/WeeklyForwardTracker';
import { FinanceTelemetryBadge } from './components/FinanceTelemetryBadge';
import { INITIAL_SEGMENTS } from './data/portfolioData';
import { buildOpportunities } from './data/opportunityBuilder';
import type {
  PortfolioState,
  TurnOpportunity,
  JournalEntry,
  ShiftType,
  SentinelLiveFeed,
  ForwardPosition,
} from './types/portfolio';
import {
  Activity,
  RotateCcw,
  TrendingUp,
  ShieldAlert,
  Sparkles,
  PieChart,
  Info,
  Cpu,
} from 'lucide-react';

const STORAGE_KEY = 'ASYMMETRIC_PORTFOLIO_STATE_V1';

const DEFAULT_STATE: PortfolioState = {
  cashBalance: 100.0,
  dryPowderReserve: 60.0,
  smallCapsAllocation: 20.0,
  deltaNeutralAllocation: 15.0,
  predictionAllocation: 5.0,
  activePositionsCount: 0,
  totalRealizedPnl: 0.0,
  passiveYieldAccrued: 0.0,
  history: [],
  openPositions: [],
};

const sourceTag = (o: TurnOpportunity) =>
  o.source === 'reference' ? '[REFERENCIA] ' : o.source === 'example' ? '[EJEMPLO] ' : '';

export function FinancePanel() {
  const [activeShift, setActiveShift] = useState<ShiftType>('AM');
  const [sentinelFeed, setSentinelFeed] = useState<SentinelLiveFeed | null>(null);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  // Modals state
  const [isDogMentorOpen, setIsDogMentorOpen] = useState<boolean>(false);
  const [isInfoOpen, setIsInfoOpen] = useState<boolean>(false);

  const [portfolioState, setPortfolioState] = useState<PortfolioState>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.error('Error loading state from localStorage:', e);
    }
    return DEFAULT_STATE;
  });

  const fetchSentinelFeed = async (syncShift = false) => {
    setIsRefreshing(true);
    try {
      // 1. Probar ruta de API /feed/finance del gateway
      let res = await fetch(`/feed/finance?t=${Date.now()}`);
      if (!res.ok) {
        // Fallback a archivo estático en public (para GitHub Pages y preview local)
        const base = import.meta.env.BASE_URL || '/';
        const staticUrl = `${base.endsWith('/') ? base : base + '/'}data/sentinel_feed.json?t=${Date.now()}`;
        res = await fetch(staticUrl);
      }

      if (res.ok) {
        const data = await res.json();
        setSentinelFeed(data);
        if (syncShift && data.currentShift) {
          setActiveShift(data.currentShift);
        }
      }
    } catch (e) {
      console.warn('Could not fetch sentinel feed:', e);
    } finally {
      setIsRefreshing(false);
    }
  };

  const opportunities = useMemo(() => buildOpportunities(sentinelFeed), [sentinelFeed]);

  useEffect(() => {
    fetchSentinelFeed(true);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(portfolioState));
    } catch (e) {
      console.error('Error saving state to localStorage:', e);
    }
  }, [portfolioState]);

  const handleExecuteThesis = (opportunity: TurnOpportunity, outcomeSuccess: boolean) => {
    const deltaPnl = outcomeSuccess ? opportunity.expectedGainOnWin : -opportunity.expectedLossOnLoss;
    const newBalance = Math.max(0, portfolioState.cashBalance + deltaPnl);

    const now = new Date();
    const formattedDate = `${now.toLocaleDateString('es-ES', {
      day: '2-digit',
      month: '2-digit',
    })} ${now.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}`;

    const newEntry: JournalEntry = {
      id: `entry-${Date.now()}`,
      timestamp: formattedDate,
      shift: activeShift,
      ticker: opportunity.ticker,
      opportunityTitle: sourceTag(opportunity) + opportunity.title,
      action: 'EJECUTADA',
      deltaPnl: Number(deltaPnl.toFixed(2)),
      resultingBalance: Number(newBalance.toFixed(2)),
      lesson: outcomeSuccess
        ? `Éxito con R:R ${opportunity.riskRewardRatio}: La asimetría matemática convexal premió el riesgo acotado. Lección: "${opportunity.pedagogicalLesson}"`
        : `Stop-Loss respetado: Pérdida acotada a $${opportunity.expectedLossOnLoss.toFixed(
            2
          )}. Lección: La preservación del capital es lo que te mantiene en el juego para el siguiente trade asimétrico.`,
    };

    const newForwardPos: ForwardPosition = {
      id: `pos-${Date.now()}`,
      openedAt: formattedDate,
      shift: activeShift,
      ticker: opportunity.ticker,
      title: opportunity.title,
      category: opportunity.category,
      ticketAmount: opportunity.capitalRequired,
      initialPriceOrRate: opportunity.entryPrice,
      currentPriceOrRate: opportunity.entryPrice,
      targetPriceOrRate: opportunity.targetPrice,
      stopPriceOrRate: opportunity.stopLoss,
      unrealizedPnl: deltaPnl,
      status: outcomeSuccess ? 'RESOLVED_WIN' : 'RESOLVED_LOSS',
      notes: outcomeSuccess
        ? `Resolución simulada positiva: +$${deltaPnl.toFixed(2)}`
        : `Stop respetado: -$${Math.abs(deltaPnl).toFixed(2)}`,
    };

    setPortfolioState((prev) => ({
      ...prev,
      cashBalance: Number(newBalance.toFixed(2)),
      totalRealizedPnl: Number((prev.totalRealizedPnl + deltaPnl).toFixed(2)),
      activePositionsCount: prev.activePositionsCount + 1,
      openPositions: [newForwardPos, ...(prev.openPositions || [])],
      history: [newEntry, ...prev.history],
    }));
  };

  const handleDiscardThesis = (opportunity: TurnOpportunity) => {
    const passiveDelta = 0.02;
    const newBalance = Number((portfolioState.cashBalance + passiveDelta).toFixed(2));

    const now = new Date();
    const formattedDate = `${now.toLocaleDateString('es-ES', {
      day: '2-digit',
      month: '2-digit',
    })} ${now.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}`;

    const newEntry: JournalEntry = {
      id: `entry-${Date.now()}`,
      timestamp: formattedDate,
      shift: activeShift,
      ticker: opportunity.ticker,
      opportunityTitle: sourceTag(opportunity) + opportunity.title,
      action: 'DESCARTADA',
      deltaPnl: passiveDelta,
      resultingBalance: newBalance,
      lesson: `Decisión de disciplina: No forzar el mercado. La pólvora seca sumó +$0.02 de rendimiento libre de riesgo (T-Bills ~4.5% APY). Lección: "Estar en liquidez esperando una asimetría verdadera ya es una posición activa ganadora."`,
    };

    setPortfolioState((prev) => ({
      ...prev,
      cashBalance: newBalance,
      passiveYieldAccrued: Number((prev.passiveYieldAccrued + passiveDelta).toFixed(2)),
      history: [newEntry, ...prev.history],
    }));
  };

  const handleResolvePosition = (positionId: string, outcome: 'WIN' | 'LOSS', finalDeltaPnl: number) => {
    setPortfolioState((prev) => {
      const pos = (prev.openPositions || []).find((p) => p.id === positionId);
      if (!pos) return prev;

      const remainingPositions = (prev.openPositions || []).filter((p) => p.id !== positionId);
      const newBalance = Math.max(0, prev.cashBalance + finalDeltaPnl);

      const now = new Date();
      const formattedDate = `${now.toLocaleDateString('es-ES', {
        day: '2-digit',
        month: '2-digit',
      })} ${now.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}`;

      const newEntry: JournalEntry = {
        id: `audit-${Date.now()}`,
        timestamp: formattedDate,
        shift: activeShift,
        ticker: pos.ticker,
        opportunityTitle: `[AUDITORÍA SEMANAL] ${pos.title}`,
        action: 'EJECUTADA',
        deltaPnl: Number(finalDeltaPnl.toFixed(2)),
        resultingBalance: Number(newBalance.toFixed(2)),
        lesson:
          outcome === 'WIN'
            ? `Auditoría semanal con éxito real: +$${finalDeltaPnl.toFixed(2)}. La asimetría validó la tesis tras el seguimiento de mercado.`
            : `Auditoría semanal con stop: -$${Math.abs(finalDeltaPnl).toFixed(2)}. Pérdida acotada y contabilizada en el forward test de 100 unidades.`,
      };

      return {
        ...prev,
        cashBalance: Number(newBalance.toFixed(2)),
        totalRealizedPnl: Number((prev.totalRealizedPnl + finalDeltaPnl).toFixed(2)),
        openPositions: remainingPositions,
        history: [newEntry, ...prev.history],
      };
    });
  };

  const handleResetWeeklySprint = () => {
    if (window.confirm('¿Reiniciar sprint semanal con saldo base de $100.00 y vaciar posiciones en vuelo?')) {
      setPortfolioState((prev) => ({
        ...prev,
        cashBalance: 100.0,
        openPositions: [],
      }));
    }
  };

  const handleReset = () => {
    if (window.confirm('¿Seguro que deseas reiniciar el portafolio a los $100.00 iniciales y vaciar la bitácora?')) {
      setPortfolioState(DEFAULT_STATE);
      localStorage.removeItem(STORAGE_KEY);
    }
  };

  const handleClearHistory = () => {
    if (window.confirm('¿Deseas vaciar las entradas históricas de la bitácora conservando el saldo actual?')) {
      setPortfolioState((prev) => ({ ...prev, history: [] }));
    }
  };

  const dynamicSegments = INITIAL_SEGMENTS.map((s) => ({
    ...s,
    allocatedAmount: Number(((portfolioState.cashBalance * s.percentage) / 100).toFixed(2)),
  }));

  const totalReturnPercent = (((portfolioState.cashBalance - 100) / 100) * 100).toFixed(2);

  return (
    <div className="text-slate-100 pb-20 relative selection:bg-cyan-400 selection:text-black w-full overflow-x-hidden font-sans">
      {/* HUD Scanline Beam */}
      <div className="hud-scanline" />

      {/* Content wrapper */}
      <div className="relative z-10 space-y-6">
        {/* Module 0: Jaguar Quant Telemetry & Repository Source Badge */}
        <FinanceTelemetryBadge
          feed={sentinelFeed}
          onRefresh={() => fetchSentinelFeed(false)}
          isRefreshing={isRefreshing}
        />

        {/* Compact Cockpit Top Bar: Terminal Title + Actions (Transparent HUD Glass) */}
        <div className="hud-panel rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-cyan-400 via-sky-500 to-indigo-600 flex items-center justify-center shadow-[0_0_30px_rgba(34,211,238,0.7)] border border-cyan-300">
              <Sparkles className="w-5 h-5 text-black animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="font-black text-base sm:text-lg tracking-tight text-white flex items-center gap-2 text-neon-cyan">
                  HOLOGRAPHIC QUANT TERMINAL
                </h1>
                <span className="text-[10px] font-mono uppercase hud-card-inner text-cyan-300 border border-cyan-400/60 px-2 py-0.5 rounded-full font-bold">
                  HUD v5.5
                </span>
              </div>
              <p className="text-[11px] text-slate-200 hidden md:flex items-center gap-1.5 font-mono">
                <Cpu className="w-3.5 h-3.5 text-cyan-400 inline" /> 60% PÓLVORA SECA ($60 T-BILLS) + 40% SATÉLITES CONVEXOS
              </p>
            </div>
          </div>

          {/* Header Right Actions */}
          <div className="flex items-center gap-2.5">
            <div className="hidden lg:flex items-center gap-2 hud-card-inner border border-cyan-400/50 px-3 py-1.5 rounded-xl font-mono text-xs">
              <span className="text-cyan-200 uppercase font-bold text-[11px]">Retorno:</span>
              <span
                className={`font-black ${
                  portfolioState.cashBalance >= 100 ? 'text-neon-emerald' : 'text-neon-rose'
                }`}
              >
                {portfolioState.cashBalance >= 100 ? `+${totalReturnPercent}%` : `${totalReturnPercent}%`}
              </span>
            </div>

            {/* "(i)" Button */}
            <button
              onClick={() => setIsInfoOpen(true)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold hud-card-inner hover:bg-cyan-500/20 text-cyan-300 border border-cyan-400/50 hover:border-cyan-300 transition-all active:scale-95"
              title="Información y guía de arquitectura"
            >
              <Info className="w-4 h-4 text-cyan-400" />
              <span className="hidden sm:inline">Arquitectura (i)</span>
            </button>

            {/* "(?)" Cyber-Jarvis Dog Mentor Button */}
            <button
              onClick={() => setIsDogMentorOpen(true)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-black bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white border border-cyan-300 shadow-[0_0_24px_rgba(34,211,238,0.5)] transition-all active:scale-95"
              title="Abrir Mentor Cyber-Jarvis Dog"
            >
              <div className="w-5 h-5 rounded-full overflow-hidden border border-cyan-200 shadow-sm">
                <img src="./dog_quant_jarvis.jpg" alt="Dog" className="w-full h-full object-cover" />
              </div>
              <span>Mentor (?)</span>
            </button>

            <button
              onClick={handleReset}
              className="p-2 rounded-xl text-xs font-semibold hud-card-inner hover:bg-cyan-500/20 text-slate-300 hover:text-white border border-cyan-400/40 transition-all"
              title="Restablecer saldo a $100 iniciales"
            >
              <RotateCcw className="w-3.5 h-3.5 text-cyan-300" />
            </button>
          </div>
        </div>

        {/* Module 1: Shift Countdown and Traffic Light Header */}
        <ShiftCountdownHeader
          activeShift={activeShift}
          onSelectShift={setActiveShift}
          sentinelFeed={sentinelFeed}
          onRefreshFeed={() => fetchSentinelFeed(false)}
        />

        {/* Metric Cards Row in Transparent Luminous HUD Glass */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="hud-panel p-4 rounded-2xl relative">
            <div className="hud-corner-tl" />
            <div className="hud-corner-br" />
            <div className="flex items-center justify-between text-cyan-300 text-xs mb-1 font-mono font-bold">
              <span>CAPITAL TOTAL</span>
              <PieChart className="w-4 h-4 text-cyan-300" />
            </div>
            <div className="text-2xl font-black font-mono text-white text-neon-cyan">
              ${portfolioState.cashBalance.toFixed(2)}
            </div>
            <div className="text-[11px] text-cyan-200/80 mt-1 font-mono">Base inicial: $100.00</div>
          </div>

          <div className="hud-panel p-4 rounded-2xl relative">
            <div className="hud-corner-tl" />
            <div className="hud-corner-br" />
            <div className="flex items-center justify-between text-cyan-300 text-xs mb-1 font-mono font-bold">
              <span>PÓLVORA SECA (60%)</span>
              <ShieldAlert className="w-4 h-4 text-blue-400" />
            </div>
            <div className="text-2xl font-black font-mono text-blue-300 drop-shadow-[0_0_15px_rgba(96,165,250,0.8)]">
              ${(portfolioState.cashBalance * 0.6).toFixed(2)}
            </div>
            <div className="text-[11px] text-cyan-200/80 mt-1 font-mono">Renta fija ultracorta</div>
          </div>

          <div className="hud-panel p-4 rounded-2xl relative">
            <div className="hud-corner-tl" />
            <div className="hud-corner-br" />
            <div className="flex items-center justify-between text-cyan-300 text-xs mb-1 font-mono font-bold">
              <span>PNL REALIZADO</span>
              <TrendingUp className="w-4 h-4 text-emerald-400" />
            </div>
            <div
              className={`text-2xl font-black font-mono ${
                portfolioState.totalRealizedPnl >= 0 ? 'text-neon-emerald' : 'text-neon-rose'
              }`}
            >
              {portfolioState.totalRealizedPnl >= 0
                ? `+$${portfolioState.totalRealizedPnl.toFixed(2)}`
                : `-$${Math.abs(portfolioState.totalRealizedPnl).toFixed(2)}`}
            </div>
            <div className="text-[11px] text-cyan-200/80 mt-1 font-mono">Operaciones de riesgo</div>
          </div>

          <div className="hud-panel p-4 rounded-2xl relative">
            <div className="hud-corner-tl" />
            <div className="hud-corner-br" />
            <div className="flex items-center justify-between text-cyan-300 text-xs mb-1 font-mono font-bold">
              <span>RENDIMIENTO PASIVO</span>
              <Activity className="w-4 h-4 text-teal-300" />
            </div>
            <div className="text-2xl font-black font-mono text-teal-300 drop-shadow-[0_0_15px_rgba(45,212,191,0.8)]">
              +${portfolioState.passiveYieldAccrued.toFixed(2)}
            </div>
            <div className="text-[11px] text-cyan-200/80 mt-1 font-mono">T-Bills +4.5% al descartar</div>
          </div>
        </div>

        {/* Module 2: Asymmetric Wallet */}
        <section>
          <AsymmetricWallet
            segments={dynamicSegments}
            currentBalance={portfolioState.cashBalance}
            favoredSegment={sentinelFeed?.marketRegime?.favoredSegment}
            regimeLabel={sentinelFeed?.marketRegime?.label}
          />
        </section>

        {/* Module 3: Weekly Blind Forward Testing ($100 Domingo -> Domingo) */}
        <section>
          <WeeklyForwardTracker
            currentBalance={portfolioState.cashBalance}
            openPositions={portfolioState.openPositions || []}
            currentWeek={portfolioState.currentWeek}
            weeklyLab={sentinelFeed?.weeklyLab}
            history={portfolioState.history}
            onRefreshFeed={() => fetchSentinelFeed(false)}
            onResolvePosition={handleResolvePosition}
            onResetWeeklySprint={handleResetWeeklySprint}
          />
        </section>

        {/* Module 4: Decision Console (AM/PM) */}
        <section>
          <TurnConsole
            opportunities={opportunities}
            currentBalance={portfolioState.cashBalance}
            activeShift={activeShift}
            onShiftChange={setActiveShift}
            onExecuteThesis={handleExecuteThesis}
            onDiscardThesis={handleDiscardThesis}
          />
        </section>

        {/* Module 4: Equity Curve Chart */}
        <section>
          <EquityCurve history={portfolioState.history} currentBalance={portfolioState.cashBalance} />
        </section>

        {/* Module 5: Bento Grid for Kelly Calculator & Monte Carlo */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <KellyCalculator currentBalance={portfolioState.cashBalance} />
          <MonteCarloSimulator currentBalance={portfolioState.cashBalance} />
        </div>

        {/* Module 6: Historical Learning Journal */}
        <section>
          <LearningJournal entries={portfolioState.history} onClearHistory={handleClearHistory} />
        </section>

        {/* Modals */}
        <DogMentorModal isOpen={isDogMentorOpen} onClose={() => setIsDogMentorOpen(false)} />
        <InfoModal isOpen={isInfoOpen} onClose={() => setIsInfoOpen(false)} />
      </div>
    </div>
  );
}

export default FinancePanel;
