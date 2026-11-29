import type { JournalEntry } from '../types/portfolio';
import { BookOpen, CheckCircle, XCircle, ArrowUpRight, ArrowDownRight, Clock, Trash2, Sun, Moon } from 'lucide-react';

interface LearningJournalProps {
  entries: JournalEntry[];
  onClearHistory: () => void;
}

export const LearningJournal = ({ entries, onClearHistory }: LearningJournalProps) => {
  return (
    <div className="hud-panel rounded-3xl p-6 sm:p-7 relative overflow-hidden transition-all duration-300">
      <div className="hud-corner-tl" />
      <div className="hud-corner-tr" />
      <div className="hud-corner-bl" />
      <div className="hud-corner-br" />

      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-6 border-b border-cyan-400/30 gap-4">
        <div>
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-cyan-400" />
            <h2 className="text-lg sm:text-xl font-black tracking-tight text-white text-neon-cyan">
              BITÁCORA DE APRENDIZAJE Y AUDITORÍA QUANT
            </h2>
          </div>
          <p className="text-xs text-slate-200 mt-1">
            Registro inmutable local: cada decisión audita la tesis, la variación de PnL y la lección pedagógica aprendida.
          </p>
        </div>

        {entries.length > 0 && (
          <button
            onClick={onClearHistory}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-slate-300 hover:text-rose-300 hud-card-inner hover:bg-rose-950/40 border border-cyan-400/40 hover:border-rose-400 transition-colors shadow-sm"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Reiniciar Bitácora</span>
          </button>
        )}
      </div>

      {entries.length === 0 ? (
        <div className="py-12 text-center">
          <Clock className="w-10 h-10 text-cyan-400/60 mx-auto mb-3 animate-pulse" />
          <h4 className="text-sm font-bold text-white">Sin decisiones registradas aún</h4>
          <p className="text-xs text-slate-300 max-w-sm mx-auto mt-1">
            Usa la consola de decisiones en el Turno AM o PM para ejecutar o descartar tesis. Se guardarán automáticamente en tu navegador.
          </p>
        </div>
      ) : (
        <div className="mt-6 overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-cyan-400/30 text-cyan-300 font-mono text-[11px] uppercase tracking-wider font-bold">
                <th className="py-3 px-3">Fecha / Turno</th>
                <th className="py-3 px-3">Activo / Tesis</th>
                <th className="py-3 px-3 text-center">Acción</th>
                <th className="py-3 px-3 text-right">Variación PnL</th>
                <th className="py-3 px-3 text-right">Saldo Final</th>
                <th className="py-3 px-4">Lección / Principio Aplicado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cyan-400/15 font-sans">
              {entries.map((entry) => {
                const isExecuted = entry.action === 'EJECUTADA';

                return (
                  <tr key={entry.id} className="hover:bg-cyan-500/10 transition-colors">
                    {/* Timestamp & Shift */}
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        {entry.shift === 'AM' ? (
                          <span className="p-1 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-400/40" title="Turno AM">
                            <Sun className="w-3.5 h-3.5" />
                          </span>
                        ) : (
                          <span className="p-1 rounded-lg bg-indigo-500/20 text-indigo-300 border border-indigo-400/40" title="Turno PM">
                            <Moon className="w-3.5 h-3.5" />
                          </span>
                        )}
                        <div>
                          <div className="font-mono text-[11px] text-white font-semibold">{entry.timestamp}</div>
                          <div className="text-[10px] text-cyan-300 font-bold">{entry.shift} Shift</div>
                        </div>
                      </div>
                    </td>

                    {/* Ticker & Title */}
                    <td className="py-3.5 px-3 max-w-[200px]">
                      <span className="font-mono font-black text-cyan-300 block text-neon-cyan">
                        {entry.ticker}
                      </span>
                      <span className="text-slate-300 text-[11px] truncate block" title={entry.opportunityTitle}>
                        {entry.opportunityTitle}
                      </span>
                    </td>

                    {/* Action */}
                    <td className="py-3.5 px-3 text-center whitespace-nowrap">
                      {isExecuted ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black bg-emerald-500/20 text-emerald-300 border border-emerald-400/60 shadow-[0_0_12px_rgba(16,185,129,0.4)]">
                          <CheckCircle className="w-3 h-3" /> EJECUTADA
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black hud-card-inner text-cyan-300 border border-cyan-400/40">
                          <XCircle className="w-3 h-3 text-cyan-400" /> DESCARTADA
                        </span>
                      )}
                    </td>

                    {/* Delta PnL */}
                    <td className="py-3.5 px-3 text-right whitespace-nowrap font-mono font-black">
                      <span
                        className={`inline-flex items-center gap-0.5 ${
                          entry.deltaPnl > 0
                            ? 'text-neon-emerald'
                            : entry.deltaPnl < 0
                            ? 'text-neon-rose'
                            : 'text-slate-300'
                        }`}
                      >
                        {entry.deltaPnl > 0 ? (
                          <ArrowUpRight className="w-3.5 h-3.5 inline" />
                        ) : entry.deltaPnl < 0 ? (
                          <ArrowDownRight className="w-3.5 h-3.5 inline" />
                        ) : null}
                        {entry.deltaPnl >= 0 ? `+$${entry.deltaPnl.toFixed(2)}` : `-$${Math.abs(entry.deltaPnl).toFixed(2)}`}
                      </span>
                    </td>

                    {/* Resulting Balance */}
                    <td className="py-3.5 px-3 text-right whitespace-nowrap font-mono font-black text-white text-neon-cyan">
                      ${entry.resultingBalance.toFixed(2)}
                    </td>

                    {/* Lesson */}
                    <td className="py-3.5 px-4 text-slate-200 text-xs min-w-[280px] leading-relaxed">
                      <div className="hud-card-inner p-2.5 rounded-xl border border-cyan-400/30">
                        {entry.lesson}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
