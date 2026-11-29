import { Info, X, Shield, BarChart2, Clock } from 'lucide-react';

interface InfoModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const InfoModal = ({ isOpen, onClose }: InfoModalProps) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/40 backdrop-blur-md animate-in fade-in duration-200">
      <div className="hud-panel rounded-3xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-[0_0_50px_rgba(34,211,238,0.4)] overflow-hidden">
        {/* Top Header */}
        <div className="px-6 py-4 hud-card-inner border-b border-cyan-400/30 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-2xl hud-card-inner text-cyan-300 border border-cyan-400/40 shadow-[0_0_15px_rgba(6,182,212,0.3)]">
              <Info className="w-5 h-5 text-cyan-400" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-white text-neon-cyan">
                GUÍA DE ARQUITECTURA DEL PORTAFOLIO
              </h2>
              <p className="text-xs text-slate-200">
                Cómo funciona esta aplicación y cómo interpretar cada módulo
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl hud-card-inner hover:bg-cyan-500/20 text-cyan-300 hover:text-white border border-cyan-400/40 transition-all shadow-sm"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-xs text-slate-200 leading-relaxed font-sans">
          {/* Section 1: El por qué de los $100 */}
          <div className="hud-card-inner p-4 rounded-2xl border border-cyan-400/30">
            <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-2">
              <Shield className="w-4 h-4 text-blue-400" />
              1. Estructura Asimétrica Antifrágil ($100 Iniciales)
            </h3>
            <p className="mb-3 text-slate-300">
              No arriesgamos capital al azar. El portafolio separa la supervivencia de la convexidad:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-mono text-[11px]">
              <div className="p-2.5 rounded-xl hud-card-inner border border-blue-400/50 text-blue-200">
                <strong className="text-blue-300">🔵 $60 (60%) Pólvora Seca:</strong> Intocable en T-Bills / fondos monetarios. Genera +4.5% anual pasivo.
              </div>
              <div className="p-2.5 rounded-xl hud-card-inner border border-emerald-400/50 text-emerald-200">
                <strong className="text-emerald-300">🟢 $20 (20%) Small Caps:</strong> Catalizador estricto menor a 15 días con ratio mínimo 1:2.5.
              </div>
              <div className="p-2.5 rounded-xl hud-card-inner border border-yellow-400/50 text-yellow-200">
                <strong className="text-yellow-300">🟡 $15 (15%) Delta-Neutral:</strong> Arbitraje Spot vs Futuro Perpetuo para cobrar Funding Rate cada 8h.
              </div>
              <div className="p-2.5 rounded-xl hud-card-inner border border-rose-400/50 text-rose-200">
                <strong className="text-rose-300">🔴 $5 (5%) Predicciones:</strong> Contratos binarios asimétricos tipo Polymarket (arriesgas $1 para ganar $3+).
              </div>
            </div>
          </div>

          {/* Section 2: Los dos turnos */}
          <div className="hud-card-inner p-4 rounded-2xl border border-cyan-400/30">
            <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-2">
              <Clock className="w-4 h-4 text-cyan-400" />
              2. Protocolo de los 2 Turnos Diarios (Anti-Adicción)
            </h3>
            <p className="text-slate-300">
              El trading compulsivo destruye cuentas. Esta terminal fue diseñada para consultarse únicamente <strong>2 veces al día</strong>:
            </p>
            <ul className="mt-2 space-y-1.5 list-disc list-inside text-slate-200">
              <li><strong>Turno AM (08:00 Apertura):</strong> Evalúa anomalías matutinas de apertura de Wall Street y pagos de funding rate nocturnos.</li>
              <li><strong>Turno PM (18:00 Cierre):</strong> Evalúa el cierre de mercados y contratos de predicción para la sesión asiática.</li>
              <li><strong>Descartar / Mantener:</strong> Si la oportunidad del turno no tiene asimetría clara, pulsar [Descartar] suma micro-rendimiento pasivo (+4.5% anual) y protege el capital.</li>
            </ul>
          </div>

          {/* Section 3: Curva de Capital y Kelly */}
          <div className="hud-card-inner p-4 rounded-2xl border border-cyan-400/30">
            <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-2">
              <BarChart2 className="w-4 h-4 text-purple-400" />
              3. Curva de Capital, Criterio de Kelly y Monte Carlo
            </h3>
            <p className="text-slate-300">
              Al fondo de la pantalla cuentas con herramientas matemáticas de fondos cuantitativos:
            </p>
            <ul className="mt-2 space-y-1.5 list-disc list-inside text-slate-200">
              <li><strong>Curva de Capital (Equity Curve):</strong> Grafica tu drawdown histórico y progreso en tiempo real.</li>
              <li><strong>Calculadora de Kelly:</strong> Te dice el tamaño óptimo de ticket en dólares para nunca quebrar.</li>
              <li><strong>Monte Carlo:</strong> Corre 30 universos paralelos de 30 días para validar empíricamente que la pólvora seca te hace inmune a rachas perdedoras.</li>
            </ul>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3 hud-card-inner border-t border-cyan-400/30 flex justify-end shrink-0">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl text-xs font-black bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-black border border-cyan-300 transition-all shadow-[0_0_15px_rgba(34,211,238,0.5)]"
          >
            ENTENDIDO, CERRAR
          </button>
        </div>
      </div>
    </div>
  );
};
