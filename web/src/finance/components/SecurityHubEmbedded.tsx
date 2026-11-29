import { useState, useEffect } from 'react'
import {
  ShieldAlert,
  Globe,
  Fingerprint,
  ExternalLink,
  RefreshCw,
  Search,
  Lock,
  Copy,
  Check
} from 'lucide-react'

export function SecurityHubEmbedded() {
  const [subTab, setSubTab] = useState<'audit' | 'footprint' | 'hygiene' | 'secrets'>('audit')

  // 1. Audit State
  const [auditUrl, setAuditUrl] = useState('')
  const [isAuditing, setIsAuditing] = useState(false)
  const [auditData, setAuditData] = useState<any>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  // 2. Footprint OSINT
  const [username, setUsername] = useState('')
  const [isScanningUser, setIsScanningUser] = useState(false)
  const [userMatches, setUserMatches] = useState<any[] | null>(null)

  // 3. Hygiene Checklist
  const [hygieneData, setHygieneData] = useState<any>(null)

  // 4. Password Leak
  const [checkPassword, setCheckPassword] = useState('')
  const [pwnedResult, setPwnedResult] = useState<any>(null)
  const [isCheckingPwned, setIsCheckingPwned] = useState(false)

  // Load initial hygiene
  useEffect(() => {
    fetchHygiene()
  }, [])

  const fetchHygiene = async () => {
    try {
      const res = await fetch('/api/sentinel/api/hygiene')
      if (res.ok) {
        setHygieneData(await res.json())
      }
    } catch {
      // Offline fallback
    }
  }

  const handleAudit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!auditUrl.trim()) return
    setIsAuditing(true)
    try {
      const res = await fetch('/api/sentinel/api/audit-web', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: auditUrl.trim() })
      })
      if (res.ok) {
        setAuditData(await res.json())
      }
    } catch (err: any) {
      alert('Error al auditar: ' + err.message)
    } finally {
      setIsAuditing(false)
    }
  }

  const handleOsint = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!username.trim()) return
    setIsScanningUser(true)
    try {
      const res = await fetch('/api/sentinel/api/footprint/username', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim() })
      })
      if (res.ok) {
        const data = await res.json()
        setUserMatches(data.matches || [])
      }
    } catch {
      setUserMatches([])
    } finally {
      setIsScanningUser(false)
    }
  }

  const handleToggleHygiene = async (id: string) => {
    try {
      const res = await fetch('/api/sentinel/api/hygiene/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      })
      if (res.ok) {
        fetchHygiene()
      }
    } catch {}
  }

  const handleCheckPwned = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!checkPassword) return
    setIsCheckingPwned(true)
    try {
      const res = await fetch('/api/sentinel/api/check-pwned', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: checkPassword })
      })
      if (res.ok) {
        setPwnedResult(await res.json())
      }
    } catch {}
    finally {
      setIsCheckingPwned(false)
    }
  }

  const copyCode = (code: string, id: string) => {
    navigator.clipboard.writeText(code)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  return (
    <div className="space-y-6">
      {/* Sub-nav tabs */}
      <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
        <div className="flex items-center gap-1">
          <button
            onClick={() => setSubTab('audit')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition ${
              subTab === 'audit'
                ? 'bg-cyan-500/10 text-cyan-300 border border-cyan-500/30'
                : 'text-slate-400 hover:text-white hover:bg-white/[0.03]'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            Auditoría Web & Parches
          </button>
          <button
            onClick={() => setSubTab('footprint')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition ${
              subTab === 'footprint'
                ? 'bg-cyan-500/10 text-cyan-300 border border-cyan-500/30'
                : 'text-slate-400 hover:text-white hover:bg-white/[0.03]'
            }`}
          >
            <Fingerprint className="w-3.5 h-3.5" />
            Huella Digital & OSINT
          </button>
          <button
            onClick={() => setSubTab('hygiene')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition ${
              subTab === 'hygiene'
                ? 'bg-cyan-500/10 text-cyan-300 border border-cyan-500/30'
                : 'text-slate-400 hover:text-white hover:bg-white/[0.03]'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            Higiene & Contraseñas
          </button>
        </div>

        <div className="flex items-center gap-2">
          <a
            href="http://localhost:8765"
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs border border-white/[0.08] text-slate-300 hover:bg-white/5 transition"
          >
            <span>Abrir Security Hub Dedicado</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>

      {/* ---------------- 1. AUDITORÍA WEB ---------------- */}
      {subTab === 'audit' && (
        <div className="space-y-6">
          <form onSubmit={handleAudit} className="flex gap-2">
            <div className="relative flex-1">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500">
                <Globe className="w-4 h-4" />
              </span>
              <input
                type="text"
                placeholder="https://misitio.com o tudominio.dev"
                value={auditUrl}
                onChange={(e) => setAuditUrl(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-slate-950/70 border border-white/[0.1] rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
              />
            </div>
            <button
              type="submit"
              disabled={isAuditing}
              className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white font-medium rounded-xl text-xs flex items-center gap-2 transition"
            >
              {isAuditing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
              {isAuditing ? 'Auditando...' : 'Auditar Sitio'}
            </button>
          </form>

          {auditData && (
            <div className="space-y-4">
              {/* Score card grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="p-4 rounded-xl border border-white/[0.06] bg-slate-950/50">
                  <div className="text-[11px] text-slate-400 mb-1">Puntuación</div>
                  <div
                    className={`text-2xl font-black font-mono ${
                      auditData.score >= 80 ? 'text-emerald-400' : auditData.score >= 50 ? 'text-amber-400' : 'text-rose-400'
                    }`}
                  >
                    {auditData.score} / 100
                  </div>
                  <div className="text-[10px] text-slate-500 mt-1">
                    {auditData.score >= 80 ? 'Seguro / Aprobado' : 'Vulnerable'}
                  </div>
                </div>

                <div className="p-4 rounded-xl border border-white/[0.06] bg-slate-950/50">
                  <div className="text-[11px] text-slate-400 mb-1">Certificado TLS/SSL</div>
                  <div className="text-sm font-semibold text-white">
                    {auditData.ssl_info?.valid ? (
                      <span className="text-emerald-400">✓ Válido ({auditData.ssl_info.days_remaining}d)</span>
                    ) : (
                      <span className="text-rose-400">⚠ {auditData.ssl_info?.status || 'Inválido'}</span>
                    )}
                  </div>
                  <div className="text-[10px] text-slate-500 mt-1 truncate">{auditData.ssl_info?.issuer}</div>
                </div>

                <div className="p-4 rounded-xl border border-white/[0.06] bg-slate-950/50">
                  <div className="text-[11px] text-slate-400 mb-1">Protección DNS/Email</div>
                  <div className="text-sm font-semibold text-white">
                    {auditData.dns_info?.spf_found && auditData.dns_info?.dmarc_found ? (
                      <span className="text-emerald-400">✓ SPF & DMARC OK</span>
                    ) : (
                      <span className="text-amber-400">⚠ Configuración Parcial</span>
                    )}
                  </div>
                  <div className="text-[10px] text-slate-500 mt-1">DMARC p={auditData.dns_info?.dmarc_policy}</div>
                </div>

                <div className="p-4 rounded-xl border border-white/[0.06] bg-slate-950/50">
                  <div className="text-[11px] text-slate-400 mb-1">Hallazgos</div>
                  <div className="flex gap-1.5 mt-1">
                    <span className="px-1.5 py-0.5 rounded text-[10px] bg-rose-500/10 text-rose-400 border border-rose-500/20 font-bold">
                      {auditData.critical_count} Crit
                    </span>
                    <span className="px-1.5 py-0.5 rounded text-[10px] bg-amber-500/10 text-amber-400 border border-amber-500/20 font-bold">
                      {auditData.high_count} Alt
                    </span>
                    <span className="px-1.5 py-0.5 rounded text-[10px] bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 font-bold">
                      {auditData.medium_count} Med
                    </span>
                  </div>
                </div>
              </div>

              {/* Findings & Code Snippets */}
              <div className="space-y-3">
                <div className="text-xs font-semibold text-slate-300">Remediación & Parches Listos para Aplicar</div>
                {auditData.findings?.map((f: any) => {
                  const card = f.educational_card
                  const isCrit = f.severity === 'CRITICAL'
                  const isHigh = f.severity === 'HIGH'
                  return (
                    <div
                      key={f.id + f.target}
                      className={`p-4 rounded-xl border transition ${
                        isCrit
                          ? 'border-rose-500/30 bg-rose-950/10'
                          : isHigh
                          ? 'border-amber-500/30 bg-amber-950/10'
                          : 'border-white/[0.06] bg-slate-950/40'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-[9px] font-bold px-1.5 py-0.5 rounded uppercase ${
                                isCrit ? 'bg-rose-500/20 text-rose-400' : isHigh ? 'bg-amber-500/20 text-amber-400' : 'bg-slate-800 text-slate-400'
                              }`}
                            >
                              {f.severity}
                            </span>
                            <span className="text-xs font-bold text-white">{f.name}</span>
                          </div>
                          <p className="text-[11px] text-slate-400 mt-1">{f.details}</p>
                        </div>
                      </div>

                      {card?.code_after && (
                        <div className="mt-3 pt-3 border-t border-white/[0.06] space-y-1.5">
                          <div className="flex items-center justify-between text-[11px] font-semibold text-emerald-400">
                            <span>🛠️ Parche Recomendado:</span>
                            <button
                              onClick={() => copyCode(card.code_after, f.id)}
                              className="flex items-center gap-1 text-cyan-400 hover:underline"
                            >
                              {copiedId === f.id ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                              <span>{copiedId === f.id ? 'Copiado' : 'Copiar'}</span>
                            </button>
                          </div>
                          <pre className="p-2.5 rounded-lg bg-black/60 border border-white/[0.05] text-[11px] font-mono text-slate-300 overflow-x-auto">
                            <code>{card.code_after}</code>
                          </pre>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ---------------- 2. HUELLA DIGITAL & OSINT ---------------- */}
      {subTab === 'footprint' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl border border-white/[0.06] bg-slate-950/50 space-y-4">
            <div>
              <div className="text-xs font-bold text-white flex items-center gap-1.5">
                <Search className="w-3.5 h-3.5 text-cyan-400" />
                Rastreo de Cuentas Públicas (Username OSINT)
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Verifica presencia de un alias en GitHub, Twitter, Reddit, DockerHub y plataformas Dev.
              </p>
            </div>

            <form onSubmit={handleOsint} className="flex gap-2">
              <input
                type="text"
                placeholder="ej. satoshi o tu_alias"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="flex-1 px-3 py-1.5 bg-slate-900 border border-white/[0.1] rounded-lg text-xs text-white focus:outline-none focus:border-cyan-400"
              />
              <button
                type="submit"
                disabled={isScanningUser}
                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-medium"
              >
                {isScanningUser ? 'Buscando...' : 'Rastrear'}
              </button>
            </form>

            <div className="space-y-1.5 max-h-56 overflow-y-auto">
              {userMatches === null ? (
                <p className="text-[11px] text-slate-500">Introduce un alias para auditar presencia pública.</p>
              ) : userMatches.length === 0 ? (
                <p className="text-[11px] text-slate-500">No se detectaron perfiles con este alias.</p>
              ) : (
                userMatches.map((m, idx) => (
                  <div key={idx} className="flex items-center justify-between p-2 rounded-lg bg-black/40 border border-white/[0.05] text-xs">
                    <span className="font-bold text-cyan-300">{m.platform}</span>
                    <span className="text-slate-400 text-[11px]">{m.details}</span>
                    <a href={m.url} target="_blank" rel="noreferrer" className="text-indigo-400 hover:underline text-[11px]">
                      Ver ↗
                    </a>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="p-4 rounded-xl border border-white/[0.06] bg-slate-950/50 space-y-4">
            <div>
              <div className="text-xs font-bold text-white flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-cyan-400" />
                Comprobador de Contraseñas Filtradas (k-Anonymity)
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Sentinel solo envía 5 caracteres del hash a HIBP. Tu contraseña nunca viaja por la red.
              </p>
            </div>

            <form onSubmit={handleCheckPwned} className="flex gap-2">
              <input
                type="password"
                placeholder="Verificar si una clave fue filtrada"
                value={checkPassword}
                onChange={(e) => setCheckPassword(e.target.value)}
                className="flex-1 px-3 py-1.5 bg-slate-900 border border-white/[0.1] rounded-lg text-xs text-white focus:outline-none focus:border-cyan-400"
              />
              <button
                type="submit"
                disabled={isCheckingPwned}
                className="px-3 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg text-xs font-medium"
              >
                {isCheckingPwned ? '...' : 'Verificar'}
              </button>
            </form>

            {pwnedResult && (
              <div
                className={`p-3 rounded-lg border text-xs ${
                  pwnedResult.is_leaked
                    ? 'border-rose-500/30 bg-rose-950/20 text-rose-400'
                    : 'border-emerald-500/30 bg-emerald-950/20 text-emerald-400'
                }`}
              >
                {pwnedResult.is_leaked ? (
                  <div>
                    <strong>⚠️ Clave Comprometida:</strong> Aparece en{' '}
                    <strong>{pwnedResult.count.toLocaleString()}</strong> brechas públicas.
                  </div>
                ) : (
                  <div>✓ Segura: No figura en la base de datos de brechas públicas de HIBP.</div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ---------------- 3. HIGIENE DIGITAL ---------------- */}
      {subTab === 'hygiene' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 rounded-xl border border-white/[0.06] bg-slate-950/50">
            <div>
              <div className="text-xs font-bold text-white">Checklist de Blindaje Personal & Proyectos</div>
              <p className="text-[11px] text-slate-400">
                Puntos críticos que protegen tus activos contra robo de credenciales y filtraciones.
              </p>
            </div>
            <div className="text-right">
              <div className="text-lg font-black font-mono text-emerald-400">{hygieneData?.score || 0}%</div>
              <div className="text-[10px] text-slate-500">
                {hygieneData?.done_count || 0} de {hygieneData?.total || 7} completados
              </div>
            </div>
          </div>

          <div className="space-y-2">
            {hygieneData?.items?.map((it: any) => (
              <div
                key={it.id}
                className={`p-3 rounded-xl border flex items-start gap-3 transition ${
                  it.done ? 'border-emerald-500/20 bg-emerald-950/10' : 'border-white/[0.06] bg-slate-950/40'
                }`}
              >
                <input
                  type="checkbox"
                  checked={it.done}
                  onChange={() => handleToggleHygiene(it.id)}
                  className="mt-0.5 rounded text-cyan-600 bg-slate-900 border-white/20 cursor-pointer"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[9px] uppercase font-bold text-cyan-400">{it.category}</span>
                    <span className={`text-xs font-bold ${it.done ? 'line-through text-slate-500' : 'text-white'}`}>
                      {it.title}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">{it.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
