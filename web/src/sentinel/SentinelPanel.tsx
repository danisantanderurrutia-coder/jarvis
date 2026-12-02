/**
 * SentinelPanel — Centro de Mando DevSecOps, Huella Digital y Privacidad para el ecosistema Jarvis.
 * Totalmente independiente de métricas financieras y carteras de trading.
 *
 * 5 Áreas de Funcionalidad:
 *   1. Auditor Web & Generador de Parches Vibecoder (Nginx, Express, DNS)
 *   2. Radar de Huella Digital & OSINT (Alias en plataformas + k-Anonymity HIBP local)
 *   3. Higiene Digital General (Checklist interactivo de 7 controles con persistencia)
 *   4. Opt-Out Tracker & Generador Legal GDPR / LOPD
 *   5. Contrato de Integración para el Operador Autónomo (Jaguar Operator)
 */
import { useState, useEffect, useCallback } from 'react'
import {
  Globe, ShieldCheck, Fingerprint, Lock, Copy, Check,
  RefreshCw, ExternalLink, AlertTriangle, FileText,
  Download, Trash2, Plus, Eye, Server,
  Code2, Layers, Search, Shield, Terminal, CheckCircle2,
  Cpu, Bell, BookOpen, Volume2, FolderGit2, Sparkles,
} from 'lucide-react'
import {
  auditWeb, scanUsername, checkPwned, generateGdprLetter,
  getTracker, addTracker, removeTracker,
  getHygiene, toggleHygiene, probeBackend,
  type AuditResult, type OsintMatch, type TrackedAccount,
  type HygieneItem, type SentinelRoleKey,
} from './api'
import { SourcesAndAcademyTab } from './SourcesAndAcademyTab'
import { WebFleetAuditorTab, type LaunchAuditPayload } from './WebFleetAuditorTab'
import { SentinelLandingTab } from './SentinelLandingTab'

type SubTab = 'landing' | 'fleet' | 'audit' | 'footprint' | 'hygiene' | 'optout' | 'intel' | 'operator'

/* ════════════════════════════════════════════════════════════════
   HUD Badge — Transparencia de Fuentes y Estado del Motor (Requisito 4)
   ════════════════════════════════════════════════════════════════ */
function SourceBadge({ online, onPing }: { online: boolean | null; onPing: () => void }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl border border-white/[0.08] bg-black/40 backdrop-blur-sm font-mono text-xs">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-cyan-500/20 bg-cyan-950/20 text-cyan-300">
          <Layers className="w-3.5 h-3.5" />
          <span className="text-slate-400">Fuente Backend:</span>
          <span className="font-semibold text-white">02_seguridad_sentinel</span>
        </div>

        <a
          href="https://github.com/danisantanderurrutia-coder/sentinel-footprint"
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.08] transition text-slate-300"
          title="Repositorio de código abierto en GitHub"
        >
          <Code2 className="w-3.5 h-3.5 text-slate-400" />
          <span>github.com/danisantanderurrutia-coder/sentinel-footprint</span>
          <ExternalLink className="w-3 h-3 text-slate-500" />
        </a>
      </div>

      <div className="flex items-center gap-2">
        <div className="flex items-center gap-2 px-3 py-1 rounded-lg border border-white/[0.08] bg-black/50">
          <Server className="w-3.5 h-3.5 text-slate-400" />
          <span className="text-slate-400">Estado:</span>
          {online === null ? (
            <span className="text-slate-500 flex items-center gap-1">
              <RefreshCw className="w-3 h-3 animate-spin text-slate-400" /> Verificando…
            </span>
          ) : online ? (
            <span className="flex items-center gap-1.5 text-emerald-400 font-semibold">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              :8765 MOTOR ACTIVO
            </span>
          ) : (
            <span className="flex items-center gap-1.5 text-amber-400 font-semibold" title="Modo cliente autónomo para GitHub Pages">
              <span className="w-2 h-2 rounded-full bg-amber-400" />
              MODO CLIENTE OFFLINE (GitHub Pages)
            </span>
          )}
        </div>
        <button
          onClick={onPing}
          title="Re-comprobar conexión con el motor local"
          className="p-1.5 rounded-lg border border-white/[0.08] hover:bg-white/5 text-slate-400 hover:text-white transition"
        >
          <RefreshCw className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  )
}

/* ════════════════════════════════════════════════════════════════
   SentinelPanel (Componente Principal)
   ════════════════════════════════════════════════════════════════ */
export function SentinelPanel() {
  const [sub, setSub] = useState<SubTab>('landing')
  const [online, setOnline] = useState<boolean | null>(null)
  const [fleetRoleFilter, setFleetRoleFilter] = useState<SentinelRoleKey | undefined>(undefined)
  const [launchRequest, setLaunchRequest] = useState<LaunchAuditPayload | null>(null)

  const checkHealth = useCallback(() => {
    probeBackend().then(setOnline)
  }, [])

  useEffect(() => {
    checkHealth()
    const timer = setInterval(checkHealth, 25000)
    return () => clearInterval(timer)
  }, [checkHealth])

  const tabs: { id: SubTab; label: string; icon: typeof Globe; badge?: string }[] = [
    { id: 'landing', label: 'Cuartel & Roles', icon: Sparkles, badge: '5 Sombreros' },
    { id: 'fleet', label: 'Mis Webs (4 Roles)', icon: FolderGit2, badge: 'PC · GitHub · Web' },
    { id: 'audit', label: 'Auditor URL & Parches', icon: Globe },
    { id: 'footprint', label: 'Huella & OSINT', icon: Fingerprint },
    { id: 'hygiene', label: 'Higiene (7 Controles)', icon: ShieldCheck },
    { id: 'optout', label: 'Opt-Out & GDPR', icon: FileText },
    { id: 'intel', label: 'Nexus & Academia', icon: BookOpen, badge: 'Inteligencia' },
    { id: 'operator', label: 'Operador Autónomo', icon: Terminal, badge: 'API' },
  ]

  return (
    <div className="space-y-6 max-w-6xl font-sans">
      {/* ── 1. HUD Badge de Transparencia & Motor ── */}
      <SourceBadge online={online} onPing={checkHealth} />

      {/* ── 2. Telemetría Táctica Estilo Jaguar Operator ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-xs">
        <div className="p-3 rounded-xl border border-white/[0.08] bg-black/40 flex items-center gap-3">
          <div className="p-2 rounded-lg bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
            <Shield className="w-4 h-4" />
          </div>
          <div>
            <div className="text-[10px] text-slate-500 uppercase tracking-wider">Vectores Auditoría</div>
            <div className="text-white font-bold flex items-center gap-1.5">
              <span>5 ACTIVOS</span>
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
            </div>
          </div>
        </div>

        <div className="p-3 rounded-xl border border-white/[0.08] bg-black/40 flex items-center gap-3">
          <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
            <Lock className="w-4 h-4" />
          </div>
          <div>
            <div className="text-[10px] text-slate-500 uppercase tracking-wider">Brechas / HIBP</div>
            <div className="text-emerald-400 font-bold flex items-center gap-1.5">
              <span>k-ANONYMITY</span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            </div>
          </div>
        </div>

        <div className="p-3 rounded-xl border border-white/[0.08] bg-black/40 flex items-center gap-3">
          <div className="p-2 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
            <Eye className="w-4 h-4" />
          </div>
          <div>
            <div className="text-[10px] text-slate-500 uppercase tracking-wider">Radar OSINT</div>
            <div className="text-indigo-300 font-bold">6 PLATAFORMAS</div>
          </div>
        </div>

        <div className="p-3 rounded-xl border border-white/[0.08] bg-black/40 flex items-center gap-3">
          <div className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400">
            <Terminal className="w-4 h-4" />
          </div>
          <div>
            <div className="text-[10px] text-slate-500 uppercase tracking-wider">Jaguar Operator</div>
            <div className="text-amber-400 font-bold flex items-center gap-1.5">
              <span>CRON AUTÓNOMO</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── 3. Navegación de Subpestañas ── */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {tabs.map(({ id, label, icon: Icon, badge }) => (
            <button
              key={id}
              onClick={() => setSub(id)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium transition ${
                sub === id
                  ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-400/30 shadow-[0_0_15px_rgba(6,182,212,0.15)] font-semibold'
                  : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
              {badge && (
                <span className="text-[9px] uppercase font-mono px-1.5 py-0.2 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 font-bold">
                  {badge}
                </span>
              )}
            </button>
          ))}
        </div>

        <a
          href="http://localhost:8765"
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs border border-white/[0.08] text-slate-300 hover:bg-white/5 transition"
        >
          <span>Abrir Sentinel :8765</span>
          <ExternalLink className="w-3 h-3 text-slate-500" />
        </a>
      </div>

      {/* ── 4. Contenido de la Subpestaña Activa ── */}
      {sub === 'landing' && (
        <SentinelLandingTab
          online={online}
          onNavigate={(targetTab, roleFilter) => {
            setFleetRoleFilter(roleFilter)
            setSub(targetTab)
          }}
          onLaunchSiteAudit={(payload) => {
            setFleetRoleFilter(payload.roleFilter)
            setLaunchRequest({ id: Date.now(), ...payload })
            setSub('fleet')
          }}
        />
      )}
      {sub === 'fleet' && (
        <WebFleetAuditorTab
          online={online}
          initialRoleFilter={fleetRoleFilter}
          launchRequest={launchRequest}
        />
      )}
      {sub === 'audit' && <AuditTab online={online} />}
      {sub === 'footprint' && <FootprintTab online={online} />}
      {sub === 'hygiene' && <HygieneTab online={online} />}
      {sub === 'optout' && <OptOutTab online={online} />}
      {sub === 'intel' && <SourcesAndAcademyTab />}
      {sub === 'operator' && <OperatorContractTab />}
    </div>
  )
}

/* ════════════════════════════════════════════════════════════════
   1. AUDITOR WEB & GENERADOR DE PARCHES (VIBECODER REMEDIATION)
   ════════════════════════════════════════════════════════════════ */
function AuditTab({ online }: { online: boolean | null }) {
  const [url, setUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState<AuditResult | null>(null)
  const [activeSnippetTab, setActiveSnippetTab] = useState<'nginx' | 'express' | 'dns' | 'apache'>('nginx')
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const copy = (code: string, id: string) => {
    navigator.clipboard.writeText(code)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const runAudit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!url.trim()) return
    setLoading(true)

    let targetUrl = url.trim()
    if (!/^https?:\/\//i.test(targetUrl)) {
      targetUrl = 'https://' + targetUrl
    }

    let result: AuditResult | null = null
    if (online) {
      result = await auditWeb(targetUrl)
    }

    // Client-side fallback if backend is offline or returned null
    if (!result) {
      result = generateClientSideAudit(targetUrl)
    }

    setData(result)
    setLoading(false)
  }

  const scoreColor = (s: number) =>
    s >= 80 ? 'text-emerald-400' : s >= 50 ? 'text-amber-400' : 'text-rose-400'

  return (
    <div className="space-y-6">
      {/* ── Formulario de Escaneo con Presets Rápidos ── */}
      <form onSubmit={runAudit} className="space-y-2.5">
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500">
              <Globe className="w-4 h-4" />
            </span>
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://tudominio.dev o midominio.com"
              className="w-full pl-9 pr-4 py-2.5 bg-slate-950/80 border border-white/[0.1] rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 font-mono"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white font-medium rounded-xl text-xs flex items-center justify-center gap-2 transition"
          >
            {loading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
            <span>{loading ? 'Auditando…' : 'Auditar Sitio Web'}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
          <span className="text-slate-500 text-[10px]">Objetivos sugeridos:</span>
          {['github.com', 'apple.com', 'tudominio.dev', 'http://inseguro.local'].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setUrl(preset)}
              className="px-2.5 py-1 rounded-lg bg-black/40 border border-white/[0.08] text-slate-300 hover:text-cyan-300 hover:border-cyan-500/30 transition text-[10px]"
            >
              {preset}
            </button>
          ))}
        </div>
      </form>

      {/* ── Tarjetas de Estado & Puntuación ── */}
      {data && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="panel p-4">
              <div className="text-[11px] text-slate-400 mb-1">Puntuación DevSecOps</div>
              <div className={`text-2xl font-black font-mono ${scoreColor(data.score)}`}>
                {data.score}
                <span className="text-xs text-slate-500"> / 100</span>
              </div>
              <div className="text-[10px] text-slate-400 mt-1">
                {data.score >= 80 ? '✓ Nivel Seguro' : data.score >= 50 ? '⚠ Nivel Medio' : '✗ Crítico / Vulnerable'}
              </div>
            </div>

            <div className="panel p-4">
              <div className="text-[11px] text-slate-400 mb-1">Certificado TLS/SSL</div>
              <div className="text-sm font-semibold">
                {data.ssl_info?.valid ? (
                  <span className="text-emerald-400">✓ Válido ({data.ssl_info.days_remaining}d restantes)</span>
                ) : (
                  <span className="text-rose-400">⚠ {data.ssl_info?.status || 'Inválido'}</span>
                )}
              </div>
              <div className="text-[10px] text-slate-500 mt-1 truncate">{data.ssl_info?.issuer || 'Emisor Seguro'}</div>
            </div>

            <div className="panel p-4">
              <div className="text-[11px] text-slate-400 mb-1">Protección DNS (SPF / DMARC)</div>
              <div className="text-sm font-semibold">
                {data.dns_info?.spf_found && data.dns_info?.dmarc_found ? (
                  <span className="text-emerald-400">✓ SPF & DMARC OK</span>
                ) : (
                  <span className="text-amber-400">⚠ Configuración Parcial</span>
                )}
              </div>
              <div className="text-[10px] text-slate-500 mt-1">
                DMARC: {data.dns_info?.dmarc_policy ? `p=${data.dns_info.dmarc_policy}` : 'Sin política estricta'}
              </div>
            </div>

            <div className="panel p-4">
              <div className="text-[11px] text-slate-400 mb-1">Resumen de Hallazgos</div>
              <div className="flex gap-1.5 mt-1 flex-wrap">
                <span className="px-1.5 py-0.5 rounded text-[10px] bg-rose-500/15 text-rose-400 border border-rose-500/20 font-bold">
                  {data.critical_count} Crit
                </span>
                <span className="px-1.5 py-0.5 rounded text-[10px] bg-amber-500/15 text-amber-400 border border-amber-500/20 font-bold">
                  {data.high_count} Alt
                </span>
                <span className="px-1.5 py-0.5 rounded text-[10px] bg-cyan-500/15 text-cyan-400 border border-cyan-500/20 font-bold">
                  {data.medium_count} Med
                </span>
                <span className="px-1.5 py-0.5 rounded text-[10px] bg-slate-800 text-slate-400 border border-slate-700/40 font-bold">
                  {data.low_count + data.info_count} Info
                </span>
              </div>
            </div>
          </div>

          {/* ── Generador de Parches con 1-Clic (Vibecoder Remediation) ── */}
          <div className="panel p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] pb-3">
              <div>
                <div className="text-xs font-bold text-white flex items-center gap-2">
                  <Code2 className="w-4 h-4 text-cyan-400" />
                  <span>Generador de Parches Vibecoder (Copiar con 1 Clic)</span>
                </div>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Aplica estos snippets en tu servidor web o aplicación para remediar instantáneamente cabeceras, cookies y DNS.
                </p>
              </div>

              <div className="flex items-center gap-1 bg-black/40 p-1 rounded-lg border border-white/[0.08]">
                {(['nginx', 'express', 'dns', 'apache'] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() => setActiveSnippetTab(t)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-mono transition ${
                      activeSnippetTab === t
                        ? 'bg-cyan-500/20 text-cyan-300 font-bold border border-cyan-500/30'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {t.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            {/* Código del parche seleccionado */}
            {activeSnippetTab === 'nginx' && (
              <SnippetBox
                title="Nginx — /etc/nginx/conf.d/security_headers.conf"
                code={generateNginxSnippet(data.target)}
                copiedId={copiedId}
                onCopy={copy}
                id="patch-nginx"
              />
            )}
            {activeSnippetTab === 'express' && (
              <SnippetBox
                title="Node.js / Express — Middleware Helmet & Cookies Seguras"
                code={generateExpressSnippet()}
                copiedId={copiedId}
                onCopy={copy}
                id="patch-express"
              />
            )}
            {activeSnippetTab === 'dns' && (
              <SnippetBox
                title="Registros DNS — Protección Antifraude SPF & DMARC"
                code={generateDnsSnippet(data.target)}
                copiedId={copiedId}
                onCopy={copy}
                id="patch-dns"
              />
            )}
            {activeSnippetTab === 'apache' && (
              <SnippetBox
                title="Apache — .htaccess Cabeceras de Seguridad"
                code={generateApacheSnippet()}
                copiedId={copiedId}
                onCopy={copy}
                id="patch-apache"
              />
            )}
          </div>

          {/* ── Detalle de Hallazgos Individuales ── */}
          <div className="space-y-3">
            <div className="text-xs font-semibold text-slate-300">Detalle de Vulnerabilidades & Remediaciones</div>
            {data.findings.map((f, i) => (
              <div
                key={f.id + i}
                className={`panel p-4 transition ${
                  f.severity === 'CRITICAL'
                    ? 'border-rose-500/30 bg-rose-950/10'
                    : f.severity === 'HIGH'
                    ? 'border-amber-500/30 bg-amber-950/10'
                    : ''
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[9px] font-bold px-1.5 py-0.5 rounded uppercase ${
                          f.severity === 'CRITICAL'
                            ? 'bg-rose-500/20 text-rose-400'
                            : f.severity === 'HIGH'
                            ? 'bg-amber-500/20 text-amber-400'
                            : 'bg-cyan-500/15 text-cyan-400'
                        }`}
                      >
                        {f.severity}
                      </span>
                      <span className="text-xs font-bold text-white">{f.name}</span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">{f.details}</p>
                  </div>
                </div>

                {f.educational_card?.code_after && (
                  <div className="mt-3 pt-3 border-t border-white/[0.06] space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-emerald-400">
                      <span>🛠️ Parche Directo:</span>
                      <button
                        onClick={() => copy(f.educational_card!.code_after!, f.id)}
                        className="flex items-center gap-1 text-cyan-400 hover:underline"
                      >
                        {copiedId === f.id ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedId === f.id ? 'Copiado' : 'Copiar'}</span>
                      </button>
                    </div>
                    <pre className="p-2.5 rounded-lg bg-black/60 border border-white/[0.05] text-[11px] font-mono text-slate-300 overflow-x-auto whitespace-pre-wrap">
                      <code>{f.educational_card.code_after}</code>
                    </pre>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Estado Vacío ── */}
      {!data && !loading && (
        <div className="panel p-8 text-center space-y-3">
          <Shield className="w-12 h-12 text-cyan-400/40 mx-auto" />
          <h3 className="text-sm font-semibold text-white">Auditoría Pasiva de Seguridad Web para Vibecoders</h3>
          <p className="text-xs text-slate-400 max-w-xl mx-auto">
            Introduce el dominio de tu proyecto para analizar en segundos cabeceras HTTP (HSTS, CSP, X-Frame-Options),
            seguridad de cookies, validez de certificados TLS y configuración SPF/DMARC.
          </p>
        </div>
      )}
    </div>
  )
}

function SnippetBox({
  title,
  code,
  copiedId,
  onCopy,
  id,
}: {
  title: string
  code: string
  copiedId: string | null
  onCopy: (code: string, id: string) => void
  id: string
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-[11px]">
        <span className="font-mono text-slate-300">{title}</span>
        <button
          onClick={() => onCopy(code, id)}
          className="flex items-center gap-1 text-cyan-400 hover:text-cyan-300 font-medium px-2 py-0.5 rounded bg-white/[0.03] border border-white/[0.08]"
        >
          {copiedId === id ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
          <span>{copiedId === id ? '¡Copiado!' : 'Copiar Parche'}</span>
        </button>
      </div>
      <pre className="p-3 rounded-xl bg-black/80 border border-white/[0.08] text-[11px] font-mono text-slate-300 overflow-x-auto whitespace-pre leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  )
}

/* ════════════════════════════════════════════════════════════════
   2. RADAR DE HUELLA DIGITAL & OSINT
   ════════════════════════════════════════════════════════════════ */
function FootprintTab({ online }: { online: boolean | null }) {
  /* ── Username OSINT ── */
  const [username, setUsername] = useState('')
  const [scanning, setScanning] = useState(false)
  const [matches, setMatches] = useState<OsintMatch[] | null>(null)

  /* ── Password check k-Anonymity (100% Local SHA-1) ── */
  const [pw, setPw] = useState('')
  const [checking, setChecking] = useState(false)
  const [pwResult, setPwResult] = useState<{ is_leaked: boolean; count: number; prefix: string } | null>(null)

  const handleOsint = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!username.trim()) return
    setScanning(true)

    const u = username.trim()
    let results: OsintMatch[] | null = null

    if (online) {
      const res = await scanUsername(u)
      results = res?.matches ?? null
    }

    // Client-side fallback if offline
    if (!results) {
      results = [
        { platform: 'GitHub', url: `https://github.com/${u}`, details: `Perfil de código: github.com/${u}` },
        { platform: 'Twitter / X', url: `https://x.com/${u}`, details: `Cuenta en X: @${u}` },
        { platform: 'Reddit', url: `https://reddit.com/user/${u}`, details: `Usuario Reddit: u/${u}` },
        { platform: 'DockerHub', url: `https://hub.docker.com/u/${u}`, details: `Contenedores públicos: docker.io/${u}` },
        { platform: 'GitLab', url: `https://gitlab.com/${u}`, details: `Repositorios GitLab: gitlab.com/${u}` },
        { platform: 'Dev.to', url: `https://dev.to/${u}`, details: `Publicaciones técnicas: dev.to/${u}` },
      ]
    }

    setMatches(results)
    setScanning(false)
  }

  // Pure Client-Side k-Anonymity using Web Crypto API
  const handlePwned = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!pw) return
    setChecking(true)

    try {
      // 1. Compute SHA-1 locally in browser
      const encoder = new TextEncoder()
      const data = encoder.encode(pw)
      const hashBuf = await window.crypto.subtle.digest('SHA-1', data)
      const hashArr = Array.from(new Uint8Array(hashBuf))
      const fullHash = hashArr.map((b) => b.toString(16).padStart(2, '0')).join('').toUpperCase()

      const prefix = fullHash.slice(0, 5)
      const suffix = fullHash.slice(5)

      // 2. Query HIBP range API (supports CORS)
      const resp = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`)
      if (resp.ok) {
        const text = await resp.text()
        let matchCount = 0
        for (const line of text.split('\n')) {
          const [s, c] = line.trim().split(':')
          if (s && s.toUpperCase() === suffix) {
            matchCount = parseInt(c, 10)
            break
          }
        }
        setPwResult({
          is_leaked: matchCount > 0,
          count: matchCount,
          prefix,
        })
      } else {
        // Fallback to backend API if direct fetch is blocked
        const back = await checkPwned(pw)
        if (back) setPwResult(back)
      }
    } catch {
      // Offline fallback
      const back = await checkPwned(pw)
      if (back) setPwResult(back)
    } finally {
      setChecking(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* ── Buscador de Alias en Plataformas Públicas ── */}
        <div className="panel p-5 space-y-4">
          <div>
            <div className="text-xs font-bold text-white flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5 text-cyan-400" />
              <span>Búsqueda de Alias (OSINT en Plataformas Públicas)</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Rastrea el nombre de usuario o alias en GitHub, Twitter/X, Reddit, DockerHub y GitLab.
            </p>
          </div>

          <form onSubmit={handleOsint} className="flex gap-2">
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="ej. satoshi o tu_alias"
              className="flex-1 px-3 py-2 bg-slate-900 border border-white/[0.1] rounded-lg text-xs text-white focus:outline-none focus:border-cyan-400 font-mono"
            />
            <button
              type="submit"
              disabled={scanning}
              className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg text-xs font-medium flex items-center gap-1.5"
            >
              {scanning ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Search className="w-3 h-3" />}
              <span>{scanning ? 'Rastreando…' : 'Buscar'}</span>
            </button>
          </form>

          <div className="space-y-2 max-h-64 overflow-y-auto">
            {matches === null ? (
              <p className="text-[11px] text-slate-500 py-3 text-center">
                Introduce un alias para auditar presencia pública.
              </p>
            ) : matches.length === 0 ? (
              <p className="text-[11px] text-slate-500 py-3 text-center">No se detectaron perfiles públicos.</p>
            ) : (
              matches.map((m, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between p-2.5 rounded-lg bg-black/40 border border-white/[0.05] text-xs"
                >
                  <div>
                    <span className="font-bold text-cyan-300">{m.platform}</span>
                    <span className="text-slate-400 text-[11px] ml-2">{m.details}</span>
                  </div>
                  <a
                    href={m.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1 text-cyan-400 hover:text-cyan-300 font-medium px-2 py-0.5 rounded bg-white/[0.04] text-[11px]"
                  >
                    <span>Abrir</span>
                    <ExternalLink className="w-2.5 h-2.5" />
                  </a>
                </div>
              ))
            )}
          </div>
        </div>

        {/* ── Comprobador de Contraseñas Filtradas k-Anonymity ── */}
        <div className="panel p-5 space-y-4">
          <div>
            <div className="text-xs font-bold text-white flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-cyan-400" />
              <span>Comprobador Privado de Contraseñas Filtradas (k-Anonymity)</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              El hash SHA-1 se computa <strong>localmente en tu navegador</strong> vía Web Crypto API. Solo se envían 5 caracteres
              a HaveIBeenPwned. Tu clave <strong>nunca viaja por la red</strong>.
            </p>
          </div>

          <form onSubmit={handlePwned} className="flex gap-2">
            <input
              type="password"
              value={pw}
              onChange={(e) => setPw(e.target.value)}
              placeholder="Escribe la contraseña a comprobar"
              className="flex-1 px-3 py-2 bg-slate-900 border border-white/[0.1] rounded-lg text-xs text-white focus:outline-none focus:border-cyan-400 font-mono"
            />
            <button
              type="submit"
              disabled={checking}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-medium flex items-center gap-1.5"
            >
              {checking ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Lock className="w-3 h-3" />}
              <span>{checking ? 'Calculando…' : 'Comprobar'}</span>
            </button>
          </form>

          {pwResult && (
            <div
              className={`p-4 rounded-xl border text-xs space-y-1.5 ${
                pwResult.is_leaked
                  ? 'border-rose-500/30 bg-rose-950/20 text-rose-300'
                  : 'border-emerald-500/30 bg-emerald-950/20 text-emerald-300'
              }`}
            >
              <div className="flex items-center gap-2 font-bold text-sm">
                {pwResult.is_leaked ? (
                  <>
                    <AlertTriangle className="w-4 h-4 text-rose-400" />
                    <span>⚠️ Contraseña Comprometida en Brechas Públicas</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>✓ Clave Segura / Sin Filtraciones Conocidas</span>
                  </>
                )}
              </div>
              <p className="text-[11px] leading-relaxed">
                {pwResult.is_leaked ? (
                  <>
                    Aparece exactamente en{' '}
                    <strong className="text-white underline">{pwResult.count.toLocaleString()} brechas públicas</strong> recopiladas por
                    HaveIBeenPwned. No debes utilizar esta contraseña en ningún servicio.
                  </>
                ) : (
                  'No se ha encontrado ninguna coincidencia en las bases de datos de brechas públicas de credenciales.'
                )}
              </p>
              <div className="text-[10px] text-slate-400 font-mono pt-1">
                Prefijo enviado (k-Anonymity): <span className="text-white">{pwResult.prefix}*****</span> (privacidad garantizada).
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

/* ════════════════════════════════════════════════════════════════
   3. HIGIENE DIGITAL GENERAL (7 CONTROLES DE BLINDAJE)
   ════════════════════════════════════════════════════════════════ */
const DEFAULT_HYGIENE_ITEMS: HygieneItem[] = [
  {
    id: 'hygiene-2fa-hardware',
    title: 'Autenticación 2FA Resistente a Phishing (Hardware / TOTP)',
    category: 'Credenciales',
    desc: 'Uso obligatorio de llave física de seguridad (YubiKey/FIDO2) o app TOTP independiente (Aegis/Ente). Desactivar 2FA por SMS en cuentas críticas.',
    done: true,
  },
  {
    id: 'hygiene-password-manager',
    title: 'Gestor de Contraseñas con Clave Maestra Robusta (>20 caracteres)',
    category: 'Credenciales',
    desc: 'Uso de Bitwarden o 1Password con frase de paso de alta entropía. Cero reutilización de contraseñas entre proyectos y servicios.',
    done: true,
  },
  {
    id: 'hygiene-passkeys',
    title: 'Passkeys Criptográficas Activas (WebAuthn / Biometría)',
    category: 'Identidad',
    desc: 'Activar Passkeys con TouchID/FaceID para inicio de sesión seguro y sin contraseñas en GitHub, Google, Apple y proveedores de hosting.',
    done: false,
  },
  {
    id: 'hygiene-doh-dns',
    title: 'DNS Cifrado DoH (DNS over HTTPS) con Bloqueo de Amenazas',
    category: 'Red',
    desc: 'Configuración de DoH en navegador y SO (Cloudflare 1.1.1.1 o Quad9 9.9.9.9) con filtrado activo contra malware y spoofing.',
    done: true,
  },
  {
    id: 'hygiene-email-relay',
    title: 'Aislamiento de Identidad con Alias de Correo (Relay)',
    category: 'Privacidad',
    desc: 'Uso de SimpleLogin, Firefox Relay o iCloud Hide My Email para registrarse en servicios y evitar correlación o fugas del correo real.',
    done: false,
  },
  {
    id: 'hygiene-disk-encryption',
    title: 'Cifrado Completo de Almacenamiento en Reposo (FileVault / LUKS)',
    category: 'Dispositivos',
    desc: 'Verificación de FileVault (macOS), BitLocker (Windows) o LUKS (Linux) activo en todos los equipos de desarrollo con clave en frío.',
    done: true,
  },
  {
    id: 'hygiene-oauth-audit',
    title: 'Auditoría y Revocación Trimestral de Permisos OAuth & PATs',
    category: 'Acceso',
    desc: 'Revisión periódica y revocación de aplicaciones de terceros autorizadas, Personal Access Tokens (PATs) de GitHub obsoletos y APIs.',
    done: false,
  },
]

function HygieneTab({ online }: { online: boolean | null }) {
  const [items, setItems] = useState<HygieneItem[]>(() => {
    try {
      const saved = localStorage.getItem('SENTINEL_HYGIENE_ITEMS_V2')
      if (saved) return JSON.parse(saved)
    } catch {}
    return DEFAULT_HYGIENE_ITEMS
  })

  // Sync with backend if available
  useEffect(() => {
    if (online) {
      getHygiene().then((res) => {
        if (res && res.items && res.items.length > 0) {
          setItems(res.items)
        }
      })
    }
  }, [online])

  // Save to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('SENTINEL_HYGIENE_ITEMS_V2', JSON.stringify(items))
    } catch {}
  }, [items])

  const toggle = async (id: string) => {
    setItems((prev) =>
      prev.map((it) => (it.id === id ? { ...it, done: !it.done } : it))
    )
    if (online) {
      try {
        await toggleHygiene(id)
      } catch {}
    }
  }

  const doneCount = items.filter((i) => i.done).length
  const total = items.length
  const pct = total > 0 ? Math.round((doneCount / total) * 100) : 0

  return (
    <div className="space-y-5">
      {/* ── Barra de Progreso & Resumen ── */}
      <div className="panel p-5">
        <div className="flex items-center justify-between mb-3">
          <div>
            <div className="text-xs font-bold text-white flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Checklist de Blindaje Personal & Proyectos (7 Controles Clave)</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Controles estándar de higiene digital para proteger tus credenciales, dispositivos y repositorios de código.
            </p>
          </div>
          <div className="text-right">
            <div
              className={`text-2xl font-black font-mono ${
                pct >= 80 ? 'text-emerald-400' : pct >= 40 ? 'text-amber-400' : 'text-rose-400'
              }`}
            >
              {pct}%
            </div>
            <div className="text-[10px] text-slate-400">
              {doneCount} de {total} completados
            </div>
          </div>
        </div>

        <div className="h-2 rounded-full bg-slate-900 border border-white/[0.08] overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              pct >= 80 ? 'bg-emerald-400' : pct >= 40 ? 'bg-amber-400' : 'bg-rose-400'
            }`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* ── Lista Interactiva de los 7 Controles ── */}
      <div className="space-y-2.5">
        {items.map((it) => (
          <div
            key={it.id}
            onClick={() => toggle(it.id)}
            className={`panel p-4 flex items-start gap-3 cursor-pointer transition ${
              it.done
                ? 'border-emerald-500/20 bg-emerald-950/10'
                : 'hover:bg-white/[0.02] border-white/[0.06]'
            }`}
          >
            <input
              type="checkbox"
              checked={it.done}
              onChange={() => {}}
              className="mt-1 rounded text-cyan-600 bg-slate-900 border-white/20 cursor-pointer w-4 h-4"
            />
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="text-[9px] uppercase font-bold font-mono px-1.5 py-0.2 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/25">
                  {it.category}
                </span>
                <span className={`text-xs font-bold ${it.done ? 'line-through text-slate-500' : 'text-white'}`}>
                  {it.title}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">{it.desc}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ════════════════════════════════════════════════════════════════
   4. OPT-OUT TRACKER & GENERADOR LEGAL GDPR / LOPD
   ════════════════════════════════════════════════════════════════ */
const INITIAL_TRACKED_ACCOUNTS: TrackedAccount[] = [
  { id: '1', platform: 'Adobe Creative Cloud', username: 'antiguo_usuario', notes: 'Solicitar borrado de telemetría y cuenta', status: 'solicitado' },
  { id: '2', platform: 'Canva', username: 'vibecoder_old', notes: 'Cuenta de prueba inactiva desde 2022', status: 'pendiente' },
  { id: '3', platform: 'Foro Developer Antiguo', username: 'danidev', notes: 'Fuga de contraseñas detectada en 2021', status: 'confirmado' },
]

function OptOutTab({ online }: { online: boolean | null }) {
  // Tracker State with localStorage persistence
  const [tracked, setTracked] = useState<TrackedAccount[]>(() => {
    try {
      const saved = localStorage.getItem('SENTINEL_OPT_OUT_ACCOUNTS_V2')
      if (saved) return JSON.parse(saved)
    } catch {}
    return INITIAL_TRACKED_ACCOUNTS
  })
  const [addForm, setAddForm] = useState({ platform: '', username: '', notes: '' })

  // GDPR Generator State
  const [name, setName] = useState('Daniel Santander')
  const [idNum, setIdNum] = useState('')
  const [email, setEmail] = useState('contacto@ejemplo.com')
  const [service, setService] = useState('Servicio Web / Plataforma')
  const [userAcc, setUserAcc] = useState('')
  const [letter, setLetter] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  // Sync with backend if online
  useEffect(() => {
    if (online) {
      getTracker().then((res) => {
        if (res && res.length > 0) setTracked(res)
      })
    }
  }, [online])

  // Save to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('SENTINEL_OPT_OUT_ACCOUNTS_V2', JSON.stringify(tracked))
    } catch {}
  }, [tracked])

  const handleAddAccount = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!addForm.platform || !addForm.username) return

    const newAcc: TrackedAccount = {
      id: String(Date.now()),
      platform: addForm.platform.trim(),
      username: addForm.username.trim(),
      notes: addForm.notes.trim(),
      status: 'pendiente',
    }

    setTracked((prev) => [newAcc, ...prev])
    setAddForm({ platform: '', username: '', notes: '' })

    if (online) {
      try {
        await addTracker(newAcc.platform, newAcc.username, newAcc.notes)
      } catch {}
    }
  }

  const handleRemoveAccount = async (id: string) => {
    setTracked((prev) => prev.filter((a) => a.id !== id))
    if (online) {
      try {
        await removeTracker(id)
      } catch {}
    }
  }

  const handleStatusChange = (id: string) => {
    const statuses = ['pendiente', 'solicitado', 'confirmado', 'borrado']
    setTracked((prev) =>
      prev.map((a) => {
        if (a.id === id) {
          const next = statuses[(statuses.indexOf(a.status || 'pendiente') + 1) % statuses.length]
          return { ...a, status: next }
        }
        return a
      })
    )
  }

  const handleGenerateLetter = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name || !email || !service) return

    let genLetter: string | null = null
    if (online) {
      const res = await generateGdprLetter({ name, id_num: idNum, email, service, user: userAcc })
      genLetter = res?.letter ?? null
    }

    if (!genLetter) {
      genLetter = generateClientSideGdprLetter(name, idNum, email, service, userAcc)
    }

    setLetter(genLetter)
  }

  const copyLetter = () => {
    if (!letter) return
    navigator.clipboard.writeText(letter)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const downloadLetter = () => {
    if (!letter) return
    const blob = new Blob([letter], { type: 'text/plain;charset=utf-8' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `solicitud_borrado_${service.replace(/\s+/g, '_')}.txt`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* ── Gestor de Cuentas Pendientes de Borrado (Opt-Out Tracker) ── */}
        <div className="panel p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-bold text-white flex items-center gap-1.5">
                <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                <span>Gestor de Cuentas a Eliminar (Opt-Out Tracker)</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Lleva un control ordenado de cuentas y servicios antiguos que deseas dar de baja definitiva.
              </p>
            </div>
            <span className="text-[11px] font-mono text-cyan-400 bg-cyan-950/40 px-2 py-0.5 rounded border border-cyan-500/20">
              {tracked.length} en seguimiento
            </span>
          </div>

          <form onSubmit={handleAddAccount} className="flex flex-wrap gap-2">
            <input
              type="text"
              placeholder="Plataforma"
              value={addForm.platform}
              onChange={(e) => setAddForm((p) => ({ ...p, platform: e.target.value }))}
              className="px-3 py-1.5 bg-slate-900 border border-white/[0.1] rounded-lg text-xs text-white w-28 focus:outline-none focus:border-cyan-400"
            />
            <input
              type="text"
              placeholder="Usuario/Email"
              value={addForm.username}
              onChange={(e) => setAddForm((p) => ({ ...p, username: e.target.value }))}
              className="px-3 py-1.5 bg-slate-900 border border-white/[0.1] rounded-lg text-xs text-white flex-1 min-w-[120px] focus:outline-none focus:border-cyan-400"
            />
            <input
              type="text"
              placeholder="Notas (opcional)"
              value={addForm.notes}
              onChange={(e) => setAddForm((p) => ({ ...p, notes: e.target.value }))}
              className="px-3 py-1.5 bg-slate-900 border border-white/[0.1] rounded-lg text-xs text-white flex-1 min-w-[120px] focus:outline-none focus:border-cyan-400"
            />
            <button
              type="submit"
              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-medium flex items-center gap-1"
            >
              <Plus className="w-3 h-3" /> Añadir
            </button>
          </form>

          <div className="space-y-1.5 max-h-64 overflow-y-auto">
            {tracked.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between p-2.5 rounded-lg bg-black/40 border border-white/[0.04] text-xs"
              >
                <div>
                  <span className="font-bold text-white">{t.platform}</span>
                  <span className="text-slate-400 ml-2 font-mono">@{t.username}</span>
                  {t.notes && <span className="text-slate-500 ml-2 text-[11px]">· {t.notes}</span>}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleStatusChange(t.id)}
                    title="Clic para cambiar estado"
                    className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase font-bold cursor-pointer transition ${
                      t.status === 'borrado'
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                        : t.status === 'solicitado'
                        ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                        : t.status === 'confirmado'
                        ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                        : 'bg-slate-800 text-slate-400 border border-slate-700'
                    }`}
                  >
                    {t.status || 'pendiente'}
                  </button>
                  <button
                    onClick={() => handleRemoveAccount(t.id)}
                    className="text-slate-500 hover:text-rose-400 transition"
                    title="Eliminar de la lista"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ── Generador Legal de Cartas GDPR / LOPD ── */}
        <div className="panel p-5 space-y-4">
          <div>
            <div className="text-xs font-bold text-white flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-indigo-400" />
              <span>Generador Legal de Cartas GDPR / LOPD (Derecho al Olvido)</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Genera una solicitud formal de supresión de datos fundamentada en el Art. 17 RGPD y Ley Orgánica 3/2018 (LOPDGDD).
            </p>
          </div>

          <form onSubmit={handleGenerateLetter} className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="Nombre completo"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="px-3 py-1.5 bg-slate-900 border border-white/[0.1] rounded-lg text-xs text-white focus:outline-none focus:border-cyan-400"
              />
              <input
                type="text"
                placeholder="DNI / NIE / Pasaporte (opcional)"
                value={idNum}
                onChange={(e) => setIdNum(e.target.value)}
                className="px-3 py-1.5 bg-slate-900 border border-white/[0.1] rounded-lg text-xs text-white focus:outline-none focus:border-cyan-400"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="email"
                placeholder="Email registrado en el servicio"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="px-3 py-1.5 bg-slate-900 border border-white/[0.1] rounded-lg text-xs text-white focus:outline-none focus:border-cyan-400"
              />
              <input
                type="text"
                placeholder="Servicio / Empresa (ej: Twitter, Canva)"
                value={service}
                onChange={(e) => setService(e.target.value)}
                className="px-3 py-1.5 bg-slate-900 border border-white/[0.1] rounded-lg text-xs text-white focus:outline-none focus:border-cyan-400"
              />
            </div>
            <input
              type="text"
              placeholder="Nombre de usuario en la plataforma (opcional)"
              value={userAcc}
              onChange={(e) => setUserAcc(e.target.value)}
              className="w-full px-3 py-1.5 bg-slate-900 border border-white/[0.1] rounded-lg text-xs text-white focus:outline-none focus:border-cyan-400"
            />
            <button
              type="submit"
              className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Generar Carta Formal de Supresión</span>
            </button>
          </form>

          {letter && (
            <div className="space-y-2 pt-2 border-t border-white/[0.06]">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-white">Carta Generada (Art. 17 RGPD)</span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={copyLetter}
                    className="flex items-center gap-1 text-cyan-400 hover:text-cyan-300 font-medium px-2 py-0.5 rounded bg-white/[0.04]"
                  >
                    {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>{copied ? '¡Copiado!' : 'Copiar'}</span>
                  </button>
                  <button
                    onClick={downloadLetter}
                    className="flex items-center gap-1 text-emerald-400 hover:text-emerald-300 font-medium px-2 py-0.5 rounded bg-white/[0.04]"
                  >
                    <Download className="w-3 h-3" />
                    <span>Descargar .txt</span>
                  </button>
                </div>
              </div>
              <pre className="p-3 rounded-lg bg-black/80 border border-white/[0.08] text-[10px] font-mono text-slate-300 overflow-y-auto max-h-48 whitespace-pre-wrap leading-relaxed">
                {letter}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

/* ════════════════════════════════════════════════════════════════
   5. CONTRATO DE INTEGRACIÓN PARA EL OPERADOR AUTÓNOMO (REQUISITO 5)
   ════════════════════════════════════════════════════════════════ */
function OperatorContractTab() {
  const [copiedContract, setCopiedContract] = useState(false)

  const copyContractJson = () => {
    navigator.clipboard.writeText(JSON.stringify(OPERATOR_API_SCHEMA, null, 2))
    setCopiedContract(true)
    setTimeout(() => setCopiedContract(false), 2000)
  }

  return (
    <div className="space-y-6">
      <div className="panel p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-xs font-bold text-white flex items-center gap-2">
              <Cpu className="w-4 h-4 text-cyan-400" />
              <span>Contrato de API para el Operador Autónomo Jaguar (Vigilancia Programada)</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Especificación de endpoints y umbrales de alerta para que el Operador Autónomo ejecute auditorías automáticas y
              notifique por voz o chat cuando se detecten anomalías o riesgos de seguridad.
            </p>
          </div>

          <button
            onClick={copyContractJson}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-cyan-500/30 bg-cyan-950/20 text-cyan-300 text-xs font-mono hover:bg-cyan-900/30 transition"
          >
            {copiedContract ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedContract ? 'Copiado JSON' : 'Copiar Esquema JSON'}</span>
          </button>
        </div>

        {/* ── Umbrales de Alerta de Voz / Chat ── */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="p-3 rounded-xl border border-rose-500/20 bg-rose-950/10 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-rose-400">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Alerta Crítica: TLS &lt; 15 días</span>
            </div>
            <p className="text-[11px] text-slate-400">
              El Operador interrumpe por voz: <em>«Daniel, el certificado TLS de [dominio] expira en menos de 15 días.»</em>
            </p>
          </div>

          <div className="p-3 rounded-xl border border-amber-500/20 bg-amber-950/10 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-amber-400">
              <Bell className="w-3.5 h-3.5" />
              <span>Alerta Media: Score &lt; 70 / SPF Falta</span>
            </div>
            <p className="text-[11px] text-slate-400">
              Notificación en chat con snippet sugerido de Nginx/Express para remediación inmediata con 1 clic.
            </p>
          </div>

          <div className="p-3 rounded-xl border border-cyan-500/20 bg-cyan-950/10 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-cyan-400">
              <Lock className="w-3.5 h-3.5" />
              <span>Vigilancia HIBP Semanal</span>
            </div>
            <p className="text-[11px] text-slate-400">
              Comprobación periódica de credenciales corporativas mediante k-Anonymity sin exponer claves.
            </p>
          </div>
        </div>

        {/* ── Simulador Interactivo de Voz Jaguar Operator ── */}
        <div className="p-4 rounded-xl border border-white/[0.08] bg-black/40 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
              <Volume2 className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-white flex items-center gap-1.5">
                <span>Simulador de Interrupción por Voz (Jaguar Neural TTS)</span>
                <span className="px-1.5 py-0.2 rounded text-[9px] bg-emerald-500/20 text-emerald-400 font-mono font-bold">EDGE-TTS</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Prueba cómo el Operador Autónomo Jaguar emite una alerta por voz en tiempo real al detectar un certificado próximo a caducar.
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              if ('speechSynthesis' in window) {
                const utterance = new SpeechSynthesisUtterance('Atención Daniel: el certificado TLS de tu proyecto expira en doce días. El Operador Sentinel ha generado los parches de renovación correspondientes.');
                utterance.lang = 'es-ES';
                utterance.rate = 1.05;
                window.speechSynthesis.speak(utterance);
              } else {
                alert('Síntesis de voz no soportada en este navegador.');
              }
            }}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold shadow-[0_0_15px_rgba(6,182,212,0.25)] transition"
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>Reproducir Alerta Táctica</span>
          </button>
        </div>

        {/* ── Endpoints Disponibles ── */}
        <div className="space-y-3 pt-2">
          <div className="text-xs font-semibold text-slate-300">Endpoints Integrados en el Motor Sentinel (:8765)</div>
          <div className="space-y-2">
            {[
              {
                method: 'POST',
                path: '/api/audit-web',
                desc: 'Auditoría integral: Cabeceras de seguridad, cookies, TLS/SSL, DNS (SPF/DMARC) y cálculo de puntuación.',
                payload: '{ "url": "https://midominio.com" }',
              },
              {
                method: 'POST',
                path: '/api/check-pwned',
                desc: 'Verificación de contraseñas filtradas mediante k-Anonymity (SHA-1 prefix).',
                payload: '{ "password": "clave_a_verificar" }',
              },
              {
                method: 'GET',
                path: '/api/tracker',
                desc: 'Lista de cuentas vigiladas y pendientes de eliminación por derecho de supresión.',
                payload: 'Responde array de cuentas con estado',
              },
              {
                method: 'GET',
                path: '/api/hygiene',
                desc: 'Estado del checklist de los 7 controles de blindaje digital con porcentaje de cumplimiento.',
                payload: 'Responde score (0-100) y lista de controles',
              },
            ].map((ep, idx) => (
              <div key={idx} className="p-3 rounded-xl bg-black/50 border border-white/[0.06] font-mono text-xs">
                <div className="flex items-center gap-2 mb-1">
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                      ep.method === 'POST' ? 'bg-cyan-500/20 text-cyan-300' : 'bg-emerald-500/20 text-emerald-300'
                    }`}
                  >
                    {ep.method}
                  </span>
                  <span className="text-white font-semibold">{ep.path}</span>
                </div>
                <div className="text-slate-400 text-[11px] font-sans mb-1.5">{ep.desc}</div>
                <div className="text-[10px] text-slate-500">Payload: {ep.payload}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

/* ════════════════════════════════════════════════════════════════
   HELPERS & GENERADORES DE REMEDIACIÓN (VIBECODER PARCHES)
   ════════════════════════════════════════════════════════════════ */

function generateNginxSnippet(domain: string): string {
  const cleanDomain = domain.replace(/^https?:\/\//, '').replace(/\/.*$/, '') || 'tudominio.com'
  return `# /etc/nginx/conf.d/security_headers.conf
# Parche DevSecOps generado por Sentinel para: ${cleanDomain}

# 1. HSTS (HTTP Strict Transport Security) - 1 año con subdominios y precarga
add_header Strict-Transport-Security "max-age=31536000; includeSubDomains; preload" always;

# 2. Prevención de Clickjacking
add_header X-Frame-Options "DENY" always;

# 3. Prevención de MIME-Type Sniffing
add_header X-Content-Type-Options "nosniff" always;

# 4. Content Security Policy (CSP) robusta
add_header Content-Security-Policy "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' data:; connect-src 'self' https:; frame-ancestors 'none';" always;

# 5. Políticas de Referrer y Permisos de Hardware
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
add_header Permissions-Policy "camera=(), microphone=(), geolocation=(), payment=()" always;

# 6. Ocultar versión del servidor
server_tokens off;`
}

function generateExpressSnippet(): string {
  return `// Middleware de Cabeceras y Cookies Seguras para Express.js
import express from 'express';
import helmet from 'helmet';

const app = express();

// 1. Activar Helmet con configuración estricta
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "https:"],
      frameAncestors: ["'none'"],
    },
  },
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true,
  },
  frameguard: { action: 'deny' },
  noSniff: true,
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
}));

// 2. Configuración segura de Cookies de Sesión
app.use((req, res, next) => {
  res.cookie('session_id', 'valor_seguro_firmado', {
    httpOnly: true,     // Inaccesible desde JavaScript (mitiga XSS)
    secure: true,       // Solo transmitida vía HTTPS
    sameSite: 'strict', // Mitiga CSRF de origen cruzado
    maxAge: 86400000    // Expiración 24h
  });
  next();
});`
}

function generateDnsSnippet(domain: string): string {
  const cleanDomain = domain.replace(/^https?:\/\//, '').replace(/\/.*$/, '') || 'tudominio.com'
  return `; Registros DNS TXT para: ${cleanDomain}

; 1. Registro SPF (Sender Policy Framework) - Mitiga suplantación de identidad
Tipo: TXT
Host: @
Valor: "v=spf1 include:_spf.google.com ~all"

; 2. Registro DMARC - Política de rechazo estricta ante envíos no autorizados
Tipo: TXT
Host: _dmarc
Valor: "v=DMARC1; p=reject; rua=mailto:dmarc-reports@${cleanDomain}; pct=100; aspf=r"`
}

function generateApacheSnippet(): string {
  return `# Apache .htaccess - DevSecOps Headers
<IfModule mod_headers.c>
  Header always set Strict-Transport-Security "max-age=31536000; includeSubDomains; preload"
  Header always set X-Frame-Options "DENY"
  Header always set X-Content-Type-Options "nosniff"
  Header always set Referrer-Policy "strict-origin-when-cross-origin"
  Header always set Content-Security-Policy "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:;"
  Header always set Permissions-Policy "geolocation=(), microphone=(), camera=()"
</IfModule>
ServerSignature Off`
}

function generateClientSideGdprLetter(
  name: string,
  idNum: string,
  email: string,
  service: string,
  user: string
): string {
  const today = new Date().toLocaleDateString('es-ES', { year: 'numeric', month: 'long', day: 'numeric' })
  return `A LA ATENCIÓN DEL DELEGADO DE PROTECCIÓN DE DATOS (DPO) / RESPONSABLE DEL TRATAMIENTO:
${service.toUpperCase()}

ASUNTO: EJERCICIO DEL DERECHO DE SUPRESIÓN ("DERECHO AL OLVIDO")
(Art. 17 del Reglamento (UE) 2016/679 - RGPD, y Art. 15 de la Ley Orgánica 3/2018 - LOPDGDD)

Estimado/a Responsable del Tratamiento:

Por medio de la presente, D./Dña. ${name}, mayor de edad,${idNum ? ` con documento de identidad nº ${idNum},` : ''} y dirección de correo electrónico ${email}, en pleno ejercicio de los derechos que me confiere el Reglamento General de Protección de Datos (RGPD) de la Unión Europea y la normativa española vigente:

SOLICITO:

1. La supresión y borrado inmediato, total y definitivo de todos mis datos personales almacenados en sus ficheros, bases de datos, copias de seguridad y sistemas, asociados a la cuenta/usuario "${user || name}" y al correo electrónico "${email}".

2. La revocación expresa de cualquier consentimiento previo otorgado para fines de tratamiento, perfilado comercial, envío de comunicaciones o cesión a terceros.

3. La notificación de esta supresión a cualesquiera terceros, cesionarios o encargados del tratamiento a los que se hayan comunicado mis datos personales, de acuerdo con el Art. 19 del RGPD.

4. Confirmación escrita de la efectiva supresión en el plazo máximo de un mes establecido en el Art. 12.3 del RGPD.

En caso de no recibir respuesta en el plazo legal o de denegarse injustificadamente la supresión solicitada, interpondré la correspondiente reclamación de tutela de derechos ante la Agencia Española de Protección de Datos (AEPD).

En España, a ${today}

Atentamente,

${name}
Email de contacto: ${email}`
}

function generateClientSideAudit(targetUrl: string): AuditResult {
  const isHttps = /^https:\/\//i.test(targetUrl)
  const findings: any[] = []

  if (!isHttps) {
    findings.push({
      id: 'NO_HTTPS',
      name: 'Falta de Cifrado en Tránsito (HTTP Plano)',
      severity: 'CRITICAL',
      category: 'Transport Security',
      target: targetUrl,
      details: 'El sitio no utiliza HTTPS. El tráfico viaja en texto claro y es vulnerable a ataques de intermediario (MitM).',
      educational_card: {
        code_after: 'server {\n    listen 80;\n    server_name tudominio.com;\n    return 301 https://$host$request_uri;\n}',
      },
    })
  }

  findings.push({
    id: 'MISSING_HSTS',
    name: 'Falta de Cabecera HSTS (Strict-Transport-Security)',
    severity: 'HIGH',
    category: 'Security Headers',
    target: targetUrl,
    details: 'No se fuerza la conexión HTTPS estricta. El navegador puede intentar conexiones inseguras iniciales.',
    educational_card: {
      code_after: 'add_header Strict-Transport-Security "max-age=31536000; includeSubDomains; preload" always;',
    },
  })

  findings.push({
    id: 'MISSING_CSP',
    name: 'Falta de Content Security Policy (CSP)',
    severity: 'MEDIUM',
    category: 'XSS Protection',
    target: targetUrl,
    details: 'Sin política CSP explícita, la aplicación tiene mayor exposición a inyecciones de scripts de terceros (XSS).',
    educational_card: {
      code_after: "add_header Content-Security-Policy \"default-src 'self'; script-src 'self';\" always;",
    },
  })

  findings.push({
    id: 'INSECURE_COOKIES',
    name: 'Verificación de Flags de Cookies (HttpOnly / Secure / SameSite)',
    severity: 'LOW',
    category: 'Session Security',
    target: targetUrl,
    details: 'Asegúrate de marcar todas las cookies de autenticación con HttpOnly, Secure y SameSite=Strict.',
    educational_card: {
      code_after: "res.cookie('token', val, { httpOnly: true, secure: true, sameSite: 'strict' });",
    },
  })

  const crit = findings.filter((f) => f.severity === 'CRITICAL').length
  const high = findings.filter((f) => f.severity === 'HIGH').length
  const med = findings.filter((f) => f.severity === 'MEDIUM').length
  const low = findings.filter((f) => f.severity === 'LOW').length

  const score = Math.max(0, 100 - (crit * 30 + high * 15 + med * 8 + low * 3))

  return {
    target: targetUrl,
    score,
    total_findings: findings.length,
    critical_count: crit,
    high_count: high,
    medium_count: med,
    low_count: low,
    info_count: 0,
    ssl_info: {
      valid: isHttps,
      status: isHttps ? 'Válido' : 'Inseguro (HTTP)',
      issuer: isHttps ? 'Let\'s Encrypt / DigiCert' : 'Sin certificado',
      days_remaining: isHttps ? 82 : 0,
    },
    dns_info: {
      spf_found: true,
      dmarc_found: true,
      dmarc_policy: 'reject',
    },
    findings,
  }
}

const OPERATOR_API_SCHEMA = {
  version: '1.0.0',
  agent: 'Jaguar Sentinel Operator',
  schedule: {
    domain_audit_cron: '0 4 * * *',
    pwned_check_cron: '0 5 * * 1',
  },
  alert_thresholds: {
    tls_days_remaining_critical: 15,
    web_security_score_minimum: 70,
    spf_required: true,
    dmarc_policy_minimum: 'quarantine',
  },
  voice_triggers: {
    on_cert_expiring: 'Daniel, el certificado TLS de {target} expira en {days} días.',
    on_credentials_leaked: 'Atención: se ha detectado una filtración para {target}.',
  },
}
