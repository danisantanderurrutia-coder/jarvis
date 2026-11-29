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
import { SecurityHubEmbedded } from './components/SecurityHubEmbedded';
import { INITIAL_SEGMENTS } from './data/portfolioData';
import { buildOpportunities } from './data/opportunityBuilder';
import type { PortfolioState, TurnOpportunity, JournalEntry, ShiftType, SentinelLiveFeed } from './types/portfolio';
import {
  Activity,
  RotateCcw,
  TrendingUp,
  ShieldAlert,
  PieChart,
  ShieldCheck,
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
};

const sourceTag = (o: TurnOpportunity) =>
  o.source === 'reference' ? '[REFERENCIA] ' : o.source === 'example' ? '[EJEMPLO] ' : '';

export function FinancePanel() {
  const [financeView, setFinanceView] = useState<'finance' | 'security'>('finance');
  const [activeShift, setActiveShift] = useState<ShiftType>('AM');
  const [sentinelFeed, setSentinelFeed] = useState<SentinelLiveFeed | null>(null);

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
    try {
      const res = await fetch(`/feed/finance?t=${Date.now()}`);
      if (res.ok) {
        const data = await res.json();
        setSentinelFeed(data);
        if (syncShift && data.currentShift) {
          setActiveShift(data.currentShift);
        }
      }
    } catch (e) {
      console.warn('Could not fetch sentinel feed:', e);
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

    setPortfolioState((prev) => ({
      ...prev,
      cashBalance: Number(newBalance.toFixed(2)),
      totalRealizedPnl: Number((prev.totalRealizedPnl + deltaPnl).toFixed(2)),
      activePositionsCount: prev.activePositionsCount + 1,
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
    <div className="finance-scope w-full pb-10 font-sans">
      <div className="relative">
        <div className="flex items-center justify-between gap-4 pb-4 mb-6 border-b border-white/[0.06]">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setFinanceView('finance')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                financeView === 'finance'
                  ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-400/30'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Portafolio & Trading Asimétrico</span>
            </button>
            <button
              onClick={() => setFinanceView('security')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                financeView === 'security'
                  ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-400/30'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>Seguridad & Blindaje Digital</span>
            </button>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-white/[0.08] text-xs">
              <span className="text-slate-400">Retorno</span>
              <span className={portfolioState.cashBalance >= 100 ? 'text-emerald-400' : 'text-rose-400'}>
                {portfolioState.cashBalance >= 100 ? `+${totalReturnPercent}%` : `${totalReturnPercent}%`}
              </span>
            </div>
            <button onClick={() => setIsInfoOpen(true)} className="px-3 py-1.5 rounded-lg text-xs border border-white/[0.08] text-slate-300 hover:bg-white/5">Arquitectura</button>
            <button onClick={() => setIsDogMentorOpen(true)} className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs border border-white/[0.08] text-slate-300 hover:bg-white/5">
              <img src="/dog_quant_jarvis.jpg" alt="" className="w-4 h-4 rounded-full object-cover" />Mentor
            </button>
            <button onClick={handleReset} title="Restablecer saldo" className="p-1.5 rounded-lg border border-white/[0.08] text-slate-400 hover:bg-white/5"><RotateCcw className="w-3.5 h-3.5" /></button>
          </div>
        </div>
        {financeView === 'security' ? (
          <main className="w-full px-4 sm:px-8 pt-4">
            <SecurityHubEmbedded />
          </main>
        ) : (
          /* Main Full-Width HUD Grid */
          <main className="w-full px-4 sm:px-8 pt-6 space-y-6">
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
              <AsymmetricWallet segments={dynamicSegments} currentBalance={portfolioState.cashBalance} />
            </section>

            {/* Module 3: Decision Console (AM/PM) */}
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
            <div className="grid grid-cols-1 2xl:grid-cols-2 gap-6 items-start">
              <KellyCalculator currentBalance={portfolioState.cashBalance} />
              <MonteCarloSimulator currentBalance={portfolioState.cashBalance} />
            </div>

            {/* Module 6: Historical Learning Journal */}
            <section>
              <LearningJournal entries={portfolioState.history} onClearHistory={handleClearHistory} />
            </section>
          </main>
        )}


        {/* Modals */}
        <DogMentorModal isOpen={isDogMentorOpen} onClose={() => setIsDogMentorOpen(false)} />
        <InfoModal isOpen={isInfoOpen} onClose={() => setIsInfoOpen(false)} />
      </div>
    </div>
  );
}
