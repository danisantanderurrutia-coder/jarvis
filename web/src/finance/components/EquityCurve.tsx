import { useMemo, useState } from 'react';
import type { JournalEntry } from '../types/portfolio';
import { ArrowUpRight, ArrowDownRight, Activity } from 'lucide-react';

interface EquityCurveProps {
  history: JournalEntry[];
  currentBalance: number;
}

export const EquityCurve = ({ history, currentBalance }: EquityCurveProps) => {
  const [hoveredPoint, setHoveredPoint] = useState<{
    x: number;
    y: number;
    balance: number;
    label: string;
    action: string;
    delta: number;
  } | null>(null);

  const dataPoints = useMemo(() => {
    const points = [{ balance: 100.0, label: 'Inicio', action: 'BASE', delta: 0 }];
    const chronologicalHistory = [...history].reverse();

    chronologicalHistory.forEach((item) => {
      points.push({
        balance: item.resultingBalance,
        label: `${item.shift} - ${item.ticker}`,
        action: item.action,
        delta: item.deltaPnl,
      });
    });

    return points;
  }, [history]);

  const width = 640;
  const height = 180;
  const paddingX = 36;
  const paddingY = 24;

  const minBalance = useMemo(() => {
    const min = Math.min(...dataPoints.map((d) => d.balance));
    return Math.max(0, Math.floor(min - 2));
  }, [dataPoints]);

  const maxBalance = useMemo(() => {
    const max = Math.max(...dataPoints.map((d) => d.balance));
    return Math.ceil(max + 2);
  }, [dataPoints]);

  const range = maxBalance - minBalance || 1;

  const coords = useMemo(() => {
    return dataPoints.map((pt, idx) => {
      const x =
        paddingX +
        (idx / Math.max(1, dataPoints.length - 1)) * (width - 2 * paddingX);
      const y =
        height -
        paddingY -
        ((pt.balance - minBalance) / range) * (height - 2 * paddingY);
      return { ...pt, x, y };
    });
  }, [dataPoints, minBalance, range, width, height]);

  const pathD = useMemo(() => {
    if (coords.length === 0) return '';
    return coords.reduce((acc, curr, idx) => {
      if (idx === 0) return `M ${curr.x} ${curr.y}`;
      const prev = coords[idx - 1];
      const cx1 = prev.x + (curr.x - prev.x) / 2;
      const cy1 = prev.y;
      const cx2 = prev.x + (curr.x - prev.x) / 2;
      const cy2 = curr.y;
      return `${acc} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${curr.x} ${curr.y}`;
    }, '');
  }, [coords]);

  const areaD = useMemo(() => {
    if (coords.length === 0) return '';
    const first = coords[0];
    const last = coords[coords.length - 1];
    return `${pathD} L ${last.x} ${height - paddingY} L ${first.x} ${height - paddingY} Z`;
  }, [pathD, coords, height, paddingY]);

  const isProfitable = currentBalance >= 100;
  const netReturn = currentBalance - 100;
  const percentReturn = ((netReturn / 100) * 100).toFixed(2);

  return (
    <div className="hud-panel rounded-3xl p-6 sm:p-7 relative overflow-hidden transition-all duration-300">
      <div className="hud-corner-tl" />
      <div className="hud-corner-tr" />
      <div className="hud-corner-bl" />
      <div className="hud-corner-br" />

      {/* Background glow */}
      <div
        className={`absolute -top-12 -right-12 w-48 h-48 rounded-full blur-3xl pointer-events-none opacity-25 ${
          isProfitable ? 'bg-emerald-400' : 'bg-rose-400'
        }`}
      />

      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-4 border-b border-cyan-400/30 gap-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-2xl hud-card-inner border border-cyan-400/40 text-cyan-300 shadow-[0_0_15px_rgba(6,182,212,0.3)]">
            <Activity className="w-5 h-5 text-cyan-400" />
          </div>
          <div>
            <h3 className="text-base font-black text-white flex items-center gap-2 text-neon-cyan">
              CURVA DE CAPITAL HOLOGRÁFICA (EQUITY CURVE)
            </h3>
            <p className="text-xs text-slate-200">
              Evolución continua del capital de $100 y ratio de preservación
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <span className="text-[10px] uppercase font-mono text-cyan-300 block font-bold">
              Retorno Neto
            </span>
            <div
              className={`text-base font-black font-mono flex items-center justify-end gap-0.5 ${
                isProfitable ? 'text-neon-emerald' : 'text-neon-rose'
              }`}
            >
              {isProfitable ? (
                <ArrowUpRight className="w-4 h-4 inline" />
              ) : (
                <ArrowDownRight className="w-4 h-4 inline" />
              )}
              <span>{isProfitable ? `+$${netReturn.toFixed(2)}` : `-$${Math.abs(netReturn).toFixed(2)}`}</span>
              <span className="text-xs opacity-80">({percentReturn}%)</span>
            </div>
          </div>
        </div>
      </div>

      {/* SVG Canvas */}
      <div className="mt-4 relative w-full h-[180px]">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-full overflow-visible"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="equityGradient" x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="0%"
                stopColor={isProfitable ? '#34d399' : '#fb7185'}
                stopOpacity="0.45"
              />
              <stop
                offset="100%"
                stopColor={isProfitable ? '#34d399' : '#fb7185'}
                stopOpacity="0.0"
              />
            </linearGradient>
          </defs>

          {/* Reference baseline line for $100 */}
          {minBalance <= 100 && maxBalance >= 100 && (
            <line
              x1={paddingX}
              y1={height - paddingY - ((100 - minBalance) / range) * (height - 2 * paddingY)}
              x2={width - paddingX}
              y2={height - paddingY - ((100 - minBalance) / range) * (height - 2 * paddingY)}
              stroke="#22d3ee"
              strokeDasharray="4 4"
              strokeWidth="1.5"
              opacity="0.6"
            />
          )}

          {/* Fill under line */}
          <path d={areaD} fill="url(#equityGradient)" />

          {/* Main stroke line */}
          <path
            d={pathD}
            fill="none"
            stroke={isProfitable ? '#34d399' : '#fb7185'}
            strokeWidth="3"
            strokeLinecap="round"
            className="filter drop-shadow-[0_0_8px_rgba(52,211,153,0.8)]"
          />

          {/* Render points */}
          {coords.map((pt, idx) => (
            <circle
              key={idx}
              cx={pt.x}
              cy={pt.y}
              r={hoveredPoint?.x === pt.x ? 6.5 : 4}
              fill={pt.action === 'EJECUTADA' ? '#22d3ee' : '#34d399'}
              stroke="#0f172a"
              strokeWidth="2"
              className="cursor-pointer transition-all hover:scale-150 filter drop-shadow-[0_0_6px_#22d3ee]"
              onMouseEnter={() => setHoveredPoint(pt)}
              onMouseLeave={() => setHoveredPoint(null)}
            />
          ))}
        </svg>

        {/* Hover Tooltip */}
        {hoveredPoint && (
          <div
            className="absolute z-20 pointer-events-none transform -translate-x-1/2 -translate-y-full mb-2 hud-card-inner border border-cyan-400 px-3 py-1.5 rounded-xl shadow-[0_0_20px_rgba(34,211,238,0.5)] text-xs font-mono"
            style={{
              left: `${(hoveredPoint.x / width) * 100}%`,
              top: `${(hoveredPoint.y / height) * 100}%`,
            }}
          >
            <div className="text-white font-bold text-neon-cyan">${hoveredPoint.balance.toFixed(2)}</div>
            <div className="text-[10px] text-cyan-200">
              {hoveredPoint.label} ({hoveredPoint.delta >= 0 ? `+` : ``}{hoveredPoint.delta.toFixed(2)})
            </div>
          </div>
        )}
      </div>

      {/* Footer Metrics */}
      <div className="mt-3 grid grid-cols-3 gap-2 pt-3 border-t border-cyan-400/20 text-[11px] font-mono text-cyan-200">
        <div>
          <span>Mínimo:</span>{' '}
          <strong className="text-white">${minBalance.toFixed(2)}</strong>
        </div>
        <div className="text-center">
          <span>Decisiones Registradas:</span>{' '}
          <strong className="text-cyan-300 font-bold">{history.length}</strong>
        </div>
        <div className="text-right">
          <span>Máximo:</span>{' '}
          <strong className="text-white">${maxBalance.toFixed(2)}</strong>
        </div>
      </div>
    </div>
  );
};
