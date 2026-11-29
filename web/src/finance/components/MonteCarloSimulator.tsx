import { useState, useMemo } from 'react';
import { Play, BarChart2, ShieldCheck } from 'lucide-react';

interface MonteCarloSimulatorProps {
  currentBalance: number;
}

export const MonteCarloSimulator = ({ currentBalance }: MonteCarloSimulatorProps) => {
  const [numRuns] = useState<number>(30);
  const [days] = useState<number>(30);
  const [winRate] = useState<number>(45);
  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const [simulationTrigger, setSimulationTrigger] = useState<number>(0);

  const simulationResults = useMemo(() => {
    const trajectories: number[][] = [];
    const finalBalances: number[] = [];
    const dailySafeYield = 0.02;

    for (let sim = 0; sim < numRuns; sim++) {
      let balance = currentBalance;
      const path: number[] = [balance];

      for (let day = 0; day < days; day++) {
        for (let shift = 0; shift < 2; shift++) {
          const tradeFound = Math.random() < 0.4;

          if (tradeFound) {
            const riskAmount = Math.max(0.5, balance * 0.025);
            const isWin = Math.random() < winRate / 100;

            if (isWin) {
              balance += riskAmount * 3.0;
            } else {
              balance -= riskAmount;
            }
          } else {
            balance += dailySafeYield / 2;
          }
        }
        path.push(Number(balance.toFixed(2)));
      }
      trajectories.push(path);
      finalBalances.push(balance);
    }

    finalBalances.sort((a, b) => a - b);
    const median = finalBalances[Math.floor(finalBalances.length / 2)] || currentBalance;
    const worstCase = finalBalances[0] || currentBalance;
    const bestCase = finalBalances[finalBalances.length - 1] || currentBalance;
    const ruinCount = finalBalances.filter((b) => b < currentBalance * 0.6).length;
    const winCount = finalBalances.filter((b) => b > currentBalance).length;

    return {
      trajectories,
      median: median.toFixed(2),
      worstCase: worstCase.toFixed(2),
      bestCase: bestCase.toFixed(2),
      winProbabilityPct: ((winCount / numRuns) * 100).toFixed(0),
      ruinRatePct: ((ruinCount / numRuns) * 100).toFixed(0),
    };
  }, [numRuns, days, winRate, currentBalance, simulationTrigger]);

  const runSimulation = () => {
    setIsSimulating(true);
    setTimeout(() => {
      setSimulationTrigger((prev) => prev + 1);
      setIsSimulating(false);
    }, 250);
  };

  const svgWidth = 600;
  const svgHeight = 160;

  return (
    <div className="hud-panel rounded-3xl p-6 relative overflow-hidden transition-all duration-300">
      <div className="hud-corner-tl" />
      <div className="hud-corner-tr" />
      <div className="hud-corner-bl" />
      <div className="hud-corner-br" />

      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-4 border-b border-cyan-400/30 gap-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-2xl hud-card-inner text-cyan-300 border border-cyan-400/40 shadow-[0_0_15px_rgba(6,182,212,0.3)]">
            <BarChart2 className="w-5 h-5 text-cyan-400" />
          </div>
          <div>
            <h3 className="text-base font-black text-white flex items-center gap-2 text-neon-cyan">
              SIMULADOR MONTE CARLO ({days} DÍAS)
            </h3>
            <p className="text-xs text-slate-200">
              Validación empírica: 30 universos paralelos evaluando la supervivencia antifrágil
            </p>
          </div>
        </div>

        <button
          onClick={runSimulation}
          disabled={isSimulating}
          className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-100 border border-cyan-300 transition-all shadow-[0_0_20px_rgba(34,211,238,0.5)] active:scale-95 disabled:opacity-50"
        >
          <Play className="w-3.5 h-3.5 fill-current" />
          <span>{isSimulating ? 'Simulando...' : 'EJECUTAR 30 UNIVERSOS'}</span>
        </button>
      </div>

      {/* Trajectories SVG */}
      <div className="mt-4 relative w-full h-[160px] hud-card-inner rounded-2xl border border-cyan-400/30 p-2 overflow-hidden shadow-inner">
        <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full h-full">
          {simulationResults.trajectories.map((path, pIdx) => {
            const minB = 50;
            const maxB = 180;
            const pointsStr = path
              .map((val, idx) => {
                const x = (idx / (path.length - 1)) * (svgWidth - 20) + 10;
                const clamped = Math.max(minB, Math.min(maxB, val));
                const y = svgHeight - 10 - ((clamped - minB) / (maxB - minB)) * (svgHeight - 20);
                return `${x},${y}`;
              })
              .join(' ');

            return (
              <polyline
                key={pIdx}
                fill="none"
                stroke={pIdx === 0 ? '#22d3ee' : '#38bdf8'}
                strokeOpacity={pIdx === 0 ? '0.95' : '0.25'}
                strokeWidth={pIdx === 0 ? '2.5' : '1'}
                className={pIdx === 0 ? 'filter drop-shadow-[0_0_6px_#22d3ee]' : ''}
                points={pointsStr}
              />
            );
          })}
        </svg>

        <div className="absolute bottom-2 left-3 text-[10px] font-mono text-cyan-300 font-bold">
          Trayectorias superpuestas (Base $100)
        </div>
      </div>

      {/* Outcome Statistics */}
      <div className="grid grid-cols-2 gap-3 mt-4 text-xs font-mono">
        <div className="hud-card-inner p-3 rounded-2xl border border-cyan-400/30">
          <span className="text-[10px] uppercase text-cyan-300 block font-bold">Mediana Final</span>
          <span className="text-base font-black text-cyan-300 text-neon-cyan">${simulationResults.median}</span>
        </div>
        <div className="hud-card-inner p-3 rounded-2xl border border-cyan-400/30">
          <span className="text-[10px] uppercase text-emerald-300 block font-bold">Mejor Escenario</span>
          <span className="text-base font-black text-emerald-300 text-neon-emerald">${simulationResults.bestCase}</span>
        </div>
        <div className="hud-card-inner p-3 rounded-2xl border border-cyan-400/30">
          <span className="text-[10px] uppercase text-rose-300 block font-bold">Peor Escenario</span>
          <span className="text-base font-black text-rose-300 text-neon-rose">${simulationResults.worstCase}</span>
        </div>
        <div className="hud-card-inner p-3 rounded-2xl border border-cyan-400/30">
          <span className="text-[10px] uppercase text-amber-300 block flex items-center gap-1 font-bold">
            <ShieldCheck className="w-3 h-3" /> Tasa Supervivencia
          </span>
          <span className="text-base font-black text-white text-neon-cyan">
            {100 - Number(simulationResults.ruinRatePct)}%
          </span>
        </div>
      </div>
    </div>
  );
};
