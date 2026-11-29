import { useState, useMemo } from 'react';
import { Calculator, Sparkles } from 'lucide-react';

interface KellyCalculatorProps {
  currentBalance: number;
}

export const KellyCalculator = ({ currentBalance }: KellyCalculatorProps) => {
  const [winRate, setWinRate] = useState<number>(45);
  const [riskReward, setRiskReward] = useState<number>(3.0);
  const [fractionMode, setFractionMode] = useState<'quarter' | 'half' | 'full'>('quarter');

  const kellyCalculations = useMemo(() => {
    const p = winRate / 100;
    const q = 1 - p;
    const b = riskReward;

    const fullKelly = Math.max(0, (b * p - q) / b);
    const fractionMultiplier = fractionMode === 'quarter' ? 0.25 : fractionMode === 'half' ? 0.5 : 1.0;
    const safeKellyPct = fullKelly * fractionMultiplier * 100;

    const expectedValue = p * b - q;
    const recommendedDollar = (currentBalance * (safeKellyPct / 100));

    return {
      fullKellyPct: (fullKelly * 100).toFixed(1),
      safeKellyPct: safeKellyPct.toFixed(1),
      recommendedDollar: recommendedDollar.toFixed(2),
      expectedValue: expectedValue.toFixed(2),
      isPositiveEV: expectedValue > 0,
    };
  }, [winRate, riskReward, fractionMode, currentBalance]);

  return (
    <div className="hud-panel rounded-3xl p-6 relative overflow-hidden transition-all duration-300">
      <div className="hud-corner-tl" />
      <div className="hud-corner-tr" />
      <div className="hud-corner-bl" />
      <div className="hud-corner-br" />

      <div className="flex items-center justify-between pb-4 border-b border-cyan-400/30">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-2xl hud-card-inner text-cyan-300 border border-cyan-400/40 shadow-[0_0_15px_rgba(6,182,212,0.3)]">
            <Calculator className="w-5 h-5 text-cyan-400" />
          </div>
          <div>
            <h3 className="text-base font-black text-white flex items-center gap-2 text-neon-cyan">
              CRITERIO DE KELLY (ANTI-RUINA)
            </h3>
            <p className="text-xs text-slate-200">
              Dimensionamiento matemático exacto del ticket para retornos convexos
            </p>
          </div>
        </div>

        <span className={`text-xs font-mono font-bold px-2.5 py-1 rounded-full border ${
          kellyCalculations.isPositiveEV
            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.4)]'
            : 'bg-rose-500/20 text-rose-300 border-rose-400 shadow-[0_0_12px_rgba(244,63,94,0.4)]'
        }`}>
          {kellyCalculations.isPositiveEV ? '+EV (VALOR ESPERADO POSITIVO)' : '-EV (NO OPERAR)'}
        </span>
      </div>

      <div className="grid grid-cols-1 2xl:grid-cols-3 gap-6 mt-5">
        {/* Input 1: Win Rate Slider */}
        <div className="hud-card-inner p-4 rounded-2xl border border-cyan-400/30">
          <div className="flex justify-between items-center text-xs text-slate-200 font-bold mb-2">
            <span>Probabilidad Estimada (p):</span>
            <span className="font-mono text-cyan-300 font-black text-neon-cyan">{winRate}%</span>
          </div>
          <input
            type="range"
            min="10"
            max="90"
            step="1"
            value={winRate}
            onChange={(e) => setWinRate(Number(e.target.value))}
            className="w-full accent-cyan-400 cursor-pointer"
          />
          <div className="flex justify-between text-[10px] text-cyan-200/80 mt-1 font-mono">
            <span>10% (Muy especulativo)</span>
            <span>90% (Seguro)</span>
          </div>
        </div>

        {/* Input 2: Risk / Reward Multiplier */}
        <div className="hud-card-inner p-4 rounded-2xl border border-cyan-400/30">
          <div className="flex justify-between items-center text-xs text-slate-200 font-bold mb-2">
            <span>Ratio Beneficio/Riesgo (b):</span>
            <span className="font-mono text-emerald-300 font-black text-neon-emerald">1:{riskReward.toFixed(1)}</span>
          </div>
          <input
            type="range"
            min="1.5"
            max="8.0"
            step="0.1"
            value={riskReward}
            onChange={(e) => setRiskReward(Number(e.target.value))}
            className="w-full accent-emerald-400 cursor-pointer"
          />
          <div className="flex justify-between text-[10px] text-cyan-200/80 mt-1 font-mono">
            <span>1:1.5 (Simétrico)</span>
            <span>1:8.0 (Altamente Convexo)</span>
          </div>
        </div>

        {/* Input 3: Fractional Kelly Selector */}
        <div className="hud-card-inner p-4 rounded-2xl border border-cyan-400/30">
          <span className="block text-xs text-slate-200 font-bold mb-2">
            Modo de Fraccionamiento:
          </span>
          <div className="grid grid-cols-3 gap-1.5">
            <button
              onClick={() => setFractionMode('quarter')}
              className={`py-1.5 rounded-xl text-xs font-bold border transition-all ${
                fractionMode === 'quarter'
                  ? 'bg-purple-600/80 text-white border-purple-400 shadow-[0_0_15px_rgba(168,85,247,0.6)]'
                  : 'hud-card-inner text-slate-300 border-cyan-400/30 hover:border-cyan-400/60'
              }`}
            >
              1/4 Kelly
            </button>
            <button
              onClick={() => setFractionMode('half')}
              className={`py-1.5 rounded-xl text-xs font-bold border transition-all ${
                fractionMode === 'half'
                  ? 'bg-purple-600/80 text-white border-purple-400 shadow-[0_0_15px_rgba(168,85,247,0.6)]'
                  : 'hud-card-inner text-slate-300 border-cyan-400/30 hover:border-cyan-400/60'
              }`}
            >
              1/2 Kelly
            </button>
            <button
              onClick={() => setFractionMode('full')}
              className={`py-1.5 rounded-xl text-xs font-bold border transition-all ${
                fractionMode === 'full'
                  ? 'bg-purple-600/80 text-white border-purple-400 shadow-[0_0_15px_rgba(168,85,247,0.6)]'
                  : 'hud-card-inner text-slate-300 border-cyan-400/30 hover:border-cyan-400/60'
              }`}
            >
              Full
            </button>
          </div>
          <span className="text-[10px] text-cyan-200/80 block mt-2">
            {fractionMode === 'quarter'
              ? 'Recomendado por Nassim Taleb y Ed Thorp para evitar drawdowns profundos.'
              : fractionMode === 'half'
              ? 'Equilibrio estándar agresivo.'
              : 'Máximo crecimiento teórico con alta volatilidad.'}
          </span>
        </div>
      </div>

      {/* Recommended Output Banner */}
      <div className="mt-5 p-4 rounded-2xl hud-card-inner border border-cyan-400/40 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-[0_0_20px_rgba(6,182,212,0.2)]">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl hud-card-inner text-emerald-300 border border-emerald-400/50 shadow-[0_0_15px_rgba(16,185,129,0.4)]">
            <Sparkles className="w-5 h-5 text-emerald-400" />
          </div>
          <div>
            <span className="text-xs text-cyan-200 uppercase font-mono tracking-wider block font-bold">
              Tamaño de Ticket Óptimo Recomendado:
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black font-mono text-emerald-300 text-neon-emerald">
                ${kellyCalculations.recommendedDollar}
              </span>
              <span className="text-xs text-cyan-200 font-mono">
                ({kellyCalculations.safeKellyPct}% del capital actual de ${currentBalance.toFixed(2)})
              </span>
            </div>
          </div>
        </div>

        <div className="text-xs text-slate-200 max-w-sm border-t sm:border-t-0 sm:border-l border-cyan-400/20 pt-3 sm:pt-0 sm:pl-4">
          <span className="text-cyan-300 font-bold block mb-0.5">Lección de Ed Thorp:</span>
          Apostar más del porcentaje de Kelly garantiza la ruina matemática a largo plazo, incluso con valor esperado positivo.
        </div>
      </div>
    </div>
  );
};
