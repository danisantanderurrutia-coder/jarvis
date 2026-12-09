/**
 * SentinelLandingTab — Cuartel General & Landing Interactivo de SENTINEL.
 * Presenta la Política de Sentinel y sus 5 Títulos (Roles) mediante un Avatar Biocibernético
 * que cambia de sombrero, visor, insignia y skin cromática en tiempo real, permitiendo además
 * entregar un sitio web (PC, GitHub o URL) directamente para su inspección integral.
 */
import { useState } from 'react'
import {
  Shield, Scale, Eye, Rocket, Fingerprint, ArrowRight, Globe,
  FolderGit2, GitBranch, CheckCircle2, Sparkles, Lock, FileText, Code2, Cpu,
} from 'lucide-react'
import type { SiteProfile, SentinelRoleKey } from './api'

export type AvatarPersonaId = 'ciso' | 'dpo_legal' | 'ux_a11y' | 'growth_seo' | 'infra_sre' | 'ghost_osint'

interface PersonaSpec {
  id: AvatarPersonaId
  code: string
  hatName: string
  roleTitle: string
  subtitle: string
  hallmarkSkillBadge: string
  hallmarkGateNote: string
  skillChips: string[]
  accentHex: string
  secondaryHex: string
  badgeBg: string
  borderTone: string
  policyQuote: string
  checksIncluded: string[]
  primaryActionLabel: string
  targetTab: 'fleet' | 'audit' | 'footprint' | 'hygiene' | 'optout'
  fleetRoleFilter?: SentinelRoleKey
  secondaryAction?: {
    label: string
    tab: 'fleet' | 'audit' | 'footprint' | 'hygiene' | 'optout' | 'intel' | 'operator'
  }
  icon: typeof Shield
}

const PERSONAS: PersonaSpec[] = [
  {
    id: 'ciso',
    code: 'ROL 01 // CISO',
    hatName: 'Casco Táctico Blindado & Visor Hex',
    roleTitle: 'SENTINEL // CISO',
    subtitle: 'Oficial de Ciberseguridad, Cabeceras OWASP & Secretos',
    hallmarkSkillBadge: 'GATE: FLOOR + REFLEX',
    hallmarkGateNote: 'Bloquea en Floor cualquier fuga de .env/API key o HTTP plano; marca como Reflex embeds externos sin sandbox.',
    skillChips: ['Floor: Secretos & TLS', 'OWASP CSP/HSTS', 'Embeds #9'],
    accentHex: '#22d3ee',
    secondaryHex: '#0ea5e9',
    badgeBg: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40',
    borderTone: 'border-cyan-500/40 shadow-[0_0_30px_rgba(34,211,238,0.14)]',
    policyQuote:
      '«Ninguna web sale a producción exponiendo API keys, sin cifrado TLS estricto, sin políticas CSP contra inyección ni iframes de terceros descontrolados.»',
    checksIncluded: [
      'Gate FLOOR: Escáner estático de secretos, tokens y archivos .env no ignorados en código',
      'Gate FLOOR: Cabeceras HTTP OWASP (HSTS, CSP, X-Frame-Options, nosniff) y flags de Cookies',
      'Validez de certificados SSL/TLS (días para expiración) y DNS (SPF / DMARC)',
      'Gate REFLEX (#9): Auditoría de Third-Party Embeds (iframes de YouTube/Maps que filtran IP)',
      'Generador de parches listos a 1 clic para Nginx, Express, Apache y DNS',
    ],
    primaryActionLabel: 'Inspeccionar mis Webs como CISO',
    targetTab: 'fleet',
    fleetRoleFilter: 'ciso',
    secondaryAction: { label: 'Generador de Parches URL', tab: 'audit' },
    icon: Shield,
  },
  {
    id: 'dpo_legal',
    code: 'ROL 02 // DPO & LEGAL',
    hatName: 'Birrete de Magistrado Digital & Monóculo RGPD',
    roleTitle: 'SENTINEL // DPO & LEGAL',
    subtitle: 'Delegado de Privacidad, Cumplimiento Normativo & Confianza',
    hallmarkSkillBadge: 'GATE: FLOOR RGPD + INTEGRIDAD',
    hallmarkGateNote: 'Cruza sensores de Analytics/Clarity con consentimiento previo obligatorio y caza placeholders/claims falsos.',
    skillChips: ['Floor: RGPD Opt-In', '18 Reglas Legales', 'Zero Placeholders'],
    accentHex: '#a78bfa',
    secondaryHex: '#6366f1',
    badgeBg: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/40',
    borderTone: 'border-indigo-500/40 shadow-[0_0_30px_rgba(167,139,250,0.14)]',
    policyQuote:
      '«Si conectas Analytics, Clarity o Meta Pixel, pides consentimiento primero. Reglas claras, formularios honestos con solo los datos necesarios y cero promesas falsas.»',
    checksIncluded: [
      '#1 Política de Privacidad, #2 Términos y Condiciones, #3 Política de Cookies y #5 Reembolsos',
      'Gate FLOOR (#4/#8): Banner de Consentimiento cruzado automáticamente con GA4, Clarity y Pixel',
      '#6 Casilla de consentimiento en formularios y #7 Minimización (solo datos necesarios)',
      '#16 Datos del negocio (Impressum / Aviso Legal) y #18 Marco legal local aplicable',
      '#14 Sin reseñas falsas, #15 Sin claims sin respaldo y #17 Copyright de imágenes',
    ],
    primaryActionLabel: 'Auditar Cumplimiento Legal Web',
    targetTab: 'fleet',
    fleetRoleFilter: 'dpo_legal',
    secondaryAction: { label: 'Generador Legal Cartas RGPD', tab: 'optout' },
    icon: Scale,
  },
  {
    id: 'ux_a11y',
    code: 'ROL 03 // UX & A11Y + ANTI-SLOP',
    hatName: 'Boina de Arquitecto Hallmark & Lentes WCAG',
    roleTitle: 'SENTINEL // UX, A11Y & ANTI-SLOP',
    subtitle: 'Accesibilidad WCAG, Teclado, Formularios + Linter Anti-Slop (Hallmark)',
    hallmarkSkillBadge: 'SKILL: HALLMARK ANTI-SLOP',
    hallmarkGateNote: 'Aplica las reglas de nutlope/hallmark: caza gradientes cliché IA, fuentes por defecto, transition-all, lorem ipsum y fallos de teclado.',
    skillChips: ['Hallmark Anti-Slop', 'Floor: Reduced Motion', 'Test Formularios'],
    accentHex: '#34d399',
    secondaryHex: '#10b981',
    badgeBg: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
    borderTone: 'border-emerald-500/40 shadow-[0_0_30px_rgba(52,211,153,0.14)]',
    policyQuote:
      '«Cero diseño genérico de IA ("AI Slop") ni webs rotas: responde en móvil, respeta prefers-reduced-motion, se recorre con Tab y sus botones y formularios funcionan de verdad.»',
    checksIncluded: [
      'Hallmark Anti-Slop (Reflex): Caza gradientes púrpura-azul cliché, abuso de transition-all, Inter genérica, eyebrows repetidos y lorem ipsum',
      'Hallmark FLOOR: Exige @media (prefers-reduced-motion) si hay animaciones, <html lang> y viewport móvil',
      '#10 Textos alternativos (alt-text), #11 Contraste WCAG AA y #12 Navegación por teclado (:focus-visible)',
      '#13 Botones y CTAs claros (sin botones mudos ni enlaces vagos tipo «Click aquí»)',
      'Testeo técnico y asistido de Formularios (verifica action/handler real vs. formularios muertos)',
    ],
    primaryActionLabel: 'Auditar Anti-Slop, UX & Formularios',
    targetTab: 'fleet',
    fleetRoleFilter: 'ux_a11y',
    secondaryAction: { label: 'Manual Hallmark en Academia', tab: 'intel' },
    icon: Eye,
  },
  {
    id: 'growth_seo',
    code: 'ROL 04 // GROWTH & SEO',
    hatName: 'Gorra Táctica Googlebot & Visor DOM --render',
    roleTitle: 'SENTINEL // GROWTH & SEO',
    subtitle: 'Indexación Google, Search Console, Clarity, Pixel & DOM Renderizado',
    hallmarkSkillBadge: 'SKILL: DOM --RENDER CHROME',
    hallmarkGateNote: 'Combina el motor local Chrome Headless (--dump-dom) para inspeccionar SPAs de React ya hidratadas con robots, sitemap y sensores.',
    skillChips: ['Chrome DOM --render', 'GSC & Sitemap', 'GA4 · Clarity · Pixel'],
    accentHex: '#fbbf24',
    secondaryHex: '#f59e0b',
    badgeBg: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
    borderTone: 'border-amber-500/40 shadow-[0_0_30px_rgba(251,191,36,0.14)]',
    policyQuote:
      '«Construir una joya web y dejarla bloqueada en robots.txt o sin Search Console es apagar el faro. Audita el DOM real renderizado, envía sitemap y mide con mapas de calor.»',
    checksIncluded: [
      'Gate FLOOR anti-bloqueo: que robots.txt NO bloquee a Googlebot ni exista meta noindex',
      'Inspección de DOM Renderizado (--render Chrome local) para evaluar SPAs React/Three.js hidratadas',
      'Presencia de /sitemap.xml + Títulos <title>, Metadescripciones, Canonical y OpenGraph',
      'Google Search Console (verificación + indexación clave), GA4, Microsoft Clarity y Meta Pixel',
      'Control de peso de imágenes/assets (>2.5 MB) para proteger velocidad y Core Web Vitals',
    ],
    primaryActionLabel: 'Verificar Indexación, DOM & Sensores',
    targetTab: 'fleet',
    fleetRoleFilter: 'growth_seo',
    secondaryAction: { label: 'Ver Operador Cron', tab: 'operator' },
    icon: Rocket,
  },
  {
    id: 'infra_sre',
    code: 'ROL 05 // INFRA & SRE',
    hatName: 'Casco de Arquitecto SRE & Visor de Latencia',
    roleTitle: 'SENTINEL // INFRA & SRE',
    subtitle: 'Backend Hardening, Auth Real, RLS, Rate Limits, Redis, Colas & Load Tests',
    hallmarkSkillBadge: 'SDLC // PRODUCTION READINESS',
    hallmarkGateNote: 'Lleva tus apps más allá del vibecoding: exige Auth real, Row Level Security, Rate Limits en IA, caché Redis, colas y Smoke/Load Tests.',
    skillChips: ['Floor: Auth + RLS', 'Rate Limit + IA', 'Mini-Runner k6'],
    accentHex: '#2dd4bf',
    secondaryHex: '#0d9488',
    badgeBg: 'bg-teal-500/15 text-teal-300 border-teal-500/40',
    borderTone: 'border-teal-500/40 shadow-[0_0_30px_rgba(45,212,191,0.16)]',
    policyQuote:
      '«Que funcione en localhost no significa que esté lista para producción: Auth real (Clerk/Firebase), RLS en base de datos, Rate Limits en endpoints de IA, Redis, colas asíncronas y pruebas de carga.»',
    checksIncluded: [
      'Gate FLOOR: Proveedor Auth real (Clerk / Firebase / Supabase Auth) y Row Level Security (RLS) en DB',
      'Gate FLOOR: Rate Limiting en login/registro/IA + escaneo de secretos en bundles dist/ y npm audit',
      'Validación de inputs (Zod/Pydantic), firma de webhooks y cabeceras Cache-Control / RateLimit en vivo',
      'Arquitectura escalable: caché Redis para consultas repetidas y colas asíncronas (BullMQ/Celery/Inngest)',
      'Mini-Runner integrado: ráfaga HTTP concurrente con latencia p50/p95, detección 429 y script k6 pre-lanzamiento',
    ],
    primaryActionLabel: 'Auditar Infra, SDLC & Smoke Runner',
    targetTab: 'fleet',
    fleetRoleFilter: 'infra_sre',
    secondaryAction: { label: 'Guía SDLC en Academia', tab: 'intel' },
    icon: Cpu,
  },
  {
    id: 'ghost_osint',
    code: 'ROL 06 // GHOST PRIVACY',
    hatName: 'Fedora Cyber-Noir & Antifaz Zero-Knowledge',
    roleTitle: 'SENTINEL // GHOST OSINT',
    subtitle: 'Huella Digital Personal, Brechas HIBP k-Anonymity & Blindaje',
    hallmarkSkillBadge: 'SKILL: ZERO-KNOWLEDGE',
    hallmarkGateNote: 'Protege la identidad del creador: SHA-1 local en navegador, OSINT en 6 redes y borrado legal bajo Art. 17 RGPD.',
    skillChips: ['SHA-1 k-Anonymity', 'OSINT 6 Redes', 'Cartas RGPD Art. 17'],
    accentHex: '#fb7185',
    secondaryHex: '#e11d48',
    badgeBg: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
    borderTone: 'border-rose-500/40 shadow-[0_0_30px_rgba(251,113,133,0.14)]',
    policyQuote:
      '«Además de tus webs, Sentinel protege al creador: vigila dónde aparece tu alias, comprueba contraseñas filtradas sin enviarlas por red y ejecuta bajas legales.»',
    checksIncluded: [
      'Rastreo OSINT de tu alias en GitHub, X/Twitter, Reddit, DockerHub, GitLab y Dev.to',
      'Comprobador privado de contraseñas filtradas (SHA-1 local con k-Anonymity de HaveIBeenPwned)',
      'Checklist persistente de los 7 Controles de Higiene Digital Personal (2FA físico, Passkeys, DoH)',
      'Opt-Out Tracker de cuentas antiguas pendientes de eliminación definitiva',
      'Protocolos paso a paso de revocación OAuth (Google, GitHub, Apple, Meta y Data Brokers)',
    ],
    primaryActionLabel: 'Abrir Radar de Huella & Contraseñas',
    targetTab: 'footprint',
    secondaryAction: { label: 'Checklist 7 Controles', tab: 'hygiene' },
    icon: Fingerprint,
  },
]

/* ════════════════════════════════════════════════════════════════
   SVG Avatar Biocibernético con Cambio de Sombrero, Skin e Insignia
   ════════════════════════════════════════════════════════════════ */
function SentinelMorphAvatar({ persona }: { persona: PersonaSpec }) {
  const c1 = persona.accentHex
  const c2 = persona.secondaryHex

  return (
    <div className="relative flex flex-col items-center justify-center select-none">
      {/* Resplandor dinámico de fondo según la skin activa */}
      <div
        className="absolute w-52 h-52 rounded-full blur-3xl opacity-25 transition-all duration-500 pointer-events-none"
        style={{ background: `radial-gradient(circle, ${c1}, transparent 70%)` }}
      />

      <svg
        viewBox="0 0 260 260"
        className="w-56 h-56 relative z-10 drop-shadow-[0_12px_25px_rgba(0,0,0,0.65)] transition-transform duration-300"
        role="img"
        aria-label={`Avatar de ${persona.roleTitle} usando ${persona.hatName}`}
      >
        <defs>
          <linearGradient id={`armor-${persona.id}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#1e293b" />
            <stop offset="100%" stopColor="#090d16" />
          </linearGradient>
          <linearGradient id={`glow-${persona.id}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={c1} />
            <stop offset="100%" stopColor={c2} />
          </linearGradient>
        </defs>

        {/* Anillo táctico orbital */}
        <circle
          cx="130"
          cy="136"
          r="106"
          fill="none"
          stroke={c1}
          strokeOpacity="0.22"
          strokeWidth="1.5"
          strokeDasharray="6 6"
        />
        <circle
          cx="130"
          cy="136"
          r="96"
          fill="none"
          stroke={c2}
          strokeOpacity="0.12"
          strokeWidth="1"
        />

        {/* Hombreras & Torso Biocibernético Sentinel */}
        <path
          d="M52 228 C54 186, 84 172, 130 172 C176 172, 206 186, 208 228 Z"
          fill={`url(#armor-${persona.id})`}
          stroke={c1}
          strokeWidth="2"
        />
        {/* Placas de hombrera */}
        <path d="M46 212 L76 182 L88 198 L58 226 Z" fill="#0f172a" stroke={c1} strokeWidth="1.5" />
        <path d="M214 212 L184 182 L172 198 L202 226 Z" fill="#0f172a" stroke={c1} strokeWidth="1.5" />

        {/* Núcleo Reactor del Pecho (Cambia de emblema/color con la política activa) */}
        <polygon
          points="130,184 146,196 140,216 120,216 114,196"
          fill="#090d16"
          stroke={c1}
          strokeWidth="2"
        />
        <circle cx="130" cy="201" r="6" fill={c1} opacity="0.9" />

        {/* Cuello cibernético */}
        <rect x="114" y="152" width="32" height="24" rx="6" fill="#0f172a" stroke={c1} strokeOpacity="0.5" />

        {/* Cabeza / Máscara Biocibernética Jaguar-Sentinel */}
        <path
          d="M88 102 C88 78, 172 78, 172 102 L168 144 C166 158, 148 166, 130 166 C112 166, 94 158, 92 144 Z"
          fill="#111827"
          stroke={c1}
          strokeWidth="2.2"
        />
        {/* Líneas faciales Jaguar */}
        <path d="M98 136 L114 148 M162 136 L146 148" stroke={c1} strokeOpacity="0.55" strokeWidth="1.5" />
        <path d="M118 154 L142 154" stroke={c1} strokeOpacity="0.8" strokeWidth="2" strokeLinecap="round" />

        {/* Ojos / Visor base */}
        {persona.id === 'ciso' && (
          <g>
            {/* Visor HUD Hexadecimal CISO */}
            <rect
              x="93"
              y="108"
              width="74"
              height="22"
              rx="6"
              fill="#083344"
              stroke={c1}
              strokeWidth="2"
            />
            <line x1="100" y1="119" x2="124" y2="119" stroke={c1} strokeWidth="3" strokeLinecap="round" />
            <line x1="136" y1="119" x2="160" y2="119" stroke={c1} strokeWidth="3" strokeLinecap="round" />
          </g>
        )}

        {persona.id === 'dpo_legal' && (
          <g>
            {/* Ojos + Monóculo dorado/índigo de Magistrado DPO */}
            <ellipse cx="112" cy="119" rx="9" ry="5" fill={c1} />
            <circle cx="147" cy="119" r="12" fill="#1e1b4b" stroke="#fbbf24" strokeWidth="2.2" />
            <circle cx="147" cy="119" r="5" fill={c1} />
            <line x1="159" y1="122" x2="166" y2="148" stroke="#fbbf24" strokeWidth="1.5" strokeDasharray="2 2" />
          </g>
        )}

        {persona.id === 'ux_a11y' && (
          <g>
            {/* Gafas de precisión cromática WCAG (Doble lente esmeralda/cian) */}
            <rect x="95" y="109" width="30" height="20" rx="6" fill="#064e3b" stroke={c1} strokeWidth="2.2" />
            <rect x="135" y="109" width="30" height="20" rx="6" fill="#0f766e" stroke="#22d3ee" strokeWidth="2.2" />
            <line x1="125" y1="119" x2="135" y2="119" stroke="#ffffff" strokeWidth="2" />
            <circle cx="110" cy="119" r="4" fill="#a7f3d0" />
            <circle cx="150" cy="119" r="4" fill="#bae6fd" />
          </g>
        )}

        {persona.id === 'growth_seo' && (
          <g>
            {/* Visor de Mapa de Calor / Radar Search Console */}
            <path
              d="M94 112 L166 112 L162 129 L98 129 Z"
              fill="#451a03"
              stroke={c1}
              strokeWidth="2"
            />
            <circle cx="113" cy="120" r="5" fill="#fbbf24" />
            <circle cx="147" cy="120" r="6" fill="#ef4444" opacity="0.85" />
            <circle cx="147" cy="120" r="2.5" fill="#fef08a" />
          </g>
        )}

        {persona.id === 'infra_sre' && (
          <g>
            {/* Visor telemétrico de latencia p95 / carga SRE */}
            <rect x="92" y="109" width="76" height="20" rx="5" fill="#042f2e" stroke={c1} strokeWidth="2" />
            <polyline
              points="98,122 108,122 114,113 121,125 129,115 137,121 162,121"
              fill="none"
              stroke="#5eead4"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        )}

        {persona.id === 'ghost_osint' && (
          <g>
            {/* Antifaz Sigiloso Cyber-Noir k-Anonymity */}
            <path
              d="M90 110 Q130 102 170 110 L166 130 Q130 124 94 130 Z"
              fill="#090d16"
              stroke={c1}
              strokeWidth="2"
            />
            <polygon points="104,118 120,115 118,123" fill={c1} />
            <polygon points="156,118 140,115 142,123" fill={c1} />
          </g>
        )}

        {/* ════════ SOMBREROS / CASCOS INTERCAMBIABLES (SKINS) ════════ */}

        {/* SKIN 1: CISO — Casco Táctico Blindado + Cresta Criptográfica */}
        {persona.id === 'ciso' && (
          <g>
            <path
              d="M80 100 C80 62, 180 62, 180 100 L172 104 L88 104 Z"
              fill="#0f172a"
              stroke={c1}
              strokeWidth="2.5"
            />
            <polygon points="130,46 140,74 120,74" fill={c1} />
            {/* Orejeras tácticas */}
            <rect x="78" y="98" width="10" height="28" rx="4" fill="#1e293b" stroke={c1} strokeWidth="1.5" />
            <rect x="172" y="98" width="10" height="28" rx="4" fill="#1e293b" stroke={c1} strokeWidth="1.5" />
            {/* Insignia flotante: Escudo OWASP */}
            <g transform="translate(188, 146)">
              <path
                d="M20 4 L36 10 L36 24 C36 35 28 43 20 47 C12 43 4 35 4 24 L4 10 Z"
                fill="#083344"
                stroke={c1}
                strokeWidth="2"
              />
              <path d="M14 25 L18 29 L27 19" fill="none" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" />
            </g>
          </g>
        )}

        {/* SKIN 2: DPO & LEGAL — Birrete de Magistrado Digital + Borla Dorada */}
        {persona.id === 'dpo_legal' && (
          <g>
            {/* Base del birrete */}
            <path d="M92 92 L168 92 L164 74 L96 74 Z" fill="#1e1b4b" stroke={c1} strokeWidth="2" />
            {/* Tablero superior romboidal */}
            <polygon points="130,44 196,66 130,86 64,66" fill="#0f172a" stroke={c1} strokeWidth="2.4" />
            {/* Botón central y borla dorada RGPD */}
            <circle cx="130" cy="65" r="4" fill="#fbbf24" />
            <path d="M130 65 L176 74 L176 98" fill="none" stroke="#fbbf24" strokeWidth="2.2" />
            <circle cx="176" cy="101" r="4" fill="#fbbf24" />
            {/* Insignia flotante: Balanza Legal */}
            <g transform="translate(186, 146)">
              <circle cx="22" cy="24" r="20" fill="#1e1b4b" stroke={c1} strokeWidth="2" />
              <line x1="22" y1="11" x2="22" y2="35" stroke="#fbbf24" strokeWidth="2" />
              <line x1="11" y1="17" x2="33" y2="17" stroke="#fbbf24" strokeWidth="2" />
              <polygon points="11,17 7,26 15,26" fill={c1} />
              <polygon points="33,17 29,26 37,26" fill={c1} />
            </g>
          </g>
        )}

        {/* SKIN 3: UX & A11Y — Boina de Arquitecto Creativo + Insignia Tecla TAB */}
        {persona.id === 'ux_a11y' && (
          <g>
            {/* Boina asimétrica de diseñador/arquitecto */}
            <path
              d="M82 92 C76 62, 128 46, 178 68 C186 72, 182 88, 168 92 Z"
              fill="#064e3b"
              stroke={c1}
              strokeWidth="2.4"
            />
            <line x1="130" y1="54" x2="134" y2="45" stroke={c1} strokeWidth="3" strokeLinecap="round" />
            {/* Banda frontal */}
            <rect x="88" y="88" width="84" height="8" rx="3" fill="#090d16" stroke={c1} strokeWidth="1.5" />
            {/* Insignia flotante: Tecla TAB accesible */}
            <g transform="translate(184, 148)">
              <rect x="2" y="6" width="42" height="30" rx="7" fill="#064e3b" stroke={c1} strokeWidth="2" />
              <text x="23" y="25" textAnchor="middle" fill="#ecfdf5" fontSize="11" fontFamily="monospace" fontWeight="bold">
                TAB
              </text>
            </g>
          </g>
        )}

        {/* SKIN 4: GROWTH & SEO — Gorra Táctica con Visera Solar + Antena Satelital Search Console */}
        {persona.id === 'growth_seo' && (
          <g>
            {/* Copa de la gorra */}
            <path
              d="M88 92 C88 58, 172 58, 172 92 Z"
              fill="#451a03"
              stroke={c1}
              strokeWidth="2.3"
            />
            {/* Visera proyectada */}
            <path
              d="M84 92 Q130 82 192 96 Q156 104 88 96 Z"
              fill="#090d16"
              stroke={c1}
              strokeWidth="2"
            />
            {/* Antena satelital de indexación */}
            <line x1="164" y1="68" x2="180" y2="44" stroke={c1} strokeWidth="2.2" />
            <circle cx="182" cy="42" r="4.5" fill={c1} />
            <path d="M188 34 A12 12 0 0 1 194 48" fill="none" stroke={c1} strokeWidth="1.8" />
            {/* Insignia flotante: Cohete / Radar SEO */}
            <g transform="translate(186, 146)">
              <circle cx="22" cy="24" r="20" fill="#451a03" stroke={c1} strokeWidth="2" />
              <polygon points="22,10 30,28 22,24 14,28" fill={c1} />
            </g>
          </g>
        )}

        {/* SKIN 5: INFRA & SRE — Casco de Ingeniero SRE con Antena Dual + Insignia Rack/Pulso */}
        {persona.id === 'infra_sre' && (
          <g>
            {/* Casco protector SRE */}
            <path
              d="M78 98 C78 60, 182 60, 182 98 L174 103 L86 103 Z"
              fill="#042f2e"
              stroke={c1}
              strokeWidth="2.4"
            />
            {/* Banda central cromada de arquitectura */}
            <rect x="122" y="64" width="16" height="36" rx="4" fill="#0f766e" stroke="#99f6e4" strokeWidth="1.5" />
            {/* Visera de ingeniería */}
            <path d="M84 98 Q130 90 176 98 L172 106 Q130 100 88 106 Z" fill="#090d16" stroke={c1} strokeWidth="1.8" />
            {/* Insignia flotante: Rack / Rate Limit Guard */}
            <g transform="translate(186, 146)">
              <rect x="2" y="4" width="40" height="40" rx="9" fill="#042f2e" stroke={c1} strokeWidth="2" />
              <rect x="9" y="12" width="26" height="6" rx="2" fill={c1} />
              <rect x="9" y="21" width="26" height="6" rx="2" fill="#99f6e4" opacity="0.85" />
              <rect x="9" y="30" width="16" height="6" rx="2" fill={c1} />
              <circle cx="32" cy="33" r="3" fill="#fbbf24" />
            </g>
          </g>
        )}

        {/* SKIN 6: GHOST OSINT — Sombrero Fedora Cyber-Noir */}
        {persona.id === 'infra_sre' && (
          <g>
            {/* Visor telemétrico de latencia p95 / carga SRE */}
            <rect x="92" y="109" width="76" height="20" rx="5" fill="#042f2e" stroke={c1} strokeWidth="2" />
            <polyline
              points="98,122 108,122 114,113 121,125 129,115 137,121 162,121"
              fill="none"
              stroke="#5eead4"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        )}

        {persona.id === 'ghost_osint' && (
          <g>
            {/* Copa abollada clásica de Fedora */}
            <path
              d="M96 88 L104 54 Q130 62 156 54 L164 88 Z"
              fill="#1f121d"
              stroke={c1}
              strokeWidth="2.2"
            />
            {/* Cinta carmesí del sombrero */}
            <rect x="97" y="80" width="66" height="7" fill={c1} opacity="0.85" />
            {/* Ala ancha del Fedora */}
            <ellipse cx="130" cy="90" rx="60" ry="9" fill="#090d16" stroke={c1} strokeWidth="2.2" />
            {/* Insignia flotante: Candado k-Anonymity */}
            <g transform="translate(186, 146)">
              <circle cx="22" cy="24" r="20" fill="#3b0a1e" stroke={c1} strokeWidth="2" />
              <rect x="14" y="22" width="16" height="12" rx="3" fill={c1} />
              <path d="M17 22 V17 A5 5 0 0 1 27 17 V22" fill="none" stroke="#ffffff" strokeWidth="2" />
            </g>
          </g>
        )}
      </svg>

      {/* Placa del Sombrero / Skin Activa + Habilidades del Avatar */}
      <div className={`mt-1 px-3 py-1 rounded-full border text-[10px] font-mono font-semibold ${persona.badgeBg}`}>
        🎩 Skin Activa: {persona.hatName}
      </div>
      <div className="flex flex-wrap items-center justify-center gap-1.5 mt-2.5 max-w-[260px]">
        {persona.skillChips.map((chip) => (
          <span
            key={chip}
            className="px-2 py-0.5 rounded-md bg-black/50 border border-white/[0.08] text-[10px] font-mono text-slate-300"
          >
            {chip}
          </span>
        ))}
      </div>
    </div>
  )
}

export function SentinelLandingTab({
  online,
  onNavigate,
  onLaunchSiteAudit,
}: {
  online: boolean | null
  onNavigate: (
    tab: 'fleet' | 'audit' | 'footprint' | 'hygiene' | 'optout' | 'intel' | 'operator',
    roleFilter?: SentinelRoleKey
  ) => void
  onLaunchSiteAudit: (payload: {
    mode: 'url' | 'github' | 'documents'
    value: string
    profile: SiteProfile
    roleFilter?: SentinelRoleKey
  }) => void
}) {
  const [activePersonaId, setActivePersonaId] = useState<AvatarPersonaId>('ciso')
  const [quickUrl, setQuickUrl] = useState('')
  const [quickGithub, setQuickGithub] = useState('')
  const [siteProfile, setSiteProfile] = useState<SiteProfile>('commercial')

  const activePersona = PERSONAS.find((p) => p.id === activePersonaId) || PERSONAS[0]

  return (
    <div className="space-y-6">
      {/* ── 1. HERO INTERACTIVO: AVATAR CAMBIANTE + SELECTOR DE TÍTULOS DE SENTINEL ── */}
      <div
        className={`panel p-6 rounded-2xl border transition-all duration-300 bg-gradient-to-br from-[#0c1220] via-[#0a0f18] to-black ${activePersona.borderTone}`}
      >
        {/* Selector de Sombreros / Títulos arriba */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4 mb-6">
          <div>
            <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-slate-400">
              DOCTRINA MULTIRROL // SELECCIONA EL SOMBRERO DE SENTINEL
            </div>
            <h2 className="text-base sm:text-lg font-bold text-white mt-0.5">
              Un Guardián, Seis Títulos Especializados de Inspección
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {PERSONAS.map((p) => {
              const Icon = p.icon
              const isSelected = p.id === activePersonaId
              return (
                <button
                  key={p.id}
                  onClick={() => setActivePersonaId(p.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-mono transition-all cursor-pointer border ${
                    isSelected
                      ? `${p.badgeBg} font-bold scale-[1.02]`
                      : 'border-white/[0.07] bg-black/40 text-slate-400 hover:text-white hover:border-white/20'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{p.roleTitle.replace('SENTINEL // ', '')}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Cuerpo Central: Avatar a la izquierda + Política & Controles a la derecha */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-4 flex flex-col items-center justify-center py-2">
            <SentinelMorphAvatar persona={activePersona} />
          </div>

          <div className="lg:col-span-8 space-y-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`px-2.5 py-0.5 rounded text-[10px] font-mono font-bold border ${activePersona.badgeBg}`}>
                  {activePersona.code}
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-white/[0.06] text-white border border-white/15">
                  {activePersona.hallmarkSkillBadge}
                </span>
                <span className="text-xs text-slate-400 font-mono">{activePersona.subtitle}</span>
              </div>
              <h3 className="text-xl font-bold text-white tracking-wide">{activePersona.roleTitle}</h3>
              <blockquote className="p-3 rounded-xl bg-white/[0.03] border-l-2 border-white/30 text-xs text-slate-200 italic leading-relaxed">
                {activePersona.policyQuote}
              </blockquote>
              <div className="text-[11px] font-mono text-slate-400 bg-black/40 px-3 py-1.5 rounded-lg border border-white/[0.05]">
                ⚡ <strong className="text-slate-200">Habilidad Hallmark:</strong> {activePersona.hallmarkGateNote}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                Qué verifica Sentinel bajo este título:
              </div>
              <div className="grid grid-cols-1 gap-1.5">
                {activePersona.checksIncluded.map((item, i) => (
                  <div
                    key={i}
                    className="flex items-start gap-2 text-xs text-slate-300 bg-black/35 border border-white/[0.05] px-3 py-2 rounded-lg"
                  >
                    <CheckCircle2
                      className="w-3.5 h-3.5 shrink-0 mt-0.5"
                      style={{ color: activePersona.accentHex }}
                    />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                onClick={() => onNavigate(activePersona.targetTab, activePersona.fleetRoleFilter)}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-slate-950 transition hover:brightness-110"
                style={{ backgroundColor: activePersona.accentHex }}
              >
                <span>{activePersona.primaryActionLabel}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>

              {activePersona.secondaryAction && (
                <button
                  onClick={() => onNavigate(activePersona.secondaryAction!.tab)}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium border border-white/15 bg-white/[0.03] text-slate-200 hover:bg-white/[0.08] transition"
                >
                  <span>{activePersona.secondaryAction.label}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── 2. PASARELA DIRECTA: ENTREGAR UN SITIO WEB A SENTINEL (PC · GITHUB · URL) ── */}
      <div className="panel p-6 rounded-2xl border border-white/[0.09] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-bold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-cyan-400" />
              <span>Entregar Sitio Web a Sentinel (Evaluación Simultánea con los 5 Títulos Web)</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Elige primero la naturaleza de la web para ajustar la vara de medir (ej. no exigir Meta Pixel ni Política de Reembolsos a un museo o tesis).
            </p>
          </div>

          {/* Selector de Perfil del Sitio */}
          <div className="flex items-center gap-1 bg-black/50 p-1 rounded-xl border border-white/[0.08] text-[11px]">
            {(
              [
                ['commercial', '🏢 Comercial / Agencia'],
                ['portfolio', '💼 Portafolio / Personal'],
                ['academic', '🎓 Académico / ONG'],
              ] as const
            ).map(([prof, label]) => (
              <button
                key={prof}
                type="button"
                onClick={() => setSiteProfile(prof)}
                className={`px-2.5 py-1.5 rounded-lg transition font-medium ${
                  siteProfile === prof
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* Vía 1: URL Directa */}
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (!quickUrl.trim()) return
              onLaunchSiteAudit({
                mode: 'url',
                value: quickUrl.trim(),
                profile: siteProfile,
                roleFilter: activePersona.fleetRoleFilter,
              })
            }}
            className="p-4 rounded-xl bg-black/40 border border-white/[0.06] space-y-2.5"
          >
            <div className="text-xs font-semibold text-white flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-cyan-400" />
              <span>1. Como Sitio Web Publicado</span>
            </div>
            <p className="text-[11px] text-slate-400">
              Revisa HTML en vivo, cabeceras, <code className="font-mono">robots.txt</code>, <code className="font-mono">sitemap.xml</code>, Clarity, GA4 y formularios.
            </p>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={quickUrl}
                onChange={(e) => setQuickUrl(e.target.value)}
                placeholder="https://tu-sitio.com"
                className="flex-1 min-w-0 px-2.5 py-1.5 bg-slate-950 border border-white/10 rounded-lg text-xs text-white font-mono focus:outline-none focus:border-cyan-400"
              />
              <button
                type="submit"
                disabled={!quickUrl.trim()}
                className="px-3 py-1.5 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-40 text-white rounded-lg text-xs font-semibold shrink-0"
              >
                Auditar
              </button>
            </div>
          </form>

          {/* Vía 2: Repositorio / Cuenta GitHub */}
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (!quickGithub.trim()) return
              onLaunchSiteAudit({
                mode: 'github',
                value: quickGithub.trim(),
                profile: siteProfile,
                roleFilter: activePersona.fleetRoleFilter,
              })
            }}
            className="p-4 rounded-xl bg-black/40 border border-white/[0.06] space-y-2.5"
          >
            <div className="text-xs font-semibold text-white flex items-center gap-1.5">
              <GitBranch className="w-3.5 h-3.5 text-indigo-400" />
              <span>2. Desde Cuenta / Repo GitHub</span>
            </div>
            <p className="text-[11px] text-slate-400">
              Descubre tus repositorios con GitHub Pages y evalúalos uno por uno o en lote.
            </p>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={quickGithub}
                onChange={(e) => setQuickGithub(e.target.value)}
                placeholder="usuario-github"
                className="flex-1 min-w-0 px-2.5 py-1.5 bg-slate-950 border border-white/10 rounded-lg text-xs text-white font-mono focus:outline-none focus:border-cyan-400"
              />
              <button
                type="submit"
                disabled={!quickGithub.trim()}
                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white rounded-lg text-xs font-semibold shrink-0"
              >
                Listar
              </button>
            </div>
          </form>

          {/* Vía 3: Proyecto en tu PC (~/Documents) */}
          <div className="p-4 rounded-xl bg-black/40 border border-white/[0.06] flex flex-col justify-between space-y-2.5">
            <div className="space-y-1">
              <div className="text-xs font-semibold text-white flex items-center gap-1.5">
                <FolderGit2 className="w-3.5 h-3.5 text-amber-400" />
                <span>3. Proyecto en tu PC (~/Documents)</span>
              </div>
              <p className="text-[11px] text-slate-400">
                {online
                  ? 'Motor local :8765 detectado: escanea código fuente, secretos, imágenes pesadas y HTML local.'
                  : 'Carga un index.html local o importa tus evaluaciones privadas (.json) sin subir nada a la nube.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                onLaunchSiteAudit({
                  mode: 'documents',
                  value: '',
                  profile: siteProfile,
                  roleFilter: activePersona.fleetRoleFilter,
                })
              }
              className="w-full py-1.5 px-3 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-300 text-xs font-semibold transition"
            >
              {online ? 'Escanear Mis Proyectos en ~/Documents' : 'Abrir Inspector Local / Importar .json'}
            </button>
          </div>
        </div>
      </div>

      {/* ── 3. MAPA RÁPIDO DE TODO EL ARSENAL DE SENTINEL (NADA SE PIERDE) ── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
        <button
          onClick={() => onNavigate('audit')}
          className="panel p-4 text-left hover:border-cyan-500/30 transition space-y-1"
        >
          <div className="flex items-center gap-1.5 font-bold text-cyan-300">
            <Code2 className="w-3.5 h-3.5" />
            <span>Parches Vibecoder 1-Clic</span>
          </div>
          <p className="text-[11px] text-slate-400">Snippets listos de Nginx, Express/Helmet, Apache y DNS SPF/DMARC.</p>
        </button>

        <button
          onClick={() => onNavigate('footprint')}
          className="panel p-4 text-left hover:border-rose-500/30 transition space-y-1"
        >
          <div className="flex items-center gap-1.5 font-bold text-rose-300">
            <Lock className="w-3.5 h-3.5" />
            <span>HIBP k-Anonymity & OSINT</span>
          </div>
          <p className="text-[11px] text-slate-400">Verifica claves filtradas con SHA-1 local y rastrea alias en 6 redes.</p>
        </button>

        <button
          onClick={() => onNavigate('hygiene')}
          className="panel p-4 text-left hover:border-emerald-500/30 transition space-y-1"
        >
          <div className="flex items-center gap-1.5 font-bold text-emerald-300">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Higiene Digital (7 Controles)</span>
          </div>
          <p className="text-[11px] text-slate-400">Checklist interactivo de blindaje personal (YubiKey, Passkeys, DoH).</p>
        </button>

        <button
          onClick={() => onNavigate('optout')}
          className="panel p-4 text-left hover:border-indigo-500/30 transition space-y-1"
        >
          <div className="flex items-center gap-1.5 font-bold text-indigo-300">
            <FileText className="w-3.5 h-3.5" />
            <span>Opt-Out & Cartas RGPD</span>
          </div>
          <p className="text-[11px] text-slate-400">Tracker de cuentas a eliminar y generador legal Art. 17 Derecho al Olvido.</p>
        </button>
      </div>
    </div>
  )
}
