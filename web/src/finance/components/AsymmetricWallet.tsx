import { useState } from 'react';
import type { PortfolioSegment, SegmentId } from '../types/portfolio';
import { ShieldCheck, TrendingUp, RefreshCw, Zap, HelpCircle, Calendar, DollarSign, Layers, Compass } from 'lucide-react';

interface AsymmetricWalletProps {
  segments: PortfolioSegment[];
  currentBalance: number;
  favoredSegment?: SegmentId;
  regimeLabel?: string;
}

export const AsymmetricWallet = ({
  segments,
  currentBalance,
  favoredSegment,
  regimeLabel,
}: AsymmetricWalletProps) => {
  const [selectedSegmentId, setSelectedSegmentId] = useState<SegmentId>('dry_powder');

  const selectedSegment = segments.find(s => s.id === selectedSegmentId) || segments[0];

  // SVG Geometry constants
  const size = 340;
  const strokeWidth = 36;
  const activeStrokeWidth = 44;
  const radius = (size - activeStrokeWidth - 20) / 2;
  const center = size / 2;
  const circumference = 2 * Math.PI * radius;

  let cumulativePercentage = 0;

  const segmentIcons: Record<SegmentId, React.ReactNode> = {
    dry_powder: <ShieldCheck className="w-5 h-5 text-blue-400" />,
    small_caps: <TrendingUp className="w-5 h-5 text-emerald-400" />,
    delta_neutral: <RefreshCw className="w-5 h-5 text-yellow-400" />,
    prediction_markets: <Zap className="w-5 h-5 text-red-400" />,
  };

  return (
    <div className="hud-panel rounded-3xl p-6 sm:p-7 relative overflow-hidden transition-all duration-300">
      {/* Tactical Corner Brackets */}
      <div className="hud-corner-tl" />
      <div className="hud-corner-tr" />
      <div className="hud-corner-bl" />
      <div className="hud-corner-br" />

      {/* Header telemetry line */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between pb-5 border-b border-cyan-400/30 gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-ping" />
            <h2 className="text-lg sm:text-xl font-black tracking-tight text-white flex items-center gap-2 text-neon-cyan">
              RADAR ASIMÉTRICO CONVEXAL <span className="text-[10px] font-mono text-cyan-300 px-2 py-0.5 rounded hud-card-inner border border-cyan-400/50">HUD v4</span>
            </h2>
          </div>
          <p className="text-xs text-slate-200 mt-1">
            Matriz de supervivencia cuántica: 60% Pólvora Seca ($60 T-Bills) + 40% satélites de máxima asimetría.
          </p>
        </div>

        <div className="hud-card-inner px-4 py-2 rounded-2xl border border-cyan-400/50 flex items-center gap-3 shadow-[0_0_20px_rgba(6,182,212,0.25)]">
          <div className="text-right">
            <span className="text-[10px] text-cyan-300 uppercase font-mono font-bold tracking-wider block">Saldo de Cartera</span>
            <span className="text-2xl font-black text-white font-mono tracking-tight text-neon-cyan">
              ${currentBalance.toFixed(2)}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center mt-6">
        {/* Left column: High-Tech Jarvis Arc Radar Donut */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center relative">
          <div className="relative w-[340px] h-[340px] flex items-center justify-center">
            {/* Outer telemetry tick rings */}
            <div className="absolute inset-0 rounded-full border border-dashed border-cyan-400/40 pointer-events-none animate-[spin_60s_linear_infinite]" />
            <div className="absolute inset-4 rounded-full border border-dotted border-cyan-400/30 pointer-events-none" />

            <svg
              width={size}
              height={size}
              viewBox={`0 0 ${size} ${size}`}
              className="transform -rotate-90 filter drop-shadow-[0_0_25px_rgba(6,182,212,0.4)] cursor-pointer"
            >
              <defs>
                <filter id="hologramGlow" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="4" result="blur" />
                  <feComposite in="SourceGraphic" in2="blur" operator="over" />
                </filter>
              </defs>

              {/* Background dark track */}
              <circle
                cx={center}
                cy={center}
                r={radius}
                fill="transparent"
                stroke="rgba(15, 23, 42, 0.4)"
                strokeWidth={strokeWidth}
              />

              {segments.map((segment) => {
                const strokeDasharray = `${(segment.percentage / 100) * circumference} ${circumference}`;
                const strokeDashoffset = -((cumulativePercentage / 100) * circumference);
                cumulativePercentage += segment.percentage;

                const isSelected = selectedSegmentId === segment.id;

                return (
                  <circle
                    key={segment.id}
                    cx={center}
                    cy={center}
                    r={radius}
                    fill="transparent"
                    stroke={segment.colorHex}
                    strokeWidth={isSelected ? activeStrokeWidth : strokeWidth}
                    strokeDasharray={strokeDasharray}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                    className="transition-all duration-300 ease-out hover:opacity-100 opacity-90"
                    style={{
                      cursor: 'pointer',
                      filter: isSelected ? 'url(#hologramGlow)' : 'none',
                    }}
                    onClick={() => setSelectedSegmentId(segment.id)}
                    onMouseEnter={() => setSelectedSegmentId(segment.id)}
                  />
                );
              })}
            </svg>

            {/* Donut Center Display */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center p-6">
              <span className="text-[10px] uppercase font-mono text-cyan-300 tracking-widest flex items-center gap-1 font-bold">
                <Compass className="w-3 h-3 animate-spin text-cyan-400" /> {selectedSegment.shortName}
              </span>
              <span className="text-4xl font-black text-white mt-0.5 font-mono tracking-tight text-neon-cyan">
                {selectedSegment.percentage}%
              </span>
              <span className="text-sm font-bold text-cyan-200 mt-0.5 font-mono">
                ${(currentBalance * (selectedSegment.percentage / 100)).toFixed(2)}
              </span>
              <span className="text-[9px] text-cyan-200 mt-1 px-2.5 py-0.5 rounded-full hud-card-inner border border-cyan-400/50 font-mono">
                SECTOR ACTIVO
              </span>
            </div>
          </div>

          {/* Quick Segment Selector Buttons */}
          <div className="grid grid-cols-2 gap-2 w-full max-w-[340px] mt-4">
            {segments.map((seg) => {
              const active = seg.id === selectedSegmentId;
              return (
                <button
                  key={seg.id}
                  onClick={() => setSelectedSegmentId(seg.id)}
                  className={`flex items-center gap-2 p-2 rounded-xl text-xs font-semibold border transition-all ${
                    active
                      ? `${seg.badgeBg} border-cyan-400 ring-1 ring-cyan-400 shadow-[0_0_20px_rgba(6,182,212,0.4)]`
                      : 'hud-card-inner text-slate-300 hover:text-white hover:border-cyan-400/60'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: seg.colorHex }}
                  />
                  <span className="truncate">{seg.shortName}</span>
                  {favoredSegment === seg.id && (
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0 animate-pulse" title="Favorecido por el régimen actual" />
                  )}
                  <span className="ml-auto font-mono text-[10px] opacity-80">{seg.percentage}%</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right column: Pedagogical Didactic Card answering 4 key questions */}
        <div className="lg:col-span-7">
          <div className={`p-6 rounded-2xl hud-card-inner border ${selectedSegment.borderColor} relative overflow-hidden transition-all duration-300 shadow-[0_0_25px_rgba(6,182,212,0.15)]`}>
            {/* Ambient Hologram Glow */}
            <div
              className="absolute -top-16 -right-16 w-44 h-44 rounded-full blur-3xl opacity-25 pointer-events-none"
              style={{ backgroundColor: selectedSegment.colorHex }}
            />

            <div className="flex items-center justify-between mb-4 pb-3 border-b border-cyan-400/30">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl hud-card-inner border border-cyan-400/40 shadow-inner">
                  {segmentIcons[selectedSegment.id]}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-mono uppercase tracking-wider text-cyan-300 font-bold">
                      Sector {selectedSegment.colorName} ({selectedSegment.percentage}%)
                    </span>
                    {favoredSegment === selectedSegment.id && (
                      <span className="text-[10px] font-mono font-black px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/60">
                        VIENTO A FAVOR · {regimeLabel || 'RÉGIMEN'}
                      </span>
                    )}
                  </div>
                  <h3 className="text-lg font-black text-white leading-tight">
                    {selectedSegment.name}
                  </h3>
                </div>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-cyan-200 uppercase font-mono block">Asignación Base</span>
                <span className="text-lg font-black font-mono text-cyan-300 text-neon-cyan">
                  ${selectedSegment.allocatedAmount.toFixed(2)}
                </span>
              </div>
            </div>

            <p className="text-xs text-slate-100 leading-relaxed mb-4 italic hud-card-inner p-3 rounded-xl border border-cyan-400/30">
              "{selectedSegment.description}"
            </p>

            {/* The 4 Pedagogical Answers */}
            <div className="space-y-3">
              <div className="hud-card-inner rounded-xl p-3 border border-cyan-400/30 flex items-start gap-3">
                <div className="mt-0.5 p-1 rounded-md bg-blue-500/20 text-blue-300">
                  <HelpCircle className="w-4 h-4" />
                </div>
                <div className="flex-1">
                  <h4 className="text-xs font-bold text-slate-100">
                    a) ¿En qué invertimos exactamente?
                  </h4>
                  <p className="text-xs text-slate-200 mt-1 leading-snug">
                    {selectedSegment.targetAsset}
                  </p>
                </div>
              </div>

              <div className="hud-card-inner rounded-xl p-3 border border-cyan-400/30 flex items-start gap-3">
                <div className="mt-0.5 p-1 rounded-md bg-amber-500/20 text-amber-300">
                  <Calendar className="w-4 h-4" />
                </div>
                <div className="flex-1">
                  <h4 className="text-xs font-bold text-slate-100">
                    b) ¿Hasta cuándo mantener la posición? (Horizonte Temporal)
                  </h4>
                  <p className="text-xs text-slate-200 mt-1 leading-snug">
                    {selectedSegment.holdingHorizon}
                  </p>
                </div>
              </div>

              <div className="hud-card-inner rounded-xl p-3 border border-cyan-400/30 flex items-start gap-3">
                <div className="mt-0.5 p-1 rounded-md bg-emerald-500/20 text-emerald-300">
                  <DollarSign className="w-4 h-4" />
                </div>
                <div className="flex-1">
                  <h4 className="text-xs font-bold text-slate-100">
                    c) ¿Cuánto se recomienda invertir? (Gestión de Tamaño)
                  </h4>
                  <p className="text-xs text-slate-200 mt-1 leading-snug">
                    {selectedSegment.recommendedAllocation}
                  </p>
                </div>
              </div>

              <div className="hud-card-inner rounded-xl p-3 border border-cyan-400/30 flex items-start gap-3">
                <div className="mt-0.5 p-1 rounded-md bg-purple-500/20 text-purple-300">
                  <Layers className="w-4 h-4" />
                </div>
                <div className="flex-1">
                  <h4 className="text-xs font-bold text-slate-100">
                    d) Universo de Inversión Disponible
                  </h4>
                  <p className="text-xs text-cyan-200 mt-1 leading-snug font-mono text-[11px]">
                    {selectedSegment.investmentUniverse}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
