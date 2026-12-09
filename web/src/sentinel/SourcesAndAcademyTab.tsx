/**
 * SourcesAndAcademyTab — Nexus de Fuentes & Academia Táctica de Ciberseguridad Sentinel.
 *
 * Cumple el requerimiento central:
 * 1. Resumen exhaustivo de los repositorios y fuentes de información incorporadas en Sentinel.
 * 2. Manual interactivo y pedagógico para enseñar a utilizar cada herramienta de Sentinel.
 */
import { useState } from 'react'
import {
  BookOpen, Code2, ShieldCheck, Database, FileText,
  Lock, ExternalLink, Check, Copy, Terminal,
  ChevronRight, Layers, Compass, Eye
} from 'lucide-react'

export function SourcesAndAcademyTab() {
  const [activeSection, setActiveSection] = useState<'sources' | 'academy' | 'revocation'>('sources')
  const [selectedGuide, setSelectedGuide] = useState<string>('four-roles-inspector')
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const copy = (text: string, id: string) => {
    navigator.clipboard.writeText(text)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  return (
    <div className="space-y-6 font-sans">
      {/* ── Sub-navegación del Nexus ── */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-gradient-to-r from-slate-950 via-slate-900 to-cyan-950/30 border border-cyan-500/20 shadow-[0_0_25px_rgba(6,182,212,0.08)]">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse shadow-[0_0_8px_#06b6d4]" />
            <h2 className="text-base font-bold text-white tracking-wide flex items-center gap-2">
              <span>NEXUS DE INTELIGENCIA & ACADEMIA SENTINEL</span>
            </h2>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
              V3.8 DEVSECOPS
            </span>
          </div>
          <p className="text-xs text-slate-400 max-w-2xl">
            Centro de transparencia y conocimiento: consulta el inventario de repositorios integrados,
            las fuentes internacionales de inteligencia de amenazas y aprende a utilizar cada herramienta del ecosistema.
          </p>
        </div>

        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-black/60 border border-white/[0.08]">
          <button
            onClick={() => setActiveSection('sources')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition ${
              activeSection === 'sources'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 font-semibold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            <span>Repositorios & Fuentes ({SOURCES_REGISTRY.length})</span>
          </button>
          <button
            onClick={() => setActiveSection('academy')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition ${
              activeSection === 'academy'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 font-semibold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Academia & Manual de Uso ({TACTICAL_GUIDES.length})</span>
          </button>
          <button
            onClick={() => setActiveSection('revocation')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition ${
              activeSection === 'revocation'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 font-semibold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Guías de Revocación OAuth ({REVOCATION_GUIDES.length})</span>
          </button>
        </div>
      </div>

      {/* ════════════════════════════════════════════════════════════════
          SECCIÓN 1: REPOSITORIOS INCORPORADOS & FUENTES DE INFORMACIÓN
         ════════════════════════════════════════════════════════════════ */}
      {activeSection === 'sources' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {SOURCES_REGISTRY.map((src, i) => (
              <div
                key={i}
                className="panel p-5 rounded-2xl border border-white/[0.08] bg-slate-950/60 hover:border-cyan-500/30 hover:bg-slate-900/40 transition group relative overflow-hidden"
              >
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <div className="p-2 rounded-xl bg-white/[0.04] border border-white/[0.06] text-cyan-400 group-hover:text-cyan-300 group-hover:bg-cyan-500/10 transition">
                      <src.icon className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-[10px] font-mono uppercase font-bold text-cyan-400/90 tracking-wider">
                        {src.category}
                      </span>
                      <h3 className="text-xs font-bold text-white group-hover:text-cyan-200 transition">
                        {src.name}
                      </h3>
                    </div>
                  </div>
                  {src.link && (
                    <a
                      href={src.link}
                      target="_blank"
                      rel="noreferrer"
                      className="text-slate-500 hover:text-cyan-400 transition p-1"
                      title="Ver repositorio o documentación oficial"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>

                <p className="text-[11px] text-slate-400 leading-relaxed mb-3">
                  {src.description}
                </p>

                <div className="p-2.5 rounded-xl bg-black/40 border border-white/[0.04] space-y-1 text-[10px] font-mono">
                  <div className="flex items-center justify-between text-slate-400">
                    <span>Módulo Integrado:</span>
                    <span className="text-cyan-300 font-semibold">{src.integratedModule}</span>
                  </div>
                  <div className="flex items-center justify-between text-slate-400">
                    <span>Estándar / RFC:</span>
                    <span className="text-white truncate max-w-[140px]">{src.standards}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Banner de Arquitectura de Fuentes */}
          <div className="panel p-6 rounded-2xl border border-cyan-500/20 bg-gradient-to-r from-slate-950 to-slate-900 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-cyan-300">
              <Layers className="w-4 h-4" />
              <span>Flujo de Datos & Soberanía de Inteligencia</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Sentinel opera bajo una arquitectura de <strong>Zero-Knowledge y Privacidad por Diseño</strong>.
              Las comprobaciones pasivas de cabeceras, el hashing SHA-1 de credenciales y la generación de cartas legales se ejecutan
              en el entorno del usuario. Nunca se almacena texto plano ni se comparten telemetrías con servidores de terceros.
            </p>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════
          SECCIÓN 2: ACADEMIA & MANUAL TÁCTICO DE USO
         ════════════════════════════════════════════════════════════════ */}
      {activeSection === 'academy' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Menú Lateral de Guías */}
          <div className="lg:col-span-4 space-y-2">
            <div className="text-xs font-bold text-slate-400 px-2 mb-2 flex items-center justify-between">
              <span>MANUAL DE OPERACIONES</span>
              <span className="text-[10px] font-mono text-cyan-400">{TACTICAL_GUIDES.length} MÓDULOS</span>
            </div>

            {TACTICAL_GUIDES.map((g) => (
              <button
                key={g.id}
                onClick={() => setSelectedGuide(g.id)}
                className={`w-full text-left p-3.5 rounded-xl border transition flex items-center justify-between ${
                  selectedGuide === g.id
                    ? 'border-cyan-500/40 bg-cyan-950/20 text-white shadow-[0_0_15px_rgba(6,182,212,0.1)]'
                    : 'border-white/[0.06] bg-slate-950/40 text-slate-400 hover:text-white hover:bg-white/[0.02]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`p-2 rounded-lg ${
                      selectedGuide === g.id
                        ? 'bg-cyan-500/20 text-cyan-300'
                        : 'bg-white/[0.03] text-slate-400'
                    }`}
                  >
                    <g.icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold truncate">{g.title}</div>
                    <div className="text-[10px] text-slate-500 truncate">{g.subtitle}</div>
                  </div>
                </div>
                <ChevronRight
                  className={`w-4 h-4 shrink-0 transition ${
                    selectedGuide === g.id ? 'text-cyan-400 translate-x-0.5' : 'text-slate-600'
                  }`}
                />
              </button>
            ))}
          </div>

          {/* Visor de la Guía Seleccionada */}
          <div className="lg:col-span-8">
            {(() => {
              const guide = TACTICAL_GUIDES.find((g) => g.id === selectedGuide) || TACTICAL_GUIDES[0]
              return (
                <div className="panel p-6 rounded-2xl border border-white/[0.08] bg-slate-950/70 space-y-6">
                  <div className="flex items-start justify-between gap-3 border-b border-white/[0.06] pb-4">
                    <div>
                      <div className="flex items-center gap-2 text-xs font-mono font-bold text-cyan-400 uppercase tracking-wider mb-1">
                        <span>GUÍA TÁCTICA // {guide.module}</span>
                      </div>
                      <h3 className="text-lg font-bold text-white">{guide.title}</h3>
                      <p className="text-xs text-slate-400 mt-1">{guide.overview}</p>
                    </div>
                    <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 shrink-0">
                      <guide.icon className="w-6 h-6" />
                    </div>
                  </div>

                  {/* Pasos de Ejecución */}
                  <div className="space-y-4">
                    <div className="text-xs font-bold text-white flex items-center gap-2">
                      <Compass className="w-4 h-4 text-cyan-400" />
                      <span>Procedimiento Operativo Paso a Paso</span>
                    </div>

                    <div className="space-y-3">
                      {guide.steps.map((step, idx) => (
                        <div
                          key={idx}
                          className="p-3.5 rounded-xl border border-white/[0.05] bg-black/40 space-y-1.5"
                        >
                          <div className="flex items-center gap-2 text-xs font-bold text-cyan-300">
                            <span className="w-5 h-5 rounded-full bg-cyan-500/20 border border-cyan-500/30 flex items-center justify-center text-[10px] font-mono">
                              {idx + 1}
                            </span>
                            <span>{step.label}</span>
                          </div>
                          <p className="text-xs text-slate-300 pl-7 leading-relaxed">{step.instruction}</p>
                          {step.tip && (
                            <div className="ml-7 mt-1.5 text-[11px] text-amber-300/90 bg-amber-950/20 border border-amber-500/20 p-2 rounded-lg">
                              <strong>💡 Consejo Táctico:</strong> {step.tip}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Ejemplo de Código o Salida */}
                  {guide.codeSnippet && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono text-slate-300 font-semibold">{guide.codeTitle}</span>
                        <button
                          onClick={() => copy(guide.codeSnippet!, guide.id)}
                          className="flex items-center gap-1 text-cyan-400 hover:text-cyan-300 text-[11px] font-mono px-2 py-0.5 rounded bg-white/[0.04]"
                        >
                          {copiedId === guide.id ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                          <span>{copiedId === guide.id ? 'Copiado' : 'Copiar'}</span>
                        </button>
                      </div>
                      <pre className="p-3.5 rounded-xl bg-black/80 border border-white/[0.08] text-[11px] font-mono text-slate-300 overflow-x-auto whitespace-pre-wrap leading-relaxed">
                        <code>{guide.codeSnippet}</code>
                      </pre>
                    </div>
                  )}
                </div>
              )
            })()}
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════
          SECCIÓN 3: GUÍAS OFICIALES DE REVOCACIÓN OAUTH Y DATABROKERS
         ════════════════════════════════════════════════════════════════ */}
      {activeSection === 'revocation' && (
        <div className="space-y-6">
          <div className="panel p-5 rounded-2xl border border-white/[0.08] bg-slate-950/70">
            <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-1">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Protocolo de Revocación de Sesiones y Aplicaciones OAuth de Terceros</span>
            </h3>
            <p className="text-xs text-slate-400">
              Las aplicaciones que autorizaste en el pasado con tu cuenta de Google, GitHub, Apple o Meta
              suelen retener tokens de acceso permanentes. Sigue estas guías para revocar accesos obsoletos.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {REVOCATION_GUIDES.map((rg, i) => (
              <div
                key={i}
                className="panel p-5 rounded-2xl border border-white/[0.08] bg-slate-950/60 space-y-3"
              >
                <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-base">{rg.emoji}</span>
                    <h4 className="text-xs font-bold text-white">{rg.provider}</h4>
                  </div>
                  <a
                    href={rg.directUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1 text-[11px] font-mono text-cyan-400 hover:text-cyan-300 px-2 py-1 rounded-lg bg-cyan-950/40 border border-cyan-500/20"
                  >
                    <span>Ir al Panel</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>

                <ol className="space-y-2 text-xs text-slate-300 list-decimal list-inside leading-relaxed">
                  {rg.steps.map((st, sIdx) => (
                    <li key={sIdx} className="text-slate-300">
                      <span className="text-slate-400">{st}</span>
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

/* ════════════════════════════════════════════════════════════════
   DATOS ESTÁTICOS: REGISTRO DE REPOSITORIOS & INTELIGENCIA
   ════════════════════════════════════════════════════════════════ */
interface SourceItem {
  name: string
  category: string
  description: string
  integratedModule: string
  standards: string
  link?: string
  icon: typeof Database
}

const SOURCES_REGISTRY: SourceItem[] = [
  {
    name: 'Sentinel & Footprint Core',
    category: 'Repositorio Local Backend',
    description: 'Motor central escrito en Python 3.9+, Pydantic V2, FastAPI y Typer. Aloja escáneres de cabeceras, OWASP probes, verificadores DNS y el generador RGPD.',
    integratedModule: '02_seguridad_sentinel',
    standards: 'Clean Architecture, FastAPI',
    link: 'https://github.com/danisantanderurrutia-coder/sentinel-footprint',
    icon: Code2,
  },
  {
    name: 'OWASP Secure Headers Project',
    category: 'Estándar Internacional',
    description: 'Directrices internacionales de cabeceras de transporte seguro HTTP. Proporciona las reglas para evaluar HSTS, CSP, X-Frame-Options y permisos de hardware.',
    integratedModule: 'Auditor Web (Vibecoder Remediation)',
    standards: 'OWASP Top 10 A05:2021',
    link: 'https://owasp.org/www-project-secure-headers/',
    icon: ShieldCheck,
  },
  {
    name: 'Have I Been Pwned (Troy Hunt)',
    category: 'Inteligencia de Credenciales',
    description: 'Base de datos con más de 850M+ de cuentas y contraseñas filtradas en brechas públicas. Integrado con el modelo matemático de k-Anonymity v3.',
    integratedModule: 'Radar de Huella / Validador k-Anonymity',
    standards: 'SHA-1 Range API (5-char prefix)',
    link: 'https://haveibeenpwned.com/API/v3',
    icon: Lock,
  },
  {
    name: 'Certificate Transparency (crt.sh)',
    category: 'Monitoreo de Infraestructura',
    description: 'Registros públicos criptográficos de todos los certificados TLS emitidos por CAs autorizadas. Permite enumerar subdominios y hosts expuestos.',
    integratedModule: 'OSINT Scanner (Subdomains crt.sh)',
    standards: 'RFC 6962',
    link: 'https://crt.sh',
    icon: Eye,
  },
  {
    name: 'W3C Content Security Policy Level 3',
    category: 'Estándar Web W3C',
    description: 'Especificación para restringir la ejecución de scripts no autorizados, frenando ataques de Cross-Site Scripting (XSS) y Clickjacking en el navegador.',
    integratedModule: 'Generador de Parches Nginx / Express',
    standards: 'W3C CSP Level 3 / RFC 7034',
    link: 'https://www.w3.org/TR/CSP3/',
    icon: FileText,
  },
  {
    name: 'IETF RFC 7208 (SPF) & RFC 7489 (DMARC)',
    category: 'Seguridad DNS & Anti-Spoofing',
    description: 'Estándares de autenticación de correo electrónico y protección de identidad de dominio. Verifica que nadie pueda enviar correos falsos a tu nombre.',
    integratedModule: 'DNS Checker (SPF / DMARC)',
    standards: 'RFC 7208 / RFC 7489',
    link: 'https://datatracker.ietf.org/doc/html/rfc7489',
    icon: Compass,
  },
  {
    name: 'Reglamento General de Protección de Datos (RGPD)',
    category: 'Marco Jurídico Europeo',
    description: 'Reglamento (UE) 2016/679 del Parlamento Europeo. El Art. 17 confiere el Derecho de Supresión ("Derecho al Olvido") con obligación de respuesta en 30 días.',
    integratedModule: 'Generador Legal GDPR / LOPD',
    standards: 'RGPD Art. 17 / LOPDGDD 3/2018',
    link: 'https://www.aepd.es',
    icon: BookOpen,
  },
  {
    name: 'FIDO Alliance & W3C WebAuthn',
    category: 'Autenticación Resistente a Phishing',
    description: 'Estándares criptográficos de clave pública para Passkeys y llaves de seguridad físicas (FIDO2 / YubiKey), eliminando el vector de robo de contraseñas.',
    integratedModule: 'Higiene Digital (Control 1 y 3)',
    standards: 'FIDO2 / WebAuthn Level 3',
    link: 'https://fidoalliance.org',
    icon: Lock,
  },
  {
    name: 'Mozilla Observatory & MDN Web Security',
    category: 'Guías de Implementación Web',
    description: 'Mejores prácticas de suites criptográficas TLS 1.3, flags seguras de cookies (SameSite=Strict, HttpOnly, Secure) y configuraciones de Nginx.',
    integratedModule: 'Base Pedagógica & Snippets',
    standards: 'Mozilla Modern TLS Guideline',
    link: 'https://infosec.mozilla.org/guidelines/web_security',
    icon: Terminal,
  },
  {
    name: 'W3C WCAG 2.2 (Accesibilidad, Teclado y Contraste)',
    category: 'Estándar UX & Inclusión',
    description: 'Directrices internacionales para textos alternativos (#10), contraste cromático ≥4.5:1 (#11), navegación por teclado (#12) y botones claros (#13).',
    integratedModule: 'SENTINEL // UX & A11Y',
    standards: 'WCAG 2.2 AA / EN 301 549',
    link: 'https://www.w3.org/TR/WCAG22/',
    icon: Eye,
  },
  {
    name: 'Google Search Central & Microsoft Clarity Docs',
    category: 'Indexación SEO & Mapas de Calor',
    description: 'Protocolos oficiales de robots.txt, sitemaps XML, solicitud de indexación en Search Console, Google Analytics 4 y grabaciones anónimas en Clarity.',
    integratedModule: 'SENTINEL // GROWTH & SEO',
    standards: 'RFC 9309 (robots.txt) / Sitemaps 0.9',
    link: 'https://developers.google.com/search/docs',
    icon: Compass,
  },
  {
    name: 'Hallmark Anti-Slop Skill (nutlope/hallmark)',
    category: 'Calidad Visual & Gates Determinísticos',
    description: 'Skill abierta de Together AI / Nutlope contra el "AI Slop": clasificación de hallazgos en Floor / Reflex / Finish, detección de tics de plantilla IA y auditoría sobre DOM renderizado (--render).',
    integratedModule: 'Avatares Sentinel & UX/A11y',
    standards: 'Floor / Reflex / Finish Gates',
    link: 'https://github.com/nutlope/hallmark',
    icon: Code2,
  },
  {
    name: 'OWASP API Security Top 10 & Grafana k6 Docs',
    category: 'Backend Hardening, RLS & Load Testing',
    description: 'Guía de madurez SDLC para llevar web-apps más allá del vibecoding: Auth real, Row Level Security (RLS), Rate Limiting en IA, Redis, colas asíncronas, npm audit, scan dist/ y Mini-Runner HTTP.',
    integratedModule: 'SENTINEL // INFRA & SRE + Mini-Runner',
    standards: 'OWASP API1–API4 / SDLC PRR',
    link: 'https://owasp.org/API-Security/',
    icon: ShieldCheck,
  },
]

/* ════════════════════════════════════════════════════════════════
   DATOS ESTÁTICOS: MANUAL TÁCTICO & GUÍAS DE OPERACIÓN
   ════════════════════════════════════════════════════════════════ */
interface TacticalGuide {
  id: string
  title: string
  subtitle: string
  module: string
  overview: string
  icon: typeof Compass
  steps: { label: string; instruction: string; tip?: string }[]
  codeTitle?: string
  codeSnippet?: string
}

const TACTICAL_GUIDES: TacticalGuide[] = [
  {
    id: 'hallmark-gates',
    title: 'Habilidades Hallmark: Anti-Slop & Gates (Floor / Reflex / Finish)',
    subtitle: 'Cómo evitar webs con estética genérica de IA y auditar el DOM real',
    module: 'HALLMARK + DOM --RENDER',
    overview: 'Inspirado en nutlope/hallmark, cada Avatar de Sentinel clasifica sus controles en tres niveles y caza tics mecánicos de plantillas generadas por IA.',
    icon: Code2,
    steps: [
      {
        label: 'Nivel FLOOR (Bloqueante No Negociable)',
        instruction: 'Agrupa fallos críticos de seguridad, privacidad RGPD, accesibilidad WCAG (viewport, lang, alt-text, prefers-reduced-motion) o bloqueos en robots.txt. Si hay un Floor en rojo, la web no debe salir.',
      },
      {
        label: 'Nivel REFLEX (Tics de Plantilla IA / Anti-Slop)',
        instruction: 'Señala hábitos automáticos: exceso de transition-all, gradientes púrpura-azul cliché, fuentes Inter/Roboto sin pairing distintivo, etiquetas uppercase repetitivas o texto Lorem Ipsum.',
      },
      {
        label: 'Nivel FINISH & Inspección DOM --render',
        instruction: 'Activa la casilla «DOM --render» con el motor local (:8765) encendido para que Chrome Headless hidrate tu app React/Three.js antes de medir botones mudos, formularios y contraste.',
        tip: 'Ideal para Single Page Apps (Vite / React) cuyo HTML inicial solo contiene <div id="root"></div>.',
      },
    ],
    codeTitle: 'Patrón CSS Floor: Reduced Motion + Transiciones Específicas',
    codeSnippet: `/* En lugar de transition-all, especifica propiedades: */\n.btn { transition: color 180ms ease, background-color 180ms ease, transform 180ms ease; }\n\n@media (prefers-reduced-motion: reduce) {\n  *, *::before, *::after { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; }\n}`,
  },
  {
    id: 'infra-sre-sdlc',
    title: 'INFRA & SRE + Mini-Runner: Del Vibecoding a Producción',
    subtitle: 'Auth real, RLS, Rate Limits en IA, Redis, Colas y Smoke/Load Test',
    module: 'ROL 05 // INFRA & SRE',
    overview: 'Auditoría backend y de infraestructura SDLC para verificar que tu web-app resista usuarios reales sin fugas de base de datos, facturas descontroladas de IA ni caídas por concurrencia.',
    icon: ShieldCheck,
    steps: [
      {
        label: '1. Auth Real + Row Level Security (RLS)',
        instruction: 'Sentinel revisa en tu código si delegas el login en Clerk, Firebase Auth o Supabase Auth, y si tus tablas SQL/Supabase habilitan ENABLE ROW LEVEL SECURITY.',
      },
      {
        label: '2. Rate Limit IA, Secretos en dist/ y npm audit',
        instruction: 'Comprueba límites de tasa en rutas de login/IA, busca claves privadas accidentalmente compiladas en dist/.next y audita CVEs de Node/Python.',
      },
      {
        label: '3. Mini-Runner SRE (Ráfaga Controlada)',
        instruction: 'Desde la ficha de cualquier web con URL pública, selecciona Suave (12×3), Estándar (20×5) o Pico (40×10) y pulsa «Lanzar Smoke Test» para medir p50/p95, HTTP 429 y cabeceras Cache-Control, o copia el script k6.',
        tip: 'Usa siempre el Mini-Runner bajo demanda sobre entornos propios antes de abrir campañas de tráfico.',
      },
    ],
    codeTitle: 'Script k6 recomendado pre-lanzamiento',
    codeSnippet: `k6 run loadtest.js  # Ejecuta 20-50 usuarios virtuales y valida p(95)<800ms y tasa de error <1%`,
  },
  {
    id: 'four-roles-inspector',
    title: 'Inspección Integral en 5 Títulos Web (CISO · DPO · UX · SEO · SRE)',
    subtitle: '18 reglas legales/UX + Search Console, Clarity y Pixel',
    module: 'MIS WEBS (4 ROLES)',
    overview: 'Cómo entregar una carpeta de tu PC, repositorio de GitHub o sitio publicado para que Sentinel lo evalúe con sus 4 sombreros especializados.',
    icon: Layers,
    steps: [
      {
        label: 'Elegir el Perfil del Sitio (Comercial, Portafolio o Académico)',
        instruction: 'Selecciona la naturaleza de la web antes de evaluar. Así un museo o tesis no pierde puntos por no tener Meta Pixel o Política de Reembolsos.',
        tip: 'Puedes cambiar el perfil en cualquier momento desde el selector superior derecho del informe.',
      },
      {
        label: 'Revisión Cruzada Automática (Trackers ↔ Consentimiento RGPD)',
        instruction: 'Si el rol GROWTH detecta Google Analytics, Microsoft Clarity o Meta Pixel instalados, el rol DPO & LEGAL exigirá automáticamente Banner de Consentimiento de Cookies y Política de Privacidad.',
      },
      {
        label: 'Completar el Checklist de Lanzamiento Externo',
        instruction: 'Al final del reporte de cada web, marca conforme vayas enviando el sitemap en Google Search Console, pidiendo indexación de páginas clave y probando un envío real del formulario.',
      },
    ],
    codeTitle: 'Checklist Esencial robots.txt + Search Console',
    codeSnippet: `# public/robots.txt (Asegura que NO tenga Disallow: /)\nUser-agent: *\nAllow: /\nSitemap: https://tu-web.com/sitemap.xml`,
  },
  {
    id: 'web-audit',
    title: 'Auditoría Web & Remediación Vibecoder',
    subtitle: 'Cabeceras, SSL y DNS en 60 segundos',
    module: 'AUDITOR WEB',
    overview: 'Aprende a auditar cualquier dominio web y aplicar parches inmediatos de Nginx y Express para obtener 100/100 en DevSecOps.',
    icon: Compass,
    steps: [
      {
        label: 'Introducir URL Objetivo',
        instruction: 'Escribe tu dominio en la barra de escaneo (ej. https://midominio.com). Si olvidas el protocolo, Sentinel añadirá https:// automáticamente.',
        tip: 'Funciona tanto con el backend local (:8765) como en modo offline directo en GitHub Pages.',
      },
      {
        label: 'Evaluar la Puntuación y los Hallazgos',
        instruction: 'Un score ≥80 indica un entorno seguro. Si detectas fallos en TLS (certificados que expiran en menos de 15 días) o ausencia de HSTS/CSP, dirígete a los parches.',
      },
      {
        label: 'Copiar Parche con 1 Clic',
        instruction: 'Selecciona la pestaña de tu servidor (Nginx, Express, Apache o DNS) y pulsa "Copiar Parche". Pégalo directamente en tu archivo de configuración y reinicia el servicio.',
      },
    ],
    codeTitle: 'Ejemplo de Remediación Express.js (Helmet + Cookies)',
    codeSnippet: `import helmet from 'helmet';\napp.use(helmet());\napp.use((req, res, next) => {\n  res.cookie('token', sessionToken, {\n    httpOnly: true,\n    secure: true,\n    sameSite: 'strict'\n  });\n  next();\n});`,
  },
  {
    id: 'k-anonymity',
    title: 'Comprobador de Claves con k-Anonymity',
    subtitle: 'Zero-Knowledge: Privacidad matemática',
    module: 'CRIPTO-ANÁLISIS',
    overview: 'Entiende cómo comprobar contraseñas en brechas públicas sin revelar jamás tu clave ni por red ni a servidores de terceros.',
    icon: Lock,
    steps: [
      {
        label: 'Cálculo del Hash SHA-1 Local',
        instruction: 'Cuando escribes tu contraseña, tu navegador genera el hash criptográfico SHA-1 de 40 caracteres usando Web Crypto API.',
        tip: 'La clave en texto plano nunca sale de la memoria RAM de tu navegador.',
      },
      {
        label: 'Envío del Prefijo de 5 Caracteres',
        instruction: 'Sentinel envía únicamente los primeros 5 caracteres a HaveIBeenPwned (ej. 5BAA6). Esto engloba cientos de miles de contraseñas distintas, ocultando cuál es la tuya.',
      },
      {
        label: 'Comparación Local del Sufijo',
        instruction: 'La API devuelve todos los sufijos que empiezan por esos 5 caracteres. Tu navegador busca localmente si los 35 caracteres restantes coinciden.',
      },
    ],
    codeTitle: 'Modelo Matemático k-Anonymity',
    codeSnippet: `Clave: "secreta123"\nHash SHA-1: 5BAA61E4C9B93F3F0682250B6CF8331B7EE68FD8\nPrefijo enviado: 5BAA6 (Público, k=684,000 claves)\nSufijo evaluado localmente: 1E4C9B93F3F0682250B6CF8331B7EE68FD8`,
  },
  {
    id: 'osint-tracker',
    title: 'Rastreo OSINT & Limpieza de Huella',
    subtitle: 'Localizar cuentas y ejercer el RGPD',
    module: 'HUELLA & PRIVACIDAD',
    overview: 'Descubre qué cuentas públicas tienes abiertas en plataformas públicas y cómo forzar legalmente su eliminación definitiva.',
    icon: Eye,
    steps: [
      {
        label: 'Escanear Alias en Plataformas',
        instruction: 'Introduce tu alias en la pestaña "Huella Digital" para comprobar si existe en GitHub, Twitter/X, Reddit, DockerHub y GitLab.',
      },
      {
        label: 'Añadir al Opt-Out Tracker',
        instruction: 'Si detectas una cuenta olvidada que deseas eliminar, añádela al tracker en la pestaña "Opt-Out".',
      },
      {
        label: 'Generar Carta RGPD Art. 17',
        instruction: 'Rellena el generador con tu nombre, DNI/NIE y el nombre del servicio. Pulsa "Generar" y luego "Descargar .txt".',
        tip: 'Envía este documento al Delegado de Protección de Datos (DPO) del servicio. La ley les obliga a responder en 30 días.',
      },
    ],
  },
  {
    id: 'hygiene-hardening',
    title: 'Blindaje en 7 Controles Críticos',
    subtitle: 'Higiene digital integral para desarrolladores',
    module: 'HIGIENE TÁCTICA',
    overview: 'Los 7 controles fundamentales que todo desarrollador y vibecoder debe tener activos para ser inmune al 99% de ciberataques comunes.',
    icon: ShieldCheck,
    steps: [
      {
        label: 'Control 1 & 2: 2FA Hardware + Gestor de Claves',
        instruction: 'Usa YubiKey o apps TOTP (Aegis/Ente), desactiva SMS. Gestiona contraseñas con Bitwarden y claves maestras >20 caracteres.',
      },
      {
        label: 'Control 3 & 4: Passkeys + DNS DoH',
        instruction: 'Activa Passkeys (TouchID/FaceID) en GitHub y Google. Configura DNS cifrado DoH en tu router o navegador (1.1.1.1 o 9.9.9.9).',
      },
      {
        label: 'Control 5, 6 & 7: Relay de Correo, Cifrado y OAuth',
        instruction: 'Oculta tu correo con SimpleLogin/Firefox Relay. Activa FileVault/BitLocker en tus discos. Revisa y revoca apps OAuth trimestralmente.',
      },
    ],
  },
  {
    id: 'jaguar-automation',
    title: 'Automatización con Jaguar Operator',
    subtitle: 'Vigilancia autónoma y alertas por voz',
    module: 'OPERADOR AUTÓNOMO',
    overview: 'Configura el agente Jaguar Operator para ejecutar auditorías programadas nocturnas e interrumpirte por voz en caso de emergencia.',
    icon: Terminal,
    steps: [
      {
        label: 'Programación de Barridos Cron',
        instruction: 'Jaguar Operator ejecuta una llamada diaria a POST /api/audit-web con tu lista de dominios de producción.',
      },
      {
        label: 'Umbrales Críticos de Interrupción',
        instruction: 'Si un certificado TLS va a vencer en menos de 15 días o el score cae bajo 70, Jaguar activa la síntesis de voz Edge-TTS.',
        tip: 'Voz táctica: "Daniel, atención: el certificado de tu aplicación expira en 12 días."',
      },
    ],
  },
]

/* ════════════════════════════════════════════════════════════════
   DATOS ESTÁTICOS: GUÍAS OFICIALES DE REVOCACIÓN OAUTH
   ════════════════════════════════════════════════════════════════ */
interface RevocationGuide {
  provider: string
  emoji: string
  directUrl: string
  steps: string[]
}

const REVOCATION_GUIDES: RevocationGuide[] = [
  {
    provider: 'Google Account',
    emoji: '🔵',
    directUrl: 'https://myaccount.google.com/permissions',
    steps: [
      'Ingresa en myaccount.google.com/permissions con tu cuenta principal.',
      'Revisa la lista de "Apps de terceros con acceso a la cuenta".',
      'Haz clic en cualquier app que no uses o tenga permisos excesivos (ej. Drive o Gmail).',
      'Presiona "Eliminar conexiones" o "Quitar acceso".',
      'Visita myaccount.google.com/device-activity para cerrar sesiones en dispositivos antiguos.',
    ],
  },
  {
    provider: 'GitHub Developer & OAuth',
    emoji: '🐙',
    directUrl: 'https://github.com/settings/applications',
    steps: [
      'Dirígete a Settings -> Applications -> "Authorized OAuth Apps".',
      'Pulsa "Revoke" en aplicaciones web obsoletas o herramientas de prueba.',
      'Accede a github.com/settings/tokens y revoca Personal Access Tokens (PATs) no utilizados.',
      'Revisa github.com/settings/keys para borrar claves SSH de ordenadores que ya no tienes.',
      'Ve a github.com/settings/sessions y revoca sesiones remotas inactivas.',
    ],
  },
  {
    provider: 'Apple ID & Ocultar Correo',
    emoji: '🍎',
    directUrl: 'https://appleid.apple.com/account/manage',
    steps: [
      'En tu Mac/iPhone: Ajustes -> [Tu Nombre] -> Inicio de sesión y seguridad.',
      'O en la web: appleid.apple.com -> Inicio de sesión con Apple.',
      'Selecciona el servicio y pulsa "Dejar de usar el ID de Apple".',
      'Si utilizaste "Ocultar mi correo", la dirección proxy se desactivará de inmediato.',
    ],
  },
  {
    provider: 'Meta (Facebook / Instagram)',
    emoji: '🔷',
    directUrl: 'https://www.facebook.com/settings?tab=applications',
    steps: [
      'Entra a Configuración y privacidad -> Configuración -> Apps y sitios web.',
      'Marca las aplicaciones que ya no utilizas y presiona "Eliminar".',
      'Visita el Centro de Cuentas -> Contraseña y seguridad -> Dónde has iniciado sesión.',
      'Cierra sesión en todos los navegadores o teléfonos antiguos.',
    ],
  },
  {
    provider: 'Data Brokers & Google Search (Opt-Out)',
    emoji: '🌐',
    directUrl: 'https://myactivity.google.com/results-about-you',
    steps: [
      'Usa "Resultados sobre ti" de Google para solicitar la retirada de teléfonos y domicilios personales.',
      'Inscríbete en la Lista Robinson (España: listarobinson.es) para bloquear llamadas comerciales.',
      'Configura la exclusión de cookies publicitarias en youronlinechoices.eu.',
    ],
  },
]
