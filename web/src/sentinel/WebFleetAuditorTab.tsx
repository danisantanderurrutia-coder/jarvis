/**
 * WebFleetAuditorTab — Evaluador bajo demanda de calidad, seguridad, SEO, UX móvil,
 * rendimiento y despliegue para tus páginas web en ~/Documents y GitHub.
 *
 * Privacidad por Diseño:
 *   - No incluye ninguna evaluación ni inventario personal pre-cargado en el código público.
 *   - Todas las evaluaciones que ejecutes se guardan exclusivamente en local (localStorage
 *     del navegador y/o local_reports/ ignorado por Git cuando el motor :8765 está activo).
 */
import { useState, useEffect, useMemo, useRef } from 'react'
import {
  Globe, FolderGit2, GitBranch, RefreshCw, ExternalLink, CheckCircle2,
  AlertTriangle, XCircle, Search, Shield, Sparkles, Gauge, Eye,
  Copy, Check, Layers, ArrowUpDown, Rocket, Code2, Plus, Download, Upload, Trash2, HardDrive,
} from 'lucide-react'
import {
  getWebFleet,
  getSavedFleetEvaluations,
  auditFleetProject,
  type FleetProject,
  type WebQualityReport,
  type QualityCheck,
} from './api'

type FilterSource = 'all' | 'evaluated' | 'pending' | 'needs_work'
type SortMode = 'score_desc' | 'score_asc' | 'name'

const LOCAL_STORAGE_KEY = 'SENTINEL_PRIVATE_WEB_EVALS_V1'

interface StoredState {
  projects: FleetProject[]
  reports: Record<string, WebQualityReport>
  githubUser?: string
}

/**
 * Evalúa en tiempo real desde el navegador una URL pública o contenido HTML local
 * en los 5 pilares de calidad web (Seguridad, SEO, UX Mobile, Rendimiento, Despliegue).
 */
async function evaluateWebInBrowser(
  proj: FleetProject,
  rawHtmlOverride?: string
): Promise<WebQualityReport> {
  const url = proj.pages_url
  let html = rawHtmlOverride || ''
  let responseMs = 0
  let status = rawHtmlOverride ? 200 : 0
  let isOnline = Boolean(rawHtmlOverride)
  let sourceLabel = rawHtmlOverride ? `${proj.name} (Archivo HTML local)` : url || proj.name

  if (!rawHtmlOverride && url) {
    const t0 = performance.now()
    try {
      const resp = await fetch(url, { mode: 'cors', cache: 'no-store' })
      responseMs = Math.round(performance.now() - t0)
      status = resp.status
      isOnline = resp.ok
      if (resp.ok) {
        html = await resp.text()
        sourceLabel = `${url} (Verificado en vivo)`
      }
    } catch {
      status = 0
      isOnline = false
    }
  }

  const sizeKb = html ? Math.round((new Blob([html]).size / 1024) * 10) / 10 : 0
  const doc = html ? new DOMParser().parseFromString(html, 'text/html') : null

  const checks: QualityCheck[] = []
  const recs: { pillar: string; title: string; snippet: string }[] = []

  // 1. Seguridad
  let sec = 100
  if (url) {
    if (url.startsWith('https://')) {
      checks.push({
        pillar: 'security',
        status: 'pass',
        title: 'Transporte HTTPS cifrado',
        detail: url,
      })
    } else if (!url.startsWith('http://localhost')) {
      sec -= 30
      checks.push({
        pillar: 'security',
        status: 'fail',
        title: 'URL sin cifrado HTTPS',
        detail: 'Activa Enforce HTTPS en tu proveedor de hosting o GitHub Pages.',
      })
    }
  }

  if (doc) {
    const hasMetaCsp = !!doc.querySelector('meta[http-equiv="Content-Security-Policy" i]')
    if (!hasMetaCsp) {
      sec -= 12
      checks.push({
        pillar: 'security',
        status: 'warn',
        title: 'Sin etiqueta Content-Security-Policy (CSP)',
        detail: 'Añade CSP en <head> para blindar scripts externos en sitios estáticos.',
      })
      recs.push({
        pillar: 'Seguridad',
        title: 'Meta CSP recomendada para sitios estáticos / GitHub Pages',
        snippet:
          '<meta http-equiv="Content-Security-Policy" content="default-src \'self\' https: data: blob: \'unsafe-inline\'; object-src \'none\'; base-uri \'self\';">',
      })
    } else {
      checks.push({
        pillar: 'security',
        status: 'pass',
        title: 'Content-Security-Policy activa en documento',
        detail: 'Protección XSS declarada en <head>.',
      })
    }

    const unsafeBlank = Array.from(doc.querySelectorAll('a[target="_blank"]')).filter((a) => {
      const rel = (a.getAttribute('rel') || '').toLowerCase()
      return !rel.includes('noopener') && !rel.includes('noreferrer')
    }).length
    if (unsafeBlank > 0) {
      sec -= 8
      checks.push({
        pillar: 'security',
        status: 'warn',
        title: `${unsafeBlank} enlace(s) target="_blank" sin rel="noopener"`,
        detail: 'Añade rel="noopener noreferrer" para evitar reverse tabnabbing.',
      })
    }
  }

  // 2. SEO & Identidad Social
  let seo = 100
  const title = (doc?.title || '').trim()
  const desc = (doc?.querySelector('meta[name="description" i]')?.getAttribute('content') || '').trim()
  const ogTitle = doc?.querySelector('meta[property="og:title" i]')?.getAttribute('content')
  const hasFavicon = !!doc?.querySelector('link[rel*="icon" i]')

  if (doc) {
    if (title.length >= 8 && !['vite + react', 'vite + react + ts', 'document'].includes(title.toLowerCase())) {
      checks.push({
        pillar: 'seo',
        status: 'pass',
        title: `Título <title> descriptivo (${title.length} caracteres)`,
        detail: `«${title}»`,
      })
    } else {
      seo -= 25
      checks.push({
        pillar: 'seo',
        status: 'fail',
        title: 'Título <title> ausente o de plantilla por defecto',
        detail: `Actual: «${title || 'vacío'}»`,
      })
    }

    if (desc.length >= 30) {
      checks.push({
        pillar: 'seo',
        status: 'pass',
        title: `Meta description configurada (${desc.length} caracteres)`,
        detail: `«${desc.slice(0, 95)}»`,
      })
    } else {
      seo -= 25
      checks.push({
        pillar: 'seo',
        status: 'fail',
        title: 'Falta <meta name="description"> para buscadores',
        detail: 'Añade un resumen de 120–155 caracteres para indexación.',
      })
    }

    if (ogTitle) {
      checks.push({
        pillar: 'seo',
        status: 'pass',
        title: 'Etiquetas sociales OpenGraph configuradas',
        detail: 'Vista previa lista para WhatsApp, LinkedIn y X.',
      })
    } else {
      seo -= 20
      checks.push({
        pillar: 'seo',
        status: 'warn',
        title: 'Sin etiquetas OpenGraph (og:title / og:image)',
        detail: 'Al compartir el enlace no se mostrará tarjeta visual.',
      })
    }

    if (!hasFavicon) {
      seo -= 15
      checks.push({
        pillar: 'seo',
        status: 'warn',
        title: 'Sin favicon explícito en <head>',
        detail: 'Agrega <link rel="icon" href="/favicon.ico" />.',
      })
    }

    if (seo < 85) {
      const canon = url || `https://tudominio.dev/${proj.name}/`
      recs.push({
        pillar: 'SEO & Identidad',
        title: `Bloque <head> recomendado para ${proj.name}`,
        snippet: `<title>${proj.name} — Plataforma Web</title>\n<meta name="description" content="${proj.description || `Explora ${proj.name}.`}" />\n<meta property="og:title" content="${proj.name}" />\n<meta property="og:description" content="${proj.description || `Explora ${proj.name}.`}" />\n<meta property="og:url" content="${canon}" />`,
      })
    }
  } else {
    seo = 50
  }

  // 3. Accesibilidad & Mobile
  let a11y = 100
  let lang = ''
  let imgsCount = 0
  let missingAlt = 0
  if (doc) {
    lang = (doc.documentElement.getAttribute('lang') || '').trim()
    const viewport = doc.querySelector('meta[name="viewport" i]')?.getAttribute('content') || ''
    const imgs = Array.from(doc.querySelectorAll('img'))
    imgsCount = imgs.length
    missingAlt = imgs.filter((i) => !i.hasAttribute('alt')).length

    if (lang) {
      checks.push({
        pillar: 'a11y',
        status: 'pass',
        title: `Idioma declarado (<html lang="${lang}">)`,
        detail: 'Lectores de pantalla detectan el idioma correctamente.',
      })
    } else {
      a11y -= 20
      checks.push({
        pillar: 'a11y',
        status: 'fail',
        title: 'Falta atributo lang en <html>',
        detail: 'Añade <html lang="es">.',
      })
    }

    if (viewport.toLowerCase().includes('width=device-width')) {
      checks.push({
        pillar: 'a11y',
        status: 'pass',
        title: 'Meta viewport móvil activo',
        detail: viewport,
      })
    } else {
      a11y -= 30
      checks.push({
        pillar: 'a11y',
        status: 'fail',
        title: 'Falta meta viewport responsive',
        detail: 'La web no escalará correctamente en móviles.',
      })
    }

    if (missingAlt > 0) {
      a11y -= Math.min(20, missingAlt * 5)
      checks.push({
        pillar: 'a11y',
        status: 'warn',
        title: `${missingAlt} imagen(es) sin atributo alt`,
        detail: 'Añade texto alternativo descriptivo.',
      })
    }
  } else {
    a11y = 50
  }

  // 4. Rendimiento
  let perf = 100
  if (isOnline && responseMs > 0) {
    if (responseMs <= 650) {
      checks.push({
        pillar: 'performance',
        status: 'pass',
        title: `Carga rápida en vivo (${responseMs} ms · ${sizeKb} KB HTML)`,
        detail: 'Buen tiempo de respuesta inicial.',
      })
    } else {
      perf -= 15
      checks.push({
        pillar: 'performance',
        status: 'warn',
        title: `Respuesta de ${responseMs} ms (${sizeKb} KB HTML)`,
        detail: 'Revisa el peso de los recursos iniciales.',
      })
    }
  } else if (sizeKb > 250) {
    perf -= 20
    checks.push({
      pillar: 'performance',
      status: 'warn',
      title: `HTML monolítico pesado (${sizeKb} KB)`,
      detail: 'Considera separar scripts o datos estáticos grandes.',
    })
  }

  // 5. Despliegue
  let dep = 100
  if (url) {
    if (isOnline) {
      checks.push({
        pillar: 'deploy',
        status: 'pass',
        title: `Producción Online HTTP ${status}`,
        detail: url,
      })
    } else {
      dep = 40
      checks.push({
        pillar: 'deploy',
        status: 'fail',
        title: `La URL pública no responde o bloquea CORS (${status || 'Offline / 404'})`,
        detail: `Verifica que GitHub Pages esté publicado en ${url} o usa el motor local :8765.`,
      })
    }
  } else {
    dep = 70
    checks.push({
      pillar: 'deploy',
      status: 'warn',
      title: 'Evaluación sobre archivo local (sin URL pública asignada)',
      detail: 'Despliega en GitHub Pages o Vercel cuando esté lista.',
    })
  }

  sec = Math.max(0, sec)
  seo = Math.max(0, seo)
  a11y = Math.max(0, a11y)
  perf = Math.max(0, perf)

  const overall = Math.round(sec * 0.25 + seo * 0.2 + a11y * 0.2 + perf * 0.15 + dep * 0.2)
  const [grade, verdict] = gradeFromScore(overall)

  return {
    project_name: proj.name,
    local_path: proj.rel_documents_path,
    live_url: url,
    html_analyzed: sourceLabel,
    is_live_online: isOnline,
    live_status_code: status,
    response_ms: responseMs,
    overall_score: overall,
    grade,
    verdict,
    pillars: {
      security: sec,
      seo,
      accessibility: a11y,
      performance: perf,
      deploy: dep,
    },
    meta_snapshot: {
      title,
      description: desc,
      lang,
      has_og: !!ogTitle,
      has_favicon: hasFavicon,
      img_total: imgsCount,
      img_missing_alt: missingAlt,
      large_assets_count: 0,
      secrets_count: 0,
    },
    checks,
    recommendations: recs,
  }
}

function gradeFromScore(overall: number): [string, string] {
  if (overall >= 90) return ['A+', 'Excelente — Lista para Producción']
  if (overall >= 80) return ['A', 'Muy Buena — Sólida y Bien Construida']
  if (overall >= 70) return ['B', 'Buena — Pulir detalles de SEO/Cabeceras']
  if (overall >= 55) return ['C', 'Mejorable — Requiere ajustes antes de compartir']
  return ['D', 'Atención Requerida — Fallos críticos o caída']
}

export function WebFleetAuditorTab({ online }: { online: boolean | null }) {
  const [fleet, setFleet] = useState<FleetProject[]>(() => {
    try {
      const raw = localStorage.getItem(LOCAL_STORAGE_KEY)
      if (raw) return (JSON.parse(raw) as StoredState).projects || []
    } catch {}
    return []
  })

  const [reports, setReports] = useState<Record<string, WebQualityReport>>(() => {
    try {
      const raw = localStorage.getItem(LOCAL_STORAGE_KEY)
      if (raw) return (JSON.parse(raw) as StoredState).reports || {}
    } catch {}
    return {}
  })

  const [githubUser, setGithubUser] = useState<string>(() => {
    try {
      const raw = localStorage.getItem(LOCAL_STORAGE_KEY)
      if (raw) return (JSON.parse(raw) as StoredState).githubUser || ''
    } catch {}
    return ''
  })

  const [customUrl, setCustomUrl] = useState('')
  const [selectedId, setSelectedId] = useState<string>('')
  const [searchQuery, setSearchQuery] = useState('')
  const [filterSource, setFilterSource] = useState<FilterSource>('all')
  const [sortMode, setSortMode] = useState<SortMode>('score_desc')

  const [discovering, setDiscovering] = useState(false)
  const [auditingId, setAuditingId] = useState<string | null>(null)
  const [auditingAll, setAuditingAll] = useState(false)
  const [batchProgress, setBatchProgress] = useState<{ done: number; total: number } | null>(null)
  const [copiedKey, setCopiedKey] = useState<string | null>(null)

  const htmlFileInputRef = useRef<HTMLInputElement>(null)
  const importJsonRef = useRef<HTMLInputElement>(null)

  // Guardar siempre en localStorage (solo en el navegador local del usuario)
  useEffect(() => {
    try {
      const state: StoredState = { projects: fleet, reports, githubUser }
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state))
    } catch {}
  }, [fleet, reports, githubUser])

  useEffect(() => {
    if (!selectedId && fleet.length > 0) {
      setSelectedId(fleet[0].id)
    }
  }, [fleet, selectedId])

  // 1. Cargar evaluaciones guardadas en disco local (local_reports/) cuando el motor :8765 está activo
  const handleLoadLocalDiskEvaluations = async () => {
    setDiscovering(true)
    try {
      const [saved, liveFleet] = await Promise.all([
        getSavedFleetEvaluations(),
        getWebFleet(githubUser),
      ])
      const mergedMap = new Map<string, FleetProject>()
      for (const p of fleet) mergedMap.set(p.id, p)
      if (saved?.projects) {
        for (const p of saved.projects) mergedMap.set(p.id, p)
      }
      if (liveFleet?.projects) {
        for (const p of liveFleet.projects) {
          if (!['sentinel-footprint', 'static'].includes(p.name)) {
            mergedMap.set(p.id, { ...mergedMap.get(p.id), ...p })
          }
        }
        if (liveFleet.owner && !githubUser) setGithubUser(liveFleet.owner)
      }
      const nextProjects = Array.from(mergedMap.values())
      setFleet(nextProjects)
      if (saved?.reports) {
        setReports((prev) => ({ ...prev, ...saved.reports }))
      }
      if (nextProjects[0] && !selectedId) setSelectedId(nextProjects[0].id)
    } finally {
      setDiscovering(false)
    }
  }

  // 2. Descubrir repositorios web de cualquier usuario de GitHub bajo demanda
  const handleDiscoverGitHub = async (e: React.FormEvent) => {
    e.preventDefault()
    const user = githubUser.trim()
    if (!user) return
    setDiscovering(true)
    try {
      if (online) {
        const res = await getWebFleet(user)
        if (res?.projects?.length) {
          const clean = res.projects.filter((p) => !['sentinel-footprint', 'static'].includes(p.name))
          setFleet(clean)
          if (clean[0]) setSelectedId(clean[0].id)
          return
        }
      }
      const r = await fetch(`https://api.github.com/users/${encodeURIComponent(user)}/repos?per_page=50&sort=updated`)
      if (!r.ok) return
      const data = await r.json()
      const discovered: FleetProject[] = data
        .filter((repo: any) => !repo.archived)
        .map((repo: any) => {
          const name = repo.name as string
          const homepage = (repo.homepage || '').trim()
          const pagesUrl = homepage || (repo.has_pages ? `https://${user}.github.io/${name}/` : `https://${user}.github.io/${name}/`)
          return {
            id: name.toLowerCase(),
            name,
            local_path: '',
            rel_documents_path: '',
            stack: repo.language || 'Web Repo',
            repo_url: repo.html_url,
            pages_url: pagesUrl,
            description: repo.description || '',
            has_local: false,
            has_github: true,
          }
        })
      setFleet((prev) => {
        const map = new Map(prev.map((p) => [p.id, p]))
        for (const d of discovered) {
          map.set(d.id, { ...map.get(d.id), ...d })
        }
        return Array.from(map.values())
      })
      if (discovered[0] && !selectedId) setSelectedId(discovered[0].id)
    } finally {
      setDiscovering(false)
    }
  }

  // 3. Añadir y evaluar una URL específica al instante
  const handleAddCustomUrl = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!customUrl.trim()) return
    let target = customUrl.trim()
    if (!/^https?:\/\//i.test(target)) target = 'https://' + target
    let hostName = target.replace(/^https?:\/\//i, '').replace(/\/.*$/, '')
    const pathSlug = target.replace(/^https?:\/\/[^/]+\/?/i, '').replace(/\/$/, '')
    const label = pathSlug ? `${hostName}/${pathSlug}` : hostName
    const id = label.toLowerCase().replace(/[^a-z0-9-_]/g, '-')

    const newProj: FleetProject = {
      id,
      name: label,
      local_path: '',
      rel_documents_path: '',
      stack: 'URL Directa',
      repo_url: '',
      pages_url: target,
      description: 'Añadida manualmente para auditoría bajo demanda',
      has_local: false,
      has_github: target.includes('github.io'),
    }
    setFleet((prev) => [newProj, ...prev.filter((p) => p.id !== id)])
    setCustomUrl('')
    await handleAuditSingle(newProj)
  }

  // 4. Evaluar un archivo HTML local desde el navegador (sin subir nada)
  const handleLocalHtmlUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const text = await file.text()
    const baseName = file.name.replace(/\.html?$/i, '') || 'archivo-local'
    const id = `local-${baseName.toLowerCase().replace(/[^a-z0-9-_]/g, '-')}`
    const proj: FleetProject = {
      id,
      name: file.name,
      local_path: '',
      rel_documents_path: `Archivo local (${file.name})`,
      stack: 'HTML Local',
      repo_url: '',
      pages_url: '',
      description: 'Evaluado localmente en el navegador sin conexión externa',
      has_local: true,
      has_github: false,
    }
    setFleet((prev) => [proj, ...prev.filter((p) => p.id !== id)])
    setSelectedId(id)
    const rep = await evaluateWebInBrowser(proj, text)
    setReports((prev) => ({ ...prev, [id]: rep }))
    e.target.value = ''
  }

  // 5. Auditar un proyecto individual
  const handleAuditSingle = async (proj: FleetProject) => {
    setAuditingId(proj.id)
    setSelectedId(proj.id)
    try {
      let rep: WebQualityReport | null = null
      if (online) {
        rep = await auditFleetProject({
          project_id: proj.id,
          local_path: proj.local_path,
          live_url: proj.pages_url,
          project_name: proj.name,
        })
      }
      if (!rep) {
        rep = await evaluateWebInBrowser(proj)
      }
      setReports((prev) => ({ ...prev, [proj.id]: rep! }))
    } finally {
      setAuditingId(null)
    }
  }

  // 6. Auditar en lote todos los proyectos listados
  const handleAuditAll = async () => {
    if (filteredFleet.length === 0) return
    setAuditingAll(true)
    const targets = filteredFleet
    setBatchProgress({ done: 0, total: targets.length })
    let done = 0
    for (const proj of targets) {
      let rep: WebQualityReport | null = null
      if (online) {
        rep = await auditFleetProject({
          project_id: proj.id,
          local_path: proj.local_path,
          live_url: proj.pages_url,
          project_name: proj.name,
        })
      }
      if (!rep) {
        rep = await evaluateWebInBrowser(proj)
      }
      if (rep) {
        setReports((prev) => ({ ...prev, [proj.id]: rep! }))
      }
      done += 1
      setBatchProgress({ done, total: targets.length })
    }
    setAuditingAll(false)
    setTimeout(() => setBatchProgress(null), 2000)
  }

  // 7. Exportar / Importar / Limpiar Evaluaciones Locales
  const handleExportLocalJson = () => {
    const blob = new Blob(
      [
        JSON.stringify(
          {
            saved_at: new Date().toISOString(),
            note: 'Evaluaciones privadas de Sentinel (uso local, no subir a GitHub)',
            projects: fleet,
            reports,
          },
          null,
          2
        ),
      ],
      { type: 'application/json' }
    )
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `sentinel_evaluaciones_locales_${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  const handleImportLocalJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const parsed = JSON.parse(await file.text())
      if (Array.isArray(parsed.projects)) setFleet(parsed.projects)
      if (parsed.reports && typeof parsed.reports === 'object') setReports(parsed.reports)
      if (parsed.projects?.[0]) setSelectedId(parsed.projects[0].id)
    } catch {
      alert('El archivo JSON no tiene un formato válido de Sentinel.')
    }
    e.target.value = ''
  }

  const handleClearLocal = () => {
    setFleet([])
    setReports({})
    setSelectedId('')
    localStorage.removeItem(LOCAL_STORAGE_KEY)
  }

  const copySnippet = (code: string, key: string) => {
    navigator.clipboard.writeText(code)
    setCopiedKey(key)
    setTimeout(() => setCopiedKey(null), 2000)
  }

  // Estadísticas sobre las evaluaciones locales actuales
  const stats = useMemo(() => {
    const vals = fleet.map((p) => reports[p.id]).filter(Boolean) as WebQualityReport[]
    const avg = vals.length ? Math.round(vals.reduce((acc, r) => acc + r.overall_score, 0) / vals.length) : 0
    const liveOnline = vals.filter((r) => r.is_live_online).length
    const gradeA = vals.filter((r) => r.overall_score >= 80).length
    return { total: fleet.length, evaluated: vals.length, avg, liveOnline, gradeA }
  }, [fleet, reports])

  const filteredFleet = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const list = fleet.filter((p) => {
      const rep = reports[p.id]
      if (q) {
        const hay = `${p.name} ${p.stack} ${p.rel_documents_path} ${p.description}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      if (filterSource === 'evaluated') return Boolean(rep)
      if (filterSource === 'pending') return !rep
      if (filterSource === 'needs_work') return rep ? rep.overall_score < 85 : false
      return true
    })

    list.sort((a, b) => {
      const sa = reports[a.id]?.overall_score ?? -1
      const sb = reports[b.id]?.overall_score ?? -1
      if (sortMode === 'score_desc') return sb - sa
      if (sortMode === 'score_asc') return (sa === -1 ? 999 : sa) - (sb === -1 ? 999 : sb)
      return a.name.localeCompare(b.name)
    })
    return list
  }, [fleet, reports, searchQuery, filterSource, sortMode])

  const selectedProject = useMemo(
    () => fleet.find((p) => p.id === selectedId) || filteredFleet[0] || fleet[0],
    [fleet, filteredFleet, selectedId]
  )

  const selectedReport: WebQualityReport | undefined = selectedProject
    ? reports[selectedProject.id]
    : undefined

  const scoreTone = (s: number) =>
    s >= 85 ? 'text-emerald-400' : s >= 70 ? 'text-amber-400' : 'text-rose-400'

  const gradeBadgeTone = (s: number) =>
    s >= 85
      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
      : s >= 70
      ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
      : 'bg-rose-500/15 text-rose-300 border-rose-500/30'

  return (
    <div className="space-y-6">
      {/* ── Aviso de Almacenamiento 100% Local (No subido a GitHub) ── */}
      <div className="p-3.5 rounded-xl border border-emerald-500/20 bg-emerald-950/10 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5 text-slate-300">
          <HardDrive className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>
            <strong className="text-emerald-300">Modo Privado bajo Demanda:</strong> Las evaluaciones de tus páginas web se guardan{' '}
            <strong>solo en tu equipo</strong> (<code className="font-mono text-[11px]">localStorage</code> y{' '}
            <code className="font-mono text-[11px]">local_reports/</code> ignorado en Git). Nada se sube al repositorio público.
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {online && (
            <button
              onClick={handleLoadLocalDiskEvaluations}
              disabled={discovering}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-600/25 hover:bg-emerald-600/40 border border-emerald-500/30 text-emerald-200 text-[11px] font-medium transition"
            >
              <FolderGit2 className="w-3.5 h-3.5" />
              <span>Escanear ~/Documents & Guardados</span>
            </button>
          )}

          <input
            ref={importJsonRef}
            type="file"
            accept=".json"
            onChange={handleImportLocalJson}
            className="hidden"
          />
          <button
            onClick={() => importJsonRef.current?.click()}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg border border-white/10 bg-black/40 text-slate-300 hover:text-white text-[11px] transition"
            title="Cargar archivo .json de evaluaciones guardadas en tu ordenador"
          >
            <Upload className="w-3 h-3" />
            <span>Importar .json</span>
          </button>

          {fleet.length > 0 && (
            <>
              <button
                onClick={handleExportLocalJson}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg border border-white/10 bg-black/40 text-slate-300 hover:text-white text-[11px] transition"
                title="Guardar respaldo local .json de tus evaluaciones"
              >
                <Download className="w-3 h-3" />
                <span>Guardar .json</span>
              </button>
              <button
                onClick={handleClearLocal}
                className="flex items-center gap-1 px-2 py-1 rounded-lg border border-rose-500/20 bg-rose-950/20 text-rose-300 hover:bg-rose-950/40 text-[11px] transition"
                title="Limpiar lista local del navegador"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* ── Panel de Descubrimiento & Entrada Rápida (GitHub / URL / Archivo Local) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <form onSubmit={handleDiscoverGitHub} className="lg:col-span-5 panel p-3.5 flex gap-2 items-center">
          <GitBranch className="w-4 h-4 text-cyan-400 shrink-0" />
          <input
            type="text"
            value={githubUser}
            onChange={(e) => setGithubUser(e.target.value)}
            placeholder="Usuario de GitHub para listar sus webs…"
            className="flex-1 px-2.5 py-1.5 bg-slate-950/80 border border-white/[0.1] rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 font-mono"
          />
          <button
            type="submit"
            disabled={discovering || !githubUser.trim()}
            className="px-3 py-1.5 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shrink-0 transition"
          >
            <RefreshCw className={`w-3 h-3 ${discovering ? 'animate-spin' : ''}`} />
            <span>Descubrir</span>
          </button>
        </form>

        <form onSubmit={handleAddCustomUrl} className="lg:col-span-5 panel p-3.5 flex gap-2 items-center">
          <Globe className="w-4 h-4 text-indigo-400 shrink-0" />
          <input
            type="text"
            value={customUrl}
            onChange={(e) => setCustomUrl(e.target.value)}
            placeholder="https://tu-web.github.io o localhost:5173…"
            className="flex-1 px-2.5 py-1.5 bg-slate-950/80 border border-white/[0.1] rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 font-mono"
          />
          <button
            type="submit"
            disabled={!customUrl.trim()}
            className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-lg text-xs font-semibold flex items-center gap-1 shrink-0 transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Evaluar URL</span>
          </button>
        </form>

        <div className="lg:col-span-2 panel p-3.5 flex items-center justify-center">
          <input
            ref={htmlFileInputRef}
            type="file"
            accept=".html,.htm"
            onChange={handleLocalHtmlUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => htmlFileInputRef.current?.click()}
            className="w-full py-1.5 px-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 text-xs font-medium flex items-center justify-center gap-1.5 transition"
            title="Auditar un archivo index.html de tus Documentos directamente en el navegador"
          >
            <FolderGit2 className="w-3.5 h-3.5" />
            <span>Abrir HTML Local</span>
          </button>
        </div>
      </div>

      {/* ── Estado Inicial Limpio (Cuando aún no se han cargado webs) ── */}
      {fleet.length === 0 ? (
        <div className="panel p-10 text-center space-y-4 border border-white/[0.08]">
          <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 border border-cyan-500/25 flex items-center justify-center mx-auto text-cyan-400">
            <Sparkles className="w-6 h-6" />
          </div>
          <div className="space-y-1.5 max-w-xl mx-auto">
            <h3 className="text-sm font-bold text-white">
              Verificador de Calidad Web en 5 Pilares (Listo para Analizar a Futuro)
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Conecta tu usuario de GitHub arriba, evalúa una URL puntual, abre un <code className="font-mono">index.html</code> de tus Documentos,
              {online
                ? ' o pulsa «Escanear ~/Documents & Guardados» para cargar tus proyectos locales.'
                : ' o arranca el motor local (:8765) para escanear automáticamente toda tu carpeta ~/Documents.'}
            </p>
          </div>
          {online && (
            <button
              onClick={handleLoadLocalDiskEvaluations}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold transition"
            >
              <FolderGit2 className="w-4 h-4" />
              <span>Cargar Mis Webs Locales (~/Documents)</span>
            </button>
          )}
        </div>
      ) : (
        <>
          {/* ── KPIs de la Sesión Local ── */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            <div className="panel p-4 border border-cyan-500/20 bg-cyan-950/10">
              <div className="text-[10px] font-mono uppercase text-cyan-300/80">Webs en Lista</div>
              <div className="text-2xl font-black font-mono text-white mt-1">{stats.total}</div>
              <div className="text-[10px] text-slate-400 mt-0.5">{stats.evaluated} evaluadas</div>
            </div>

            <div className="panel p-4">
              <div className="text-[10px] font-mono uppercase text-slate-400">Nota Media</div>
              <div className={`text-2xl font-black font-mono mt-1 ${stats.evaluated ? scoreTone(stats.avg) : 'text-slate-500'}`}>
                {stats.evaluated ? stats.avg : '—'}
                {stats.evaluated > 0 && <span className="text-xs text-slate-500">/100</span>}
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">5 Pilares Ponderados</div>
            </div>

            <div className="panel p-4">
              <div className="text-[10px] font-mono uppercase text-slate-400">Online Verificadas</div>
              <div className="text-2xl font-black font-mono text-emerald-400 mt-1">{stats.liveOnline}</div>
              <div className="text-[10px] text-slate-500 mt-0.5">HTTP 200 OK</div>
            </div>

            <div className="panel p-4">
              <div className="text-[10px] font-mono uppercase text-slate-400">Calidad A / A+</div>
              <div className="text-2xl font-black font-mono text-cyan-300 mt-1">{stats.gradeA}</div>
              <div className="text-[10px] text-slate-500 mt-0.5">Score ≥ 80</div>
            </div>

            <div className="panel p-4 flex flex-col justify-between">
              <div className="text-[10px] font-mono uppercase text-slate-400">Acción en Lote</div>
              <button
                onClick={handleAuditAll}
                disabled={auditingAll}
                className="mt-1 w-full py-1.5 px-3 rounded-lg bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${auditingAll ? 'animate-spin' : ''}`} />
                <span>
                  {auditingAll && batchProgress
                    ? `${batchProgress.done}/${batchProgress.total}…`
                    : 'Auditar Lista'}
                </span>
              </button>
            </div>
          </div>

          {/* ── Barra de Búsqueda y Filtros ── */}
          <div className="panel p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <div className="relative flex-1 min-w-[180px] max-w-xs">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filtrar proyectos…"
                  className="w-full pl-8 pr-3 py-1.5 bg-slate-950/80 border border-white/[0.1] rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div className="flex items-center gap-1 bg-black/40 p-1 rounded-lg border border-white/[0.08] text-[11px]">
                {(
                  [
                    ['all', 'Todas'],
                    ['evaluated', 'Evaluadas'],
                    ['pending', 'Sin Evaluar'],
                    ['needs_work', 'A Mejorar (<85)'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    onClick={() => setFilterSource(id)}
                    className={`px-2.5 py-1 rounded-md transition ${
                      filterSource === id
                        ? 'bg-cyan-500/20 text-cyan-300 font-semibold border border-cyan-500/30'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={() =>
                setSortMode((m) =>
                  m === 'score_desc' ? 'score_asc' : m === 'score_asc' ? 'name' : 'score_desc'
                )
              }
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/[0.08] bg-black/40 text-xs text-slate-300 hover:text-white transition"
            >
              <ArrowUpDown className="w-3.5 h-3.5 text-cyan-400" />
              <span>
                {sortMode === 'score_desc'
                  ? 'Mejores primero'
                  : sortMode === 'score_asc'
                  ? 'Prioridad mejora'
                  : 'A–Z'}
              </span>
            </button>
          </div>

          {/* ── Vista Maestro-Detalle ── */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-5 space-y-2 max-h-[720px] overflow-y-auto pr-1">
              {filteredFleet.map((proj) => {
                const rep = reports[proj.id]
                const score = rep?.overall_score
                const isSelected = selectedProject?.id === proj.id
                const isScanning = auditingId === proj.id

                return (
                  <div
                    key={proj.id}
                    onClick={() => setSelectedId(proj.id)}
                    className={`panel p-3.5 cursor-pointer transition border ${
                      isSelected
                        ? 'border-cyan-400/50 bg-cyan-950/20 shadow-[0_0_20px_rgba(6,182,212,0.12)]'
                        : 'border-white/[0.06] hover:border-white/[0.16] hover:bg-white/[0.02]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              rep ? (rep.is_live_online ? 'bg-emerald-400' : 'bg-amber-400') : 'bg-slate-600'
                            }`}
                          />
                          <span className="text-xs font-bold text-white truncate">{proj.name}</span>
                          <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-white/[0.05] text-slate-300 truncate">
                            {proj.stack}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[10px] text-slate-400 font-mono">
                          {proj.rel_documents_path && (
                            <span className="flex items-center gap-1 truncate max-w-[200px]">
                              <FolderGit2 className="w-3 h-3 text-amber-400/80 shrink-0" />
                              {proj.rel_documents_path.replace('~/Documents/', '')}
                            </span>
                          )}
                          {proj.has_github && (
                            <span className="flex items-center gap-1 text-cyan-300/80">
                              <GitBranch className="w-3 h-3 shrink-0" />
                              GitHub
                            </span>
                          )}
                        </div>
                      </div>

                      {rep && score !== undefined ? (
                        <div className="flex items-center gap-2 shrink-0">
                          <div className="text-right">
                            <div className={`text-sm font-black font-mono ${scoreTone(score)}`}>{score}</div>
                            <div className="text-[9px] text-slate-500 font-mono">/100</div>
                          </div>
                          <span className={`px-2 py-1 rounded-lg text-xs font-mono font-bold border ${gradeBadgeTone(score)}`}>
                            {rep.grade}
                          </span>
                        </div>
                      ) : (
                        <button
                          onClick={(ev) => {
                            ev.stopPropagation()
                            handleAuditSingle(proj)
                          }}
                          disabled={isScanning}
                          className="px-2.5 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-cyan-300 text-[10px] font-mono shrink-0"
                        >
                          {isScanning ? 'Auditando…' : 'Evaluar'}
                        </button>
                      )}
                    </div>

                    {rep && (
                      <div className="grid grid-cols-5 gap-1.5 mt-2.5 pt-2 border-t border-white/[0.05] text-[9px] font-mono text-slate-400">
                        {[
                          ['SEG', rep.pillars.security],
                          ['SEO', rep.pillars.seo],
                          ['UX', rep.pillars.accessibility],
                          ['VEL', rep.pillars.performance],
                          ['WEB', rep.pillars.deploy],
                        ].map(([lbl, val]) => (
                          <div key={lbl as string}>
                            <div className="flex justify-between mb-0.5">
                              <span>{lbl}</span>
                              <span className={scoreTone(val as number)}>{val}</span>
                            </div>
                            <div className="h-1 rounded-full bg-slate-800 overflow-hidden">
                              <div
                                className={`h-full ${
                                  (val as number) >= 85
                                    ? 'bg-emerald-400'
                                    : (val as number) >= 70
                                    ? 'bg-amber-400'
                                    : 'bg-rose-400'
                                }`}
                                style={{ width: `${val}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>

            <div className="lg:col-span-7 space-y-4">
              {selectedProject ? (
                <div className="panel p-6 space-y-6 border border-white/[0.09]">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-lg font-bold text-white">{selectedProject.name}</h3>
                        {selectedReport && (
                          <span
                            className={`px-2.5 py-0.5 rounded-lg text-xs font-mono font-bold border ${gradeBadgeTone(
                              selectedReport.overall_score
                            )}`}
                          >
                            Nota {selectedReport.grade} · {selectedReport.overall_score}/100
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-slate-300 font-medium">
                        {selectedReport ? selectedReport.verdict : 'Proyecto listo para evaluar bajo demanda.'}
                      </p>

                      <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] font-mono text-slate-400">
                        {selectedProject.rel_documents_path && (
                          <span className="flex items-center gap-1 text-amber-300/90">
                            <FolderGit2 className="w-3.5 h-3.5" />
                            {selectedProject.rel_documents_path}
                          </span>
                        )}
                        {selectedProject.repo_url && (
                          <a
                            href={selectedProject.repo_url}
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-center gap-1 text-slate-300 hover:text-cyan-300 underline decoration-white/20"
                          >
                            <GitBranch className="w-3.5 h-3.5" />
                            Repositorio
                            <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        )}
                        {selectedProject.pages_url && (
                          <a
                            href={selectedProject.pages_url}
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-center gap-1 text-cyan-400 hover:text-cyan-300 underline decoration-cyan-500/30"
                          >
                            <Globe className="w-3.5 h-3.5" />
                            Abrir Web
                            <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        )}
                      </div>
                    </div>

                    <button
                      onClick={() => handleAuditSingle(selectedProject)}
                      disabled={auditingId === selectedProject.id}
                      className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white text-xs font-semibold transition shrink-0"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${auditingId === selectedProject.id ? 'animate-spin' : ''}`}
                      />
                      <span>{selectedReport ? 'Re-Auditar Ahora' : 'Ejecutar Evaluación'}</span>
                    </button>
                  </div>

                  {selectedReport ? (
                    <>
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                        {[
                          { key: 'security', label: 'Seguridad', val: selectedReport.pillars.security, icon: Shield },
                          { key: 'seo', label: 'SEO & Social', val: selectedReport.pillars.seo, icon: Sparkles },
                          { key: 'a11y', label: 'UX & Mobile', val: selectedReport.pillars.accessibility, icon: Eye },
                          { key: 'perf', label: 'Rendimiento', val: selectedReport.pillars.performance, icon: Gauge },
                          { key: 'dep', label: 'Despliegue', val: selectedReport.pillars.deploy, icon: Rocket },
                        ].map(({ key, label, val, icon: Icon }) => (
                          <div key={key} className="p-3 rounded-xl bg-black/40 border border-white/[0.06] space-y-1">
                            <div className="flex items-center justify-between text-[10px] text-slate-400">
                              <span>{label}</span>
                              <Icon className="w-3.5 h-3.5 text-cyan-400/80" />
                            </div>
                            <div className={`text-lg font-black font-mono ${scoreTone(val)}`}>{val}/100</div>
                          </div>
                        ))}
                      </div>

                      {selectedReport.recommendations && selectedReport.recommendations.length > 0 && (
                        <div className="space-y-3">
                          <div className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
                            <Code2 className="w-4 h-4" />
                            <span>Mejoras Listas para Copiar</span>
                          </div>
                          {selectedReport.recommendations.map((rec, idx) => {
                            const cKey = `${selectedProject.id}-rec-${idx}`
                            return (
                              <div
                                key={cKey}
                                className="p-3.5 rounded-xl bg-cyan-950/15 border border-cyan-500/25 space-y-2"
                              >
                                <div className="flex items-center justify-between gap-2 text-xs">
                                  <div>
                                    <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 mr-2">
                                      {rec.pillar}
                                    </span>
                                    <span className="font-semibold text-white">{rec.title}</span>
                                  </div>
                                  <button
                                    onClick={() => copySnippet(rec.snippet, cKey)}
                                    className="flex items-center gap-1 text-[11px] font-mono text-cyan-300 hover:text-white px-2 py-0.5 rounded bg-black/40 border border-white/10 shrink-0"
                                  >
                                    {copiedKey === cKey ? (
                                      <Check className="w-3 h-3 text-emerald-400" />
                                    ) : (
                                      <Copy className="w-3 h-3" />
                                    )}
                                    <span>{copiedKey === cKey ? 'Copiado' : 'Copiar'}</span>
                                  </button>
                                </div>
                                <pre className="p-2.5 rounded-lg bg-black/70 border border-white/[0.06] text-[10px] font-mono text-slate-300 overflow-x-auto whitespace-pre-wrap">
                                  <code>{rec.snippet}</code>
                                </pre>
                              </div>
                            )
                          })}
                        </div>
                      )}

                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs font-semibold text-slate-300">
                          <span className="flex items-center gap-1.5">
                            <Layers className="w-3.5 h-3.5 text-slate-400" />
                            Checklist Técnico Verificado ({selectedReport.checks.length} controles)
                          </span>
                          <span className="text-[10px] font-mono text-slate-500">
                            Fuente: {selectedReport.html_analyzed}
                          </span>
                        </div>

                        <div className="space-y-1.5 max-h-80 overflow-y-auto pr-1">
                          {[...selectedReport.checks]
                            .sort((a, b) => {
                              const order = { fail: 0, warn: 1, pass: 2 }
                              return order[a.status] - order[b.status]
                            })
                            .map((chk, idx) => (
                              <div
                                key={idx}
                                className={`p-2.5 rounded-xl border flex items-start gap-2.5 text-xs ${
                                  chk.status === 'fail'
                                    ? 'border-rose-500/30 bg-rose-950/15'
                                    : chk.status === 'warn'
                                    ? 'border-amber-500/25 bg-amber-950/10'
                                    : 'border-white/[0.05] bg-black/30'
                                }`}
                              >
                                {chk.status === 'fail' ? (
                                  <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                                ) : chk.status === 'warn' ? (
                                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                                ) : (
                                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                                )}
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-2">
                                    <span className="text-[9px] uppercase font-mono px-1.5 py-0.1 rounded bg-white/[0.06] text-slate-300">
                                      {chk.pillar}
                                    </span>
                                    <span className="font-semibold text-white">{chk.title}</span>
                                  </div>
                                  <p className="text-[11px] text-slate-400 mt-0.5 break-words">{chk.detail}</p>
                                </div>
                              </div>
                            ))}
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="p-8 text-center text-xs text-slate-400 bg-black/30 rounded-xl border border-white/[0.05]">
                      Pulsa <strong>«Ejecutar Evaluación»</strong> arriba a la derecha para auditar esta página web ahora mismo.
                    </div>
                  )}
                </div>
              ) : null}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
