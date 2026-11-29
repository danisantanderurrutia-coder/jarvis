import { useState } from 'react';
import { DOG_LIBRARY_MODULES } from '../data/dogLibraryData';
import {
  BookOpen,
  Terminal,
  Shield,
  Bot,
  UserCheck,
  CheckCircle2,
  Copy,
  Check,
  X,
  Compass,
} from 'lucide-react';

interface DogMentorModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DogMentorModal = ({ isOpen, onClose }: DogMentorModalProps) => {
  const [selectedModuleId, setSelectedModuleId] = useState<string>(DOG_LIBRARY_MODULES[0].id);
  const [copiedPrompt, setCopiedPrompt] = useState<boolean>(false);

  if (!isOpen) return null;

  const currentModule =
    DOG_LIBRARY_MODULES.find((m) => m.id === selectedModuleId) || DOG_LIBRARY_MODULES[0];

  const handleCopyPrompt = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/40 backdrop-blur-md animate-in fade-in duration-200">
      <div className="hud-panel rounded-3xl w-full max-w-6xl max-h-[92vh] flex flex-col shadow-[0_0_60px_rgba(34,211,238,0.4)] overflow-hidden">
        {/* Modal Top Bar */}
        <div className="px-6 py-4 hud-card-inner border-b border-cyan-400/40 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl overflow-hidden border-2 border-cyan-300 shadow-[0_0_20px_rgba(34,211,238,0.7)]">
              <img
                src="/dog_quant_jarvis.jpg"
                alt="Jarvis Dog Mentor"
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-black tracking-tight text-white flex items-center gap-2 text-neon-cyan">
                  CYBER-JARVIS DOG <span className="text-cyan-300 font-mono text-xs px-2 py-0.5 rounded-full hud-card-inner border border-cyan-400/50">AI QUANT MENTOR</span>
                </h2>
              </div>
              <p className="text-xs text-slate-200">
                Tu copiloto cuántico: Aprende a ser el estratega general mientras la IA hace el trabajo pesado.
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

        {/* Modal Body: Two column layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 flex-1 overflow-hidden divide-y lg:divide-y-0 lg:divide-x divide-cyan-400/20">
          {/* Left Column: Dog Avatar Card & Navigation Library */}
          <div className="lg:col-span-4 p-5 overflow-y-auto space-y-4">
            {/* Hologram Card with Dog */}
            <div className="relative rounded-2xl overflow-hidden border border-cyan-400/50 hud-card-inner p-4 shadow-lg group">
              <div className="w-full aspect-square rounded-xl overflow-hidden relative mb-3 border border-cyan-400/40 shadow-inner">
                <img
                  src="/dog_quant_jarvis.jpg"
                  alt="Jarvis Dog Mentor"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent opacity-80" />
                <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between text-[11px] font-mono text-cyan-300">
                  <span className="hud-card-inner px-2 py-0.5 rounded-md border border-cyan-400/50">
                    STATUS: ONLINE
                  </span>
                  <span className="hud-card-inner px-2 py-0.5 rounded-md border border-cyan-400/50">
                    HUD V4.2
                  </span>
                </div>
              </div>

              {/* Dog's Dialogue Box */}
              <div className="hud-card-inner border border-cyan-400/50 rounded-xl p-3 relative text-xs text-cyan-100 leading-relaxed font-sans shadow-md">
                <p className="italic">"{currentModule.dogQuote}"</p>
                <div className="mt-2 text-[10px] font-mono text-cyan-300 font-bold uppercase tracking-wider text-right">
                  — Cyber-Jarvis Shiba Quant
                </div>
              </div>
            </div>

            {/* Modules Menu */}
            <div>
              <span className="text-[11px] uppercase tracking-wider font-mono text-cyan-300 font-bold block mb-2 px-1">
                Biblioteca de Estrategia Antifrágil:
              </span>
              <div className="space-y-1.5">
                {DOG_LIBRARY_MODULES.map((mod) => {
                  const isSelected = mod.id === selectedModuleId;
                  return (
                    <button
                      key={mod.id}
                      onClick={() => setSelectedModuleId(mod.id)}
                      className={`w-full text-left p-3 rounded-xl text-xs font-semibold border transition-all flex items-start gap-2.5 ${
                        isSelected
                          ? 'bg-cyan-500/30 border-cyan-300 text-white shadow-[0_0_20px_rgba(34,211,238,0.5)] ring-1 ring-cyan-300'
                          : 'hud-card-inner text-slate-300 hover:text-white hover:border-cyan-400/60'
                      }`}
                    >
                      <BookOpen className={`w-4 h-4 shrink-0 mt-0.5 ${isSelected ? 'text-cyan-300' : 'text-slate-400'}`} />
                      <div>
                        <div className="text-white font-bold leading-snug">{mod.title}</div>
                        <div className="text-[11px] text-cyan-200/80 font-normal mt-0.5 line-clamp-1">
                          {mod.subtitle}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Column: Deep Strategic Content */}
          <div className="lg:col-span-8 p-6 overflow-y-auto space-y-6">
            <div>
              <div className="flex items-center gap-2 text-xs font-mono text-cyan-300 uppercase tracking-wider mb-1 font-bold">
                <Compass className="w-4 h-4 text-cyan-400" />
                <span>{currentModule.category}</span>
              </div>
              <h3 className="text-xl font-black text-white leading-tight text-neon-cyan">
                {currentModule.title}
              </h3>
              <p className="text-xs text-slate-200 mt-1">
                {currentModule.subtitle}
              </p>
            </div>

            {/* The Dual Role Matrix */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="hud-card-inner border border-emerald-400/50 rounded-2xl p-4 shadow-sm">
                <div className="flex items-center gap-2 mb-2">
                  <div className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-400/50">
                    <UserCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                      Tu Rol (El Estratega Humano)
                    </h4>
                    <span className="text-[10px] text-slate-300 font-mono">Criterio, veto y supervivencia</span>
                  </div>
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">
                  {currentModule.strategicRole}
                </p>
              </div>

              <div className="hud-card-inner border border-cyan-400/50 rounded-2xl p-4 shadow-sm">
                <div className="flex items-center gap-2 mb-2">
                  <div className="p-1.5 rounded-lg bg-cyan-500/20 text-cyan-300 border border-cyan-400/50">
                    <Bot className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                      El Rol de la IA (Tu Asistente Jarvis)
                    </h4>
                    <span className="text-[10px] text-slate-300 font-mono">Velocidad, cálculo y centinela</span>
                  </div>
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">
                  {currentModule.aiRole}
                </p>
              </div>
            </div>

            {/* Tactical Rules */}
            <div className="hud-card-inner border border-cyan-400/30 rounded-2xl p-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-cyan-200 mb-3 flex items-center gap-2">
                <Shield className="w-4 h-4 text-amber-400" />
                <span>Reglas Tácticas Innegociables:</span>
              </h4>
              <ul className="space-y-2">
                {currentModule.tactics.map((tactic, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-xs text-slate-200">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{tactic}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Prompt Template */}
            <div className="hud-card-inner border border-purple-400/50 rounded-2xl p-4 relative overflow-hidden">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Terminal className="w-4 h-4 text-purple-300" />
                  <h4 className="text-xs font-bold uppercase tracking-wider text-purple-300">
                    Prompt Maestro para tu IA (Copia y Pega)
                  </h4>
                </div>
                <button
                  onClick={() => handleCopyPrompt(currentModule.promptTemplate)}
                  className="flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold bg-purple-600/40 hover:bg-purple-600/60 text-purple-200 border border-purple-400/60 transition-all shadow-[0_0_15px_rgba(168,85,247,0.4)]"
                >
                  {copiedPrompt ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>¡Copiado!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copiar Prompt</span>
                    </>
                  )}
                </button>
              </div>
              <p className="text-xs text-slate-300 mb-2">
                Usa este prompt en Gemini, ChatGPT o Claude para que actúe exactamente como tu analista de riesgo:
              </p>
              <div className="hud-card-inner p-3 rounded-xl border border-cyan-400/30 font-mono text-xs text-purple-100 leading-relaxed select-all">
                "{currentModule.promptTemplate}"
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
