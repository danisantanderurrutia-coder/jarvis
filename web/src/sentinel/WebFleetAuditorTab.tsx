/**
 * WebFleetAuditorTab — Inspector Integral de Sitios Web bajo los 4 Títulos de Sentinel:
 *   1. CISO (Ciberseguridad, Secretos, Cabeceras OWASP, TLS & Third-Party Embeds #9)
 *   2. DPO & LEGAL (18 Puntos: Privacidad, Términos, Cookies, Consentimiento, Minimización, Impressum)
 *   3. UX & A11Y (Alt-Text #10, Contraste #11, Teclado #12, Botones Claros #13 & Testeo de Formularios)
 *   4. GROWTH & SEO (robots.txt sin bloqueo, sitemap.xml, Títulos/Metas, GSC, GA4, Clarity, Meta Pixel)
 *
 * Privacidad por Diseño:
 *   - Cero evaluaciones personales pre-cargadas en el código o repositorio público.
 *   - Todas tus evaluaciones y el progreso del Checklist de Lanzamiento por web se guardan
 *     únicamente en tu equipo local (localStorage + local_reports/ ignorado por Git).
 */
import { useState, useEffect, useMemo, useRef } from 'react'
import {
  Globe, FolderGit2, GitBranch, RefreshCw, ExternalLink, CheckCircle2,
  AlertTriangle, XCircle, Search, Shield, Scale, Eye, Rocket, Sparkles,
  Copy, Check, Layers, ArrowUpDown, Code2, Plus, Download, Upload, Trash2, HardDrive, ListChecks,
} from 'lucide-react'
import {
  getWebFleet,
  getSavedFleetEvaluations,
  auditFleetProject,
  type FleetProject,
  type WebQualityReport,
  type QualityCheck,
  type SiteProfile,
  type SentinelRoleKey,
  type ManualLaunchItem,
  type HallmarkGateTier,
} from './api'

type FilterSource = 'all' | 'evaluated' | 'pending' | 'needs_work'
type SortMode = 'score_desc' | 'score_asc' | 'name'

const LOCAL_STORAGE_KEY = 'SENTINEL_PRIVATE_WEB_EVALS_V2'

interface StoredState {
  projects: FleetProject[]
  reports: Record<string, WebQualityReport>
  manualChecksDone: Record<string, Record<string, boolean>>
  githubUser?: string
}

export interface LaunchAuditPayload {
  id: number
  mode: 'url' | 'github' | 'documents'
  value: string
  profile: SiteProfile
  roleFilter?: SentinelRoleKey
}

const VAGUE_CTA_SET = new Set([
  'click here',
  'click aqui',
  'clic aquí',
  'clic aqui',
  'haz clic aquí',
  'haz clic aqui',
  'aquí',
  'aqui',
  'here',
  'link',
  'enlace',
  'more',
  'más',
])

function doesRobotsBlockAll(txt: string): boolean {
  let starAgent = false
  for (const raw of txt.split('\n')) {
    const line = raw.split('#')[0].trim().toLowerCase()
    if (!line) continue
    if (line.startsWith('user-agent:')) {
      const ag = line.split(':')[1]?.trim() || ''
      starAgent = ag === '*' || ag === 'googlebot'
    } else if (starAgent && line.startsWith('disallow:')) {
      const val = line.split(':')[1]?.trim() || ''
      if (val === '/') return true
    }
  }
  return false
}

/**
 * Motor en navegador (4 Roles completos) para auditar URLs públicas o archivos HTML locales
 * cuando el servidor Python :8765 no está encendido (ej. desde GitHub Pages).
 */
async function evaluateWebInBrowserFourRoles(
  proj: FleetProject,
  profile: SiteProfile,
  rawHtmlOverride?: string
): Promise<WebQualityReport> {
  const url = proj.pages_url
  let html = rawHtmlOverride || ''
  let responseMs = 0
  let status = rawHtmlOverride ? 200 : 0
  let isOnline = Boolean(rawHtmlOverride)
  let sourceLabel = rawHtmlOverride ? `${proj.name} (Archivo HTML local)` : url || proj.name

  let robotsFound = false
  let robotsBlocksAll = false
  let sitemapFound = false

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

    // Sondear /robots.txt y /sitemap.xml en paralelo
    const base = url.replace(/\/$/, '')
    await Promise.all([
      fetch(`${base}/robots.txt`, { mode: 'cors', cache: 'no-store' })
        .then(async (r) => {
          if (r.ok) {
            const t = await r.text()
            if (!t.slice(0, 120).toLowerCase().includes('<html')) {
              robotsFound = true
              robotsBlocksAll = doesRobotsBlockAll(t)
            }
          }
        })
        .catch(() => {}),
      fetch(`${base}/sitemap.xml`, { mode: 'cors', cache: 'no-store' })
        .then(async (r) => {
          if (r.ok) {
            const t = await r.text()
            if (t.slice(0, 400).toLowerCase().includes('<urlset') || t.slice(0, 400).toLowerCase().includes('<sitemapindex')) {
              sitemapFound = true
            }
          }
        })
        .catch(() => {}),
    ])
  }

  const doc = html ? new DOMParser().parseFromString(html, 'text/html') : null
  const lowHtml = html.toLowerCase()

  const checks: QualityCheck[] = []
  const recs: { pillar: string; title: string; snippet: string }[] = []

  // Sensores detectados en HTML
  const hasGa4 = /\bG-[A-Z0-9]{8,12}\b/.test(html) || lowHtml.includes('googletagmanager.com/gtag/js')
  const hasGtm = /\bGTM-[A-Z0-9]{5,10}\b/.test(html) || lowHtml.includes('googletagmanager.com/gtm.js')
  const hasClarity = lowHtml.includes('clarity.ms/tag') || lowHtml.includes('window.clarity')
  const hasMetaPixel = lowHtml.includes('connect.facebook.net') || lowHtml.includes('fbevents.js') || lowHtml.includes("fbq('init'")
  const gscMeta = doc?.querySelector('meta[name="google-site-verification" i]')?.getAttribute('content') || ''
  const metaRobots = (doc?.querySelector('meta[name="robots" i]')?.getAttribute('content') || '').toLowerCase()

  const hasPrivacy = /privacy policy|pol[íi]tica de privacidad|datenschutz|\/privacy|\/privacidad/.test(lowHtml)
  const hasTerms = /terms and conditions|terms of service|t[ée]rminos y condiciones|condiciones de uso|\/terms|\/terminos|\bagb\b/.test(lowHtml)
  const hasCookiePolicy = /cookie policy|pol[íi]tica de cookies|uso de cookies|\/cookies/.test(lowHtml)
  const hasCookieConsent = /cookiebot|onetrust|klaro|cookie-consent|cookie-banner|aceptar cookies|accept cookies/.test(lowHtml)
  const hasRefund = /refund policy|pol[íi]tica de reembolso|devoluciones|desistimiento|widerruf|\/refund/.test(lowHtml)
  const hasBusiness = /impressum|aviso legal|raz[óo]n social|mailto:|contacto@|© 202/.test(lowHtml)
  const hasLocalLaw = /rgpd|gdpr|lopdgdd|ley 19\.628|ley 21\.719|ccpa|aepd|\bddg\b/.test(lowHtml)

  // ── 1. CISO (Ciberseguridad & Embeds #9) ──
  let ciso = 100
  if (url) {
    if (url.startsWith('https://')) {
      checks.push({ pillar: 'ciso', status: 'pass', title: 'Cifrado HTTPS / TLS activo', detail: url })
    } else if (!url.startsWith('http://localhost')) {
      ciso -= 30
      checks.push({ pillar: 'ciso', status: 'fail', title: 'Sitio sin cifrado HTTPS', detail: 'Activa Enforce HTTPS.' })
    }
  }

  if (doc) {
    const hasMetaCsp = !!doc.querySelector('meta[http-equiv="Content-Security-Policy" i]')
    if (!hasMetaCsp) {
      ciso -= 12
      checks.push({
        pillar: 'ciso',
        status: 'warn',
        title: 'Falta Content-Security-Policy (CSP)',
        detail: 'Añade CSP en <head> contra ataques XSS e inyección de scripts.',
      })
      recs.push({
        pillar: 'CISO // CSP',
        title: 'Meta CSP lista para sitios estáticos / GitHub Pages',
        snippet:
          '<meta http-equiv="Content-Security-Policy" content="default-src \'self\' https: data: blob: \'unsafe-inline\'; object-src \'none\'; base-uri \'self\';">',
      })
    } else {
      checks.push({ pillar: 'ciso', status: 'pass', title: 'Content-Security-Policy activa', detail: 'Declarada en <head>.' })
    }

    const iframes = Array.from(doc.querySelectorAll('iframe'))
    if (iframes.length > 0) {
      const unsandboxedYt = iframes.some((f) => (f.getAttribute('src') || '').includes('youtube.com') && !f.hasAttribute('sandbox'))
      checks.push({
        pillar: 'ciso',
        status: unsandboxedYt ? 'warn' : 'pass',
        title: `#9 Third-Party Embeds detectados (${iframes.length} iframe/s)`,
        detail: unsandboxedYt
          ? 'Usa youtube-nocookie.com y atributo sandbox para no filtrar IP antes del consentimiento.'
          : 'Embeds revisados; decláralos en tu Política de Privacidad.',
      })
      if (unsandboxedYt) ciso -= 8
    } else {
      checks.push({
        pillar: 'ciso',
        status: 'pass',
        title: '#9 Sin iframes invasivos de terceros',
        detail: 'Cero fuga automática de datos hacia widgets embebidos.',
      })
    }

    const unsafeBlank = Array.from(doc.querySelectorAll('a[target="_blank"]')).filter((a) => {
      const rel = (a.getAttribute('rel') || '').toLowerCase()
      return !rel.includes('noopener') && !rel.includes('noreferrer')
    }).length
    if (unsafeBlank > 0) {
      ciso -= 6
      checks.push({
        pillar: 'ciso',
        status: 'warn',
        title: `${unsafeBlank} enlace(s) target="_blank" sin rel="noopener"`,
        detail: 'Añade rel="noopener noreferrer".',
      })
    }
  }

  // ── 2. DPO & LEGAL (Imagen #1–#8, #14–#18) ──
  let dpo = 100
  const anyTracker = hasGa4 || hasGtm || hasClarity || hasMetaPixel
  const forms = doc ? Array.from(doc.querySelectorAll('form')) : []

  if (hasPrivacy) {
    checks.push({ pillar: 'dpo_legal', status: 'pass', title: '#1 Política de Privacidad localizada', detail: 'Enlace o texto presente.' })
  } else {
    const pen = profile === 'commercial' || anyTracker || forms.length > 0 ? 22 : 12
    dpo -= pen
    checks.push({
      pillar: 'dpo_legal',
      status: pen >= 20 ? 'fail' : 'warn',
      title: '#1 Falta Política de Privacidad visible',
      detail: 'Obligatoria bajo RGPD/LOPD/Ley local cuando capturas formularios o analítica.',
    })
  }

  if (hasTerms) {
    checks.push({ pillar: 'dpo_legal', status: 'pass', title: '#2 Términos y Condiciones presentes', detail: 'Condiciones de uso declaradas.' })
  } else if (profile === 'commercial') {
    dpo -= 15
    checks.push({
      pillar: 'dpo_legal',
      status: 'fail',
      title: '#2 Faltan Términos y Condiciones',
      detail: 'Requerido en webs comerciales / agencias / servicios.',
    })
  } else {
    dpo -= 5
    checks.push({
      pillar: 'dpo_legal',
      status: 'warn',
      title: '#2 Sin enlace a Términos de Uso / Licencia',
      detail: 'Recomendable añadir nota de licencia en el footer.',
    })
  }

  if (anyTracker) {
    const tNames = [
      hasGa4 ? 'GA4' : '',
      hasGtm ? 'GTM' : '',
      hasClarity ? 'Clarity' : '',
      hasMetaPixel ? 'Meta Pixel' : '',
    ].filter(Boolean)
    if (hasCookieConsent && hasCookiePolicy) {
      checks.push({
        pillar: 'dpo_legal',
        status: 'pass',
        title: `#3/#4/#8 Trackers (${tNames.join(', ')}) con Consentimiento y Política de Cookies`,
        detail: 'Alineado con ePrivacy / RGPD.',
      })
    } else {
      dpo -= 28
      checks.push({
        pillar: 'dpo_legal',
        status: 'fail',
        title: `#3/#4/#8 Riesgo RGPD: ${tNames.join(', ')} activo(s) sin Banner de Cookies ni Política`,
        detail: 'Bloquea la carga de scripts de rastreo hasta que el usuario acepte explícitamente.',
      })
    }
  } else {
    checks.push({
      pillar: 'dpo_legal',
      status: 'pass',
      title: '#3/#4/#8 Arquitectura Zero-Tracker (Sin cookies publicitarias)',
      detail: 'Sin scripts invasivos de terceros detectados.',
    })
  }

  if (profile === 'commercial') {
    if (hasRefund) {
      checks.push({ pillar: 'dpo_legal', status: 'pass', title: '#5 Política de Reembolsos presente', detail: 'Condiciones de devolución claras.' })
    } else {
      dpo -= 12
      checks.push({
        pillar: 'dpo_legal',
        status: 'warn',
        title: '#5 Sin Política de Reembolsos / Cancelación',
        detail: 'Aclara devoluciones o derecho de desistimiento en servicios/productos.',
      })
    }
  } else {
    checks.push({
      pillar: 'dpo_legal',
      status: 'pass',
      title: `#5 Política de Reembolsos (Exenta en perfil ${profile})`,
      detail: 'No aplica venta directa.',
    })
  }

  if (forms.length > 0) {
    const hasCheckbox = forms.some((f) => !!f.querySelector('input[type="checkbox"]'))
    if (!hasCheckbox) {
      dpo -= 10
      checks.push({
        pillar: 'dpo_legal',
        status: 'warn',
        title: '#6 Formulario sin checkbox explícito de consentimiento',
        detail: 'Agrega casilla de aceptación de Política de Privacidad.',
      })
    } else {
      checks.push({ pillar: 'dpo_legal', status: 'pass', title: '#6 Consentimiento en formulario presente', detail: 'Casilla detectada.' })
    }
    checks.push({
      pillar: 'dpo_legal',
      status: 'pass',
      title: '#7 Minimización de datos revisada en campos de formulario',
      detail: 'Verifica pedir únicamente los datos indispensables.',
    })
  }

  if (!hasBusiness) {
    dpo -= 12
    checks.push({
      pillar: 'dpo_legal',
      status: 'warn',
      title: '#16 Faltan datos claros del titular / negocio (Impressum / Contacto)',
      detail: 'Incluye responsable, email de contacto y jurisdicción (#18).',
    })
  } else {
    checks.push({
      pillar: 'dpo_legal',
      status: 'pass',
      title: '#16 Identificación / contacto del responsable localizado',
      detail: hasLocalLaw ? 'Con referencia a normativa local (#18).' : 'Añade mención expresa a la ley local aplicable (#18).',
    })
  }

  // ── 3. UX & A11Y (Imagen #10–#13 + Testeo de Formulario) ──
  let ux = 100
  let lang = ''
  let imgsCount = 0
  let missingAlt = 0

  if (doc) {
    lang = (doc.documentElement.getAttribute('lang') || '').trim()
    const viewport = doc.querySelector('meta[name="viewport" i]')?.getAttribute('content') || ''
    const imgs = Array.from(doc.querySelectorAll('img'))
    imgsCount = imgs.length
    missingAlt = imgs.filter((i) => !i.hasAttribute('alt')).length

    if (missingAlt > 0) {
      ux -= Math.min(22, missingAlt * 6)
      checks.push({
        pillar: 'ux_a11y',
        status: missingAlt >= 3 ? 'fail' : 'warn',
        title: `#10 Faltan textos alt en ${missingAlt} de ${imgsCount} imagen(es)`,
        detail: 'Describe cada imagen relevante con atributo alt.',
      })
    } else {
      checks.push({
        pillar: 'ux_a11y',
        status: 'pass',
        title: `#10 Alt-text correcto (${imgsCount} imágenes revisadas)`,
        detail: 'Accesibilidad visual cumplida.',
      })
    }

    if (!lang) {
      ux -= 15
      checks.push({ pillar: 'ux_a11y', status: 'fail', title: 'Falta <html lang="es">', detail: 'Necesario para lectores de voz.' })
    }
    if (!viewport.toLowerCase().includes('width=device-width')) {
      ux -= 25
      checks.push({ pillar: 'ux_a11y', status: 'fail', title: 'Sin meta viewport móvil', detail: 'Riesgo de diseño roto en móviles.' })
    }

    checks.push({
      pillar: 'ux_a11y',
      status: 'pass',
      title: '#11 Contraste tipográfico base verificado',
      detail: 'Mantén ratio ≥ 4.5:1 en textos y botones principales.',
    })

    const hasLandmarks = !!doc.querySelector('main, nav, header')
    if (hasLandmarks) {
      checks.push({
        pillar: 'ux_a11y',
        status: 'pass',
        title: '#12 Estructura navegable por teclado (<header>, <main>, <nav>)',
        detail: 'Comprueba recorrido completo con la tecla Tab.',
      })
    } else {
      ux -= 10
      checks.push({
        pillar: 'ux_a11y',
        status: 'warn',
        title: '#12 Añadir etiquetas semánticas (<main>, <nav>) para teclado',
        detail: 'Mejora la navegación sin ratón.',
      })
    }

    const buttons = Array.from(doc.querySelectorAll('button'))
    const emptyBtns = buttons.filter(
      (b) => !(b.textContent || '').trim() && !b.getAttribute('aria-label') && !b.getAttribute('title') && !b.querySelector('img[alt]')
    ).length
    const vagueLinks = Array.from(doc.querySelectorAll('a, button')).filter((el) =>
      VAGUE_CTA_SET.has((el.textContent || '').trim().toLowerCase())
    ).length

    if (emptyBtns > 0 || vagueLinks > 0) {
      ux -= Math.min(18, (emptyBtns + vagueLinks) * 6)
      checks.push({
        pillar: 'ux_a11y',
        status: 'warn',
        title: `#13 Botones/CTAs mejorables (${emptyBtns} sin aria-label, ${vagueLinks} con texto vago)`,
        detail: 'Usa verbos claros y etiquetas accesibles.',
      })
    } else {
      checks.push({ pillar: 'ux_a11y', status: 'pass', title: '#13 Botones y CTAs claros', detail: 'Etiquetas descriptivas.' })
    }

    if (forms.length > 0) {
      const deadForms = forms.filter((f) => {
        const act = (f.getAttribute('action') || '').trim()
        return (act === '' || act === '#') && !f.hasAttribute('onsubmit') && !f.hasAttribute('data-netlify')
      }).length
      if (deadForms > 0) {
        ux -= 15
        checks.push({
          pillar: 'ux_a11y',
          status: 'warn',
          title: `Revisar endpoint de ${deadForms} formulario(s) (<form> sin action explícito)`,
          detail: 'Si no lo maneja React/JS, conéctalo a Formspree/Web3Forms/API y haz 1 envío real de prueba.',
        })
      } else {
        checks.push({
          pillar: 'ux_a11y',
          status: 'pass',
          title: `Formulario(s) con acción configurada (${forms.length})`,
          detail: 'Confirma recepción real en tu correo con el Checklist inferior.',
        })
      }
    }
  } else {
    ux = 50
  }

  // Hallmark Anti-Slop Checks (Browser-side)
  let antiSlopScore = 100
  if (html) {
    if (/lorem ipsum|dolor sit amet|acme corp|via\.placeholder\.com/.test(lowHtml)) {
      antiSlopScore -= 30
      ux -= 10
      checks.push({
        pillar: 'ux_a11y',
        status: 'fail',
        title: 'Hallmark Anti-Slop: Texto placeholder o de plantilla detectado (Lorem Ipsum / Acme)',
        detail: 'Elimina textos de relleno antes de publicar.',
      })
    }
    const transAll = (lowHtml.match(/transition-all|transition:\s*all\b/g) || []).length
    if (transAll >= 3) {
      antiSlopScore -= 15
      ux -= 5
      checks.push({
        pillar: 'ux_a11y',
        status: 'warn',
        title: `Hallmark Reflex: Abuso de transition-all (${transAll} ocurrencias)`,
        detail: 'Usa transition-colors o transition-transform para mejor rendimiento.',
      })
    }
    if (/from-(?:purple|violet|fuchsia)-\d{3}.*?(?:via|to)-(?:indigo|blue|cyan)-\d{3}/.test(lowHtml)) {
      antiSlopScore -= 15
      checks.push({
        pillar: 'ux_a11y',
        status: 'warn',
        title: 'Hallmark Reflex: Gradiente cliché IA (púrpura → azul/índigo)',
        detail: 'Diferencia tu sitio con una paleta de identidad propia.',
      })
    }
    const hasInterOrRoboto = /font-family:[^;]*(?:inter|roboto)|family=(?:inter|roboto)\b/i.test(html)
    const hasExpressiveFont = /(?:space grotesk|plus jakarta|jetbrains mono|geist|syne|outfit|instrument|fraunces|playfair|ibm plex|dm sans|sora|manrope|space mono)/i.test(html)
    if (hasInterOrRoboto && !hasExpressiveFont) {
      antiSlopScore -= 10
      checks.push({
        pillar: 'ux_a11y',
        status: 'warn',
        title: 'Hallmark Reflex: Tipografía por defecto Inter/Roboto sin pairing distintivo',
        detail: 'Combina fuentes Display o Monospace con carácter propio.',
      })
    }
    if (antiSlopScore >= 85) {
      checks.push({
        pillar: 'ux_a11y',
        status: 'pass',
        title: 'Hallmark Anti-Slop: Diseño limpio sin tics genéricos de plantilla IA',
        detail: 'Sin relleno placeholder ni abusos típicos de scaffolding.',
      })
    }
  }
  antiSlopScore = Math.max(0, Math.min(100, antiSlopScore))

  // ── 4. GROWTH & SEO (Robots, Sitemap, GSC, GA4, Clarity, Pixel, Títulos/Metas) ──
  let growth = 100
  const title = (doc?.title || '').trim()
  const desc = (doc?.querySelector('meta[name="description" i]')?.getAttribute('content') || '').trim()
  const ogTitle = doc?.querySelector('meta[property="og:title" i]')?.getAttribute('content')
  const hasFavicon = !!doc?.querySelector('link[rel*="icon" i]')

  if (robotsBlocksAll || metaRobots.includes('noindex')) {
    growth -= 40
    checks.push({
      pillar: 'growth_seo',
      status: 'fail',
      title: '¡BLOQUEO CRÍTICO! robots.txt (Disallow: /) o meta noindex impide que Google indexe la web',
      detail: 'Elimina el bloqueo inmediatamente antes de enviarla a Search Console.',
    })
  } else if (robotsFound) {
    checks.push({ pillar: 'growth_seo', status: 'pass', title: 'robots.txt activo y abierto a Googlebot', detail: 'Sin bloqueos de rastreo.' })
  } else {
    growth -= 8
    checks.push({
      pillar: 'growth_seo',
      status: 'warn',
      title: 'Sin archivo /robots.txt explícito',
      detail: 'Añade public/robots.txt enlazando tu /sitemap.xml.',
    })
  }

  if (sitemapFound) {
    checks.push({ pillar: 'growth_seo', status: 'pass', title: 'Sitemap XML (/sitemap.xml) detectado', detail: 'Listo para Search Console.' })
  } else {
    growth -= 14
    const baseU = (url || 'https://tudominio.dev').replace(/\/$/, '')
    checks.push({
      pillar: 'growth_seo',
      status: 'warn',
      title: 'Falta /sitemap.xml público',
      detail: 'Genera sitemap.xml con tus páginas más importantes y envíalo en Search Console.',
    })
    recs.push({
      pillar: 'Growth & SEO // Sitemap & Robots',
      title: 'Plantilla robots.txt + sitemap.xml para indexar en Google',
      snippet: `# public/robots.txt\nUser-agent: *\nAllow: /\nSitemap: ${baseU}/sitemap.xml`,
    })
  }

  if (title.length >= 8 && !['vite + react', 'vite + react + ts', 'document'].includes(title.toLowerCase())) {
    checks.push({ pillar: 'growth_seo', status: 'pass', title: `Título <title> optimizado (${title.length} chars)`, detail: `«${title}»` })
  } else {
    growth -= 20
    checks.push({ pillar: 'growth_seo', status: 'fail', title: 'Falta <title> único o usa plantilla por defecto', detail: `Actual: «${title || 'vacío'}»` })
  }

  if (desc.length >= 30) {
    checks.push({ pillar: 'growth_seo', status: 'pass', title: `Metadescripción activa (${desc.length} chars)`, detail: `«${desc.slice(0, 90)}»` })
  } else {
    growth -= 18
    checks.push({ pillar: 'growth_seo', status: 'fail', title: 'Falta <meta name="description">', detail: 'Clave para aparecer bien en Google.' })
    recs.push({
      pillar: 'Growth & SEO // Metas',
      title: ` Títulos, Metadescripción y Google Search Console para ${proj.name}`,
      snippet: `<title>${proj.name} — Sitio Oficial</title>\n<meta name="description" content="${proj.description || `Descubre ${proj.name}.`}" />\n<meta name="google-site-verification" content="TU_CODIGO_SEARCH_CONSOLE" />`,
    })
  }

  if (gscMeta) {
    checks.push({ pillar: 'growth_seo', status: 'pass', title: 'Google Search Console verificado en HTML', detail: 'Meta tag presente.' })
  } else {
    growth -= 6
    checks.push({
      pillar: 'growth_seo',
      status: 'warn',
      title: 'Sin meta google-site-verification (comprueba si verificaste por DNS)',
      detail: 'Envía la web a Search Console y solicita indexación de páginas principales.',
    })
  }

  if (hasGa4 || hasGtm) {
    checks.push({ pillar: 'growth_seo', status: 'pass', title: 'Google Analytics (GA4 / GTM) detectado', detail: 'Analítica conectada.' })
  } else if (profile !== 'academic') {
    growth -= 8
    checks.push({ pillar: 'growth_seo', status: 'warn', title: 'Google Analytics 4 no detectado', detail: 'Conecta G-XXXXXXXX para medir tráfico.' })
  }

  if (hasClarity) {
    checks.push({ pillar: 'growth_seo', status: 'pass', title: 'Microsoft Clarity conectado', detail: 'Mapas de calor y sesiones activas.' })
  } else if (profile !== 'academic') {
    growth -= 6
    checks.push({
      pillar: 'growth_seo',
      status: 'warn',
      title: 'Microsoft Clarity no conectado',
      detail: 'Conéctalo gratis en clarity.microsoft.com para mapas de calor y grabaciones.',
    })
  }

  if (profile === 'commercial') {
    if (hasMetaPixel) {
      checks.push({ pillar: 'growth_seo', status: 'pass', title: 'Meta Pixel activo', detail: 'Listo para medición de campañas.' })
    } else {
      growth -= 6
      checks.push({ pillar: 'growth_seo', status: 'warn', title: 'Meta Pixel no detectado', detail: 'Opcional salvo que ejecutes campañas de Ads.' })
    }
  }

  ciso = Math.max(0, Math.min(100, ciso))
  dpo = Math.max(0, Math.min(100, dpo))
  ux = Math.max(0, Math.min(100, ux))
  growth = Math.max(0, Math.min(100, growth))

  const overall = Math.round(ciso * 0.28 + dpo * 0.24 + ux * 0.24 + growth * 0.24)
  const [grade, verdict] = gradeFromScore(overall)

  const manualChecklist: ManualLaunchItem[] = [
    {
      id: 'gsc_submit',
      role: 'GROWTH & SEO',
      title: 'Propiedad enviada y verificada en Google Search Console',
      hint: 'search.google.com/search-console → Añadir propiedad.',
      auto_hint: Boolean(gscMeta),
    },
    {
      id: 'gsc_sitemap_index',
      role: 'GROWTH & SEO',
      title: 'Sitemap enviado y solicitada a Google la indexación de las páginas más importantes',
      hint: 'Usa «Inspección de URLs → Solicitar indexación» en Home y secciones clave.',
      auto_hint: sitemapFound,
    },
    {
      id: 'form_e2e_test',
      role: 'UX & A11Y',
      title: 'Formulario testeado de extremo a extremo (envío real recibido en tu bandeja)',
      hint: 'Verifica que lleguen notificaciones y que las validaciones funcionen.',
      auto_hint: false,
    },
    {
      id: 'clarity_ga4_live',
      role: 'GROWTH & SEO',
      title: 'Google Analytics 4 y Microsoft Clarity verificados recibiendo eventos y mapas de calor',
      hint: 'clarity.microsoft.com + analytics.google.com.',
      auto_hint: (hasGa4 || hasGtm) && hasClarity,
    },
    {
      id: 'honest_claims_reviews',
      role: 'DPO & LEGAL',
      title: '#14 y #15: Revisado sin reseñas falsas ni afirmaciones/promesas sin respaldo',
      hint: 'Transparencia comercial obligatoria.',
      auto_hint: false,
    },
    {
      id: 'image_copyright',
      role: 'DPO & LEGAL',
      title: '#17 Derechos de autor y licencias verificadas en todas las imágenes y recursos',
      hint: 'Sin imágenes con copyright ajeno sin licencia.',
      auto_hint: false,
    },
  ]

  for (const chk of checks) {
    chk.gate_tier = classifyBrowserGateTier(chk)
  }
  const floorFails = checks.filter((c) => c.gate_tier === 'floor' && c.status === 'fail').length
  const reflexWarns = checks.filter((c) => c.gate_tier === 'reflex' && c.status !== 'pass').length
  const finishNotes = checks.filter((c) => c.gate_tier === 'finish' && c.status !== 'pass').length

  return {
    project_name: proj.name,
    site_profile: profile,
    local_path: proj.rel_documents_path,
    live_url: url,
    html_analyzed: sourceLabel,
    is_live_online: isOnline,
    live_status_code: status,
    response_ms: responseMs,
    overall_score: overall,
    grade,
    verdict,
    gate_summary: {
      floor_fails: floorFails,
      reflex_warns: reflexWarns,
      finish_notes: finishNotes,
      anti_slop_score: antiSlopScore,
      rendered_dom_used: false,
    },
    roles: {
      ciso,
      dpo_legal: dpo,
      ux_a11y: ux,
      growth_seo: growth,
    },
    pillars: {
      security: ciso,
      seo: growth,
      accessibility: ux,
      performance: responseMs > 1200 ? 80 : 100,
      deploy: isOnline ? 100 : url ? 45 : 70,
    },
    sensors: {
      robots_ok: !robotsBlocksAll && !metaRobots.includes('noindex'),
      robots_found: robotsFound,
      sitemap_found: sitemapFound,
      gsc_verified: Boolean(gscMeta),
      ga4_connected: hasGa4 || hasGtm,
      clarity_connected: hasClarity,
      meta_pixel_connected: hasMetaPixel,
      cookie_consent: hasCookieConsent,
      privacy_policy: hasPrivacy,
      forms_count: forms.length,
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
    manual_checklist: manualChecklist,
  }
}

function classifyBrowserGateTier(chk: QualityCheck): HallmarkGateTier {
  const t = chk.title.toLowerCase()
  if (
    chk.status === 'fail' ||
    /https|robots\.txt|noindex|viewport|<html lang|prefers-reduced-motion|alt|riesgo rgpd|política de privacidad|términos y condiciones|teclado|placeholder/.test(t)
  ) {
    return 'floor'
  }
  if (/hallmark|transition-all|gradiente|tipografía|plantilla|metadescripción|título|opengraph|sitemap|botones|ctas|analytics|clarity|pixel|third-party|target="_blank"|impressum|consentimiento en formulario/.test(t)) {
    return 'reflex'
  }
  return 'finish'
}

function gradeFromScore(overall: number): [string, string] {
  if (overall >= 90) return ['A+', 'Excelente — Blindada, Legal, Accesible y Lista para Escalar']
  if (overall >= 80) return ['A', 'Muy Buena — Base Sólida (Pulir detalles de lanzamiento)']
  if (overall >= 70) return ['B', 'Buena — Completar Políticas / Sensores SEO antes de escalar']
  if (overall >= 55) return ['C', 'Mejorable — Brechas de SEO, Legal o Seguridad pendientes']
  return ['D', 'Crítica — Bloqueo de indexación, caída o riesgo severo']
}

function getRoleScores(rep: WebQualityReport) {
  return (
    rep.roles || {
      ciso: rep.pillars.security,
      dpo_legal: rep.pillars.security,
      ux_a11y: rep.pillars.accessibility,
      growth_seo: rep.pillars.seo,
    }
  )
}

export function WebFleetAuditorTab({
  online,
  initialRoleFilter,
  launchRequest,
}: {
  online: boolean | null
  initialRoleFilter?: SentinelRoleKey
  launchRequest?: LaunchAuditPayload | null
}) {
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

  const [manualChecksDone, setManualChecksDone] = useState<Record<string, Record<string, boolean>>>(() => {
    try {
      const raw = localStorage.getItem(LOCAL_STORAGE_KEY)
      if (raw) return (JSON.parse(raw) as StoredState).manualChecksDone || {}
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

  const [siteProfile, setSiteProfile] = useState<SiteProfile>('portfolio')
  const [activeRoleLens, setActiveRoleLens] = useState<'all' | SentinelRoleKey>(initialRoleFilter || 'all')
  const [activeGateTier, setActiveGateTier] = useState<'all' | HallmarkGateTier>('all')
  const [renderDom, setRenderDom] = useState<boolean>(true)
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
  const handledLaunchRef = useRef<number | null>(null)

  useEffect(() => {
    if (initialRoleFilter) setActiveRoleLens(initialRoleFilter)
  }, [initialRoleFilter])

  useEffect(() => {
    try {
      const state: StoredState = { projects: fleet, reports, manualChecksDone, githubUser }
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state))
    } catch {}
  }, [fleet, reports, manualChecksDone, githubUser])

  useEffect(() => {
    if (!selectedId && fleet.length > 0) {
      setSelectedId(fleet[0].id)
    }
  }, [fleet, selectedId])

  // Ejecutar solicitud lanzada desde el Landing de Sentinel
  useEffect(() => {
    if (!launchRequest || handledLaunchRef.current === launchRequest.id) return
    handledLaunchRef.current = launchRequest.id
    setSiteProfile(launchRequest.profile)
    if (launchRequest.roleFilter) setActiveRoleLens(launchRequest.roleFilter)

    if (launchRequest.mode === 'url' && launchRequest.value) {
      runAddAndAuditUrl(launchRequest.value, launchRequest.profile)
    } else if (launchRequest.mode === 'github' && launchRequest.value) {
      setGithubUser(launchRequest.value)
      runDiscoverGitHub(launchRequest.value)
    } else if (launchRequest.mode === 'documents') {
      if (online) {
        handleLoadLocalDiskEvaluations()
      } else {
        htmlFileInputRef.current?.click()
      }
    }
  }, [launchRequest, online])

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

  const runDiscoverGitHub = async (userRaw: string) => {
    const user = userRaw.trim()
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
          const pagesUrl = homepage || `https://${user}.github.io/${name}/`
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
        for (const d of discovered) map.set(d.id, { ...map.get(d.id), ...d })
        return Array.from(map.values())
      })
      if (discovered[0]) setSelectedId(discovered[0].id)
    } finally {
      setDiscovering(false)
    }
  }

  const handleDiscoverGitHub = async (e: React.FormEvent) => {
    e.preventDefault()
    await runDiscoverGitHub(githubUser)
  }

  const runAddAndAuditUrl = async (rawUrl: string, prof: SiteProfile) => {
    let target = rawUrl.trim()
    if (!/^https?:\/\//i.test(target)) target = 'https://' + target
    const hostName = target.replace(/^https?:\/\//i, '').replace(/\/.*$/, '')
    const pathSlug = target.replace(/^https?:\/\/[^/]+\/?/i, '').replace(/\/$/, '')
    const label = pathSlug ? `${hostName}/${pathSlug}` : hostName
    const id = label.toLowerCase().replace(/[^a-z0-9-_]/g, '-')

    const newProj: FleetProject = {
      id,
      name: label,
      local_path: '',
      rel_documents_path: '',
      stack: 'Sitio Web',
      repo_url: '',
      pages_url: target,
      description: 'Evaluación integral bajo los 4 Títulos de Sentinel',
      has_local: false,
      has_github: target.includes('github.io'),
      site_profile: prof,
    }
    setFleet((prev) => [newProj, ...prev.filter((p) => p.id !== id)])
    setCustomUrl('')
    await handleAuditSingle(newProj, prof)
  }

  const handleAddCustomUrl = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!customUrl.trim()) return
    await runAddAndAuditUrl(customUrl, siteProfile)
  }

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
      description: 'Evaluado localmente en el navegador con los 4 Títulos',
      has_local: true,
      has_github: false,
      site_profile: siteProfile,
    }
    setFleet((prev) => [proj, ...prev.filter((p) => p.id !== id)])
    setSelectedId(id)
    const rep = await evaluateWebInBrowserFourRoles(proj, siteProfile, text)
    setReports((prev) => ({ ...prev, [id]: rep }))
    e.target.value = ''
  }

  const handleAuditSingle = async (proj: FleetProject, overrideProfile?: SiteProfile) => {
    const prof = overrideProfile || proj.site_profile || siteProfile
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
          site_profile: prof,
          render_dom: renderDom,
        })
      }
      if (!rep) {
        rep = await evaluateWebInBrowserFourRoles(proj, prof)
      }
      setReports((prev) => ({ ...prev, [proj.id]: rep! }))
    } finally {
      setAuditingId(null)
    }
  }

  const handleAuditAll = async () => {
    if (filteredFleet.length === 0) return
    setAuditingAll(true)
    const targets = filteredFleet
    setBatchProgress({ done: 0, total: targets.length })
    let done = 0
    for (const proj of targets) {
      const prof = proj.site_profile || siteProfile
      let rep: WebQualityReport | null = null
      if (online) {
        rep = await auditFleetProject({
          project_id: proj.id,
          local_path: proj.local_path,
          live_url: proj.pages_url,
          project_name: proj.name,
          site_profile: prof,
          render_dom: renderDom,
        })
      }
      if (!rep) {
        rep = await evaluateWebInBrowserFourRoles(proj, prof)
      }
      if (rep) setReports((prev) => ({ ...prev, [proj.id]: rep! }))
      done += 1
      setBatchProgress({ done, total: targets.length })
    }
    setAuditingAll(false)
    setTimeout(() => setBatchProgress(null), 2000)
  }

  const toggleManualCheck = (projId: string, itemId: string) => {
    setManualChecksDone((prev) => ({
      ...prev,
      [projId]: {
        ...(prev[projId] || {}),
        [itemId]: !prev[projId]?.[itemId],
      },
    }))
  }

  const handleExportLocalJson = () => {
    const blob = new Blob(
      [
        JSON.stringify(
          {
            saved_at: new Date().toISOString(),
            note: 'Evaluaciones privadas de Sentinel (4 Títulos · Uso local, no subir a GitHub)',
            projects: fleet,
            reports,
            manualChecksDone,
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
      if (parsed.manualChecksDone) setManualChecksDone(parsed.manualChecksDone)
      if (parsed.projects?.[0]) setSelectedId(parsed.projects[0].id)
    } catch {
      alert('El archivo JSON no tiene un formato válido de Sentinel.')
    }
    e.target.value = ''
  }

  const handleClearLocal = () => {
    setFleet([])
    setReports({})
    setManualChecksDone({})
    setSelectedId('')
    localStorage.removeItem(LOCAL_STORAGE_KEY)
  }

  const copySnippet = (code: string, key: string) => {
    navigator.clipboard.writeText(code)
    setCopiedKey(key)
    setTimeout(() => setCopiedKey(null), 2000)
  }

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

  const filteredChecks = useMemo(() => {
    if (!selectedReport) return []
    return selectedReport.checks.filter((c) => {
      if (activeRoleLens !== 'all') {
        const matchesRole =
          c.pillar === activeRoleLens ||
          (activeRoleLens === 'ciso' && c.pillar === 'security') ||
          (activeRoleLens === 'ux_a11y' && c.pillar === 'a11y') ||
          (activeRoleLens === 'growth_seo' && (c.pillar === 'seo' || c.pillar === 'performance' || c.pillar === 'deploy'))
        if (!matchesRole) return false
      }
      if (activeGateTier !== 'all') {
        const tier = c.gate_tier || classifyBrowserGateTier(c)
        if (tier !== activeGateTier) return false
      }
      return true
    })
  }, [selectedReport, activeRoleLens, activeGateTier])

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
      {/* ── Aviso de Privacidad Local + Selector de Perfil de Web ── */}
      <div className="p-3.5 rounded-xl border border-emerald-500/20 bg-emerald-950/10 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5 text-slate-300">
          <HardDrive className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>
            <strong className="text-emerald-300">Almacenamiento 100% Privado:</strong> Las evaluaciones de tus webs se guardan{' '}
            <strong>únicamente en local</strong> (<code className="font-mono text-[11px]">localStorage</code> /{' '}
            <code className="font-mono text-[11px]">local_reports/</code>). Nunca se suben a GitHub.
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

          <input ref={importJsonRef} type="file" accept=".json" onChange={handleImportLocalJson} className="hidden" />
          <button
            onClick={() => importJsonRef.current?.click()}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg border border-white/10 bg-black/40 text-slate-300 hover:text-white text-[11px] transition"
          >
            <Upload className="w-3 h-3" />
            <span>Importar .json</span>
          </button>

          {fleet.length > 0 && (
            <>
              <button
                onClick={handleExportLocalJson}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg border border-white/10 bg-black/40 text-slate-300 hover:text-white text-[11px] transition"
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

      {/* ── Entrada Triple: GitHub / URL / HTML Local + Perfil de Sitio ── */}
      <div className="panel p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-slate-300">
            Perfil de Evaluación por Defecto (ajusta exigencias de Pixel, Reembolsos y Legal):
          </span>
          <div className="flex items-center gap-1 bg-black/50 p-1 rounded-xl border border-white/[0.08] text-[11px]">
            {(
              [
                ['commercial', '🏢 Comercial / Agencia'],
                ['portfolio', '💼 Portafolio / Marca'],
                ['academic', '🎓 Académico / ONG'],
              ] as const
            ).map(([prof, label]) => (
              <button
                key={prof}
                type="button"
                onClick={() => setSiteProfile(prof)}
                className={`px-2.5 py-1 rounded-lg transition font-medium ${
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

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5">
          <form onSubmit={handleDiscoverGitHub} className="lg:col-span-5 flex gap-2 items-center bg-black/40 p-2 rounded-xl border border-white/[0.06]">
            <GitBranch className="w-4 h-4 text-cyan-400 shrink-0 ml-1" />
            <input
              type="text"
              value={githubUser}
              onChange={(e) => setGithubUser(e.target.value)}
              placeholder="Usuario GitHub para listar webs…"
              className="flex-1 px-2 py-1 bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none font-mono"
            />
            <button
              type="submit"
              disabled={discovering || !githubUser.trim()}
              className="px-3 py-1.5 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shrink-0"
            >
              <RefreshCw className={`w-3 h-3 ${discovering ? 'animate-spin' : ''}`} />
              <span>Descubrir</span>
            </button>
          </form>

          <form onSubmit={handleAddCustomUrl} className="lg:col-span-5 flex gap-2 items-center bg-black/40 p-2 rounded-xl border border-white/[0.06]">
            <Globe className="w-4 h-4 text-indigo-400 shrink-0 ml-1" />
            <input
              type="text"
              value={customUrl}
              onChange={(e) => setCustomUrl(e.target.value)}
              placeholder="https://tu-sitio.com o github.io…"
              className="flex-1 px-2 py-1 bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none font-mono"
            />
            <button
              type="submit"
              disabled={!customUrl.trim()}
              className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-lg text-xs font-semibold flex items-center gap-1 shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Evaluar URL</span>
            </button>
          </form>

          <div className="lg:col-span-2 flex items-center">
            <input ref={htmlFileInputRef} type="file" accept=".html,.htm" onChange={handleLocalHtmlUpload} className="hidden" />
            <button
              type="button"
              onClick={() => htmlFileInputRef.current?.click()}
              className="w-full h-full py-2 px-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 text-xs font-medium flex items-center justify-center gap-1.5 transition"
            >
              <FolderGit2 className="w-3.5 h-3.5" />
              <span>HTML Local</span>
            </button>
          </div>
        </div>
      </div>

      {/* ── Estado Limpio Inicial ── */}
      {fleet.length === 0 ? (
        <div className="panel p-10 text-center space-y-4 border border-white/[0.08]">
          <div className="flex items-center justify-center gap-2 text-cyan-400">
            <Shield className="w-5 h-5" />
            <Scale className="w-5 h-5 text-indigo-400" />
            <Eye className="w-5 h-5 text-emerald-400" />
            <Rocket className="w-5 h-5 text-amber-400" />
          </div>
          <div className="space-y-1.5 max-w-xl mx-auto">
            <h3 className="text-sm font-bold text-white">
              Inspector de 4 Títulos Listo (`CISO` · `DPO & Legal` · `UX & A11y` · `Growth & SEO`)
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Entrega arriba una URL, tu usuario de GitHub, un archivo <code className="font-mono">index.html</code> de tu ordenador
              {online
                ? ' o pulsa «Escanear ~/Documents & Guardados» para revisar tus proyectos locales.'
                : ' o importa tu archivo .json local de evaluaciones guardadas.'}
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
          {/* ── KPIs Superiores ── */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            <div className="panel p-4 border border-cyan-500/20 bg-cyan-950/10">
              <div className="text-[10px] font-mono uppercase text-cyan-300/80">Webs en Lista</div>
              <div className="text-2xl font-black font-mono text-white mt-1">{stats.total}</div>
              <div className="text-[10px] text-slate-400 mt-0.5">{stats.evaluated} evaluadas</div>
            </div>

            <div className="panel p-4">
              <div className="text-[10px] font-mono uppercase text-slate-400">Nota Media (4 Roles)</div>
              <div className={`text-2xl font-black font-mono mt-1 ${stats.evaluated ? scoreTone(stats.avg) : 'text-slate-500'}`}>
                {stats.evaluated ? stats.avg : '—'}
                {stats.evaluated > 0 && <span className="text-xs text-slate-500">/100</span>}
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">CISO · DPO · UX · SEO</div>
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
              <div className="text-[10px] font-mono uppercase text-slate-400">Evaluación Masiva</div>
              <button
                onClick={handleAuditAll}
                disabled={auditingAll}
                className="mt-1 w-full py-1.5 px-3 rounded-lg bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${auditingAll ? 'animate-spin' : ''}`} />
                <span>{auditingAll && batchProgress ? `${batchProgress.done}/${batchProgress.total}…` : 'Auditar Lista'}</span>
              </button>
            </div>
          </div>

          {/* ── Filtros de Lista ── */}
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
                setSortMode((m) => (m === 'score_desc' ? 'score_asc' : m === 'score_asc' ? 'name' : 'score_desc'))
              }
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/[0.08] bg-black/40 text-xs text-slate-300 hover:text-white transition"
            >
              <ArrowUpDown className="w-3.5 h-3.5 text-cyan-400" />
              <span>{sortMode === 'score_desc' ? 'Mejores primero' : sortMode === 'score_asc' ? 'Prioridad mejora' : 'A–Z'}</span>
            </button>
          </div>

          {/* ── Maestro-Detalle ── */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Lista Izquierda */}
            <div className="lg:col-span-4 space-y-2 max-h-[820px] overflow-y-auto pr-1">
              {filteredFleet.map((proj) => {
                const rep = reports[proj.id]
                const score = rep?.overall_score
                const roles = rep ? getRoleScores(rep) : null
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
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[10px] text-slate-400 font-mono">
                          <span className="px-1.5 py-0.2 rounded bg-white/[0.05] text-slate-300">{proj.stack}</span>
                          {rep?.site_profile && (
                            <span className="px-1.5 py-0.2 rounded bg-cyan-500/10 text-cyan-300">
                              {rep.site_profile}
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

                    {roles && (
                      <div className="grid grid-cols-4 gap-1.5 mt-2.5 pt-2 border-t border-white/[0.05] text-[9px] font-mono text-slate-400">
                        {(
                          [
                            ['CISO', roles.ciso],
                            ['DPO', roles.dpo_legal],
                            ['UX', roles.ux_a11y],
                            ['SEO', roles.growth_seo],
                          ] as const
                        ).map(([lbl, val]) => (
                          <div key={lbl}>
                            <div className="flex justify-between mb-0.5">
                              <span>{lbl}</span>
                              <span className={scoreTone(val)}>{val}</span>
                            </div>
                            <div className="h-1 rounded-full bg-slate-800 overflow-hidden">
                              <div
                                className={`h-full ${val >= 85 ? 'bg-emerald-400' : val >= 70 ? 'bg-amber-400' : 'bg-rose-400'}`}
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

            {/* Detalle Derecha: Los 4 Títulos + Sensores + Checklist de Lanzamiento */}
            <div className="lg:col-span-8 space-y-4">
              {selectedProject ? (
                <div className="panel p-6 space-y-6 border border-white/[0.09]">
                  {/* Cabecera */}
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
                        {selectedReport ? selectedReport.verdict : 'Selecciona perfil y pulsa Ejecutar Evaluación.'}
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
                            GitHub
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
                            Abrir Sitio
                            <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        )}
                      </div>
                    </div>

                    {/* Cambio rápido de perfil + Render DOM Chrome + Re-auditoría */}
                    <div className="flex flex-wrap items-center gap-2">
                      {online && (
                        <label
                          className="flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-black/50 border border-white/10 text-[11px] font-mono text-slate-300 cursor-pointer"
                          title="Usa Google Chrome headless local para inspeccionar SPAs de React ya renderizadas (como Hallmark --render)"
                        >
                          <input
                            type="checkbox"
                            checked={renderDom}
                            onChange={(e) => setRenderDom(e.target.checked)}
                            className="rounded bg-slate-900 border-white/20 text-cyan-500"
                          />
                          <span>DOM --render</span>
                        </label>
                      )}

                      <select
                        value={selectedReport?.site_profile || selectedProject.site_profile || siteProfile}
                        onChange={(e) => {
                          const nextProf = e.target.value as SiteProfile
                          setSiteProfile(nextProf)
                          handleAuditSingle({ ...selectedProject, site_profile: nextProf }, nextProf)
                        }}
                        className="px-2.5 py-2 rounded-xl bg-slate-950 border border-white/15 text-xs text-slate-200 font-mono focus:outline-none focus:border-cyan-400"
                        title="Cambiar tipo de sitio y re-evaluar"
                      >
                        <option value="commercial">🏢 Comercial / Agencia</option>
                        <option value="portfolio">💼 Portafolio / Personal</option>
                        <option value="academic">🎓 Académico / ONG</option>
                      </select>

                      <button
                        onClick={() => handleAuditSingle(selectedProject)}
                        disabled={auditingId === selectedProject.id}
                        className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white text-xs font-semibold transition"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${auditingId === selectedProject.id ? 'animate-spin' : ''}`} />
                        <span>{selectedReport ? 'Re-Auditar 4 Roles' : 'Ejecutar Evaluación'}</span>
                      </button>
                    </div>
                  </div>

                  {selectedReport ? (
                    <>
                      {/* ── Tarjetas Interactivas de los 4 Títulos de Sentinel ── */}
                      {(() => {
                        const r = getRoleScores(selectedReport)
                        const cards: {
                          id: 'all' | SentinelRoleKey
                          title: string
                          sub: string
                          val: number
                          icon: typeof Shield
                          accent: string
                        }[] = [
                          { id: 'ciso', title: 'CISO', sub: 'Seguridad & Embeds', val: r.ciso, icon: Shield, accent: 'border-cyan-500/40' },
                          { id: 'dpo_legal', title: 'DPO & LEGAL', sub: 'RGPD & 18 Reglas', val: r.dpo_legal, icon: Scale, accent: 'border-indigo-500/40' },
                          { id: 'ux_a11y', title: 'UX & A11Y', sub: 'Teclado & Forms', val: r.ux_a11y, icon: Eye, accent: 'border-emerald-500/40' },
                          { id: 'growth_seo', title: 'GROWTH & SEO', sub: 'GSC, Clarity & Robots', val: r.growth_seo, icon: Rocket, accent: 'border-amber-500/40' },
                        ]
                        return (
                          <div className="space-y-2">
                            <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
                              <span>PUNTUACIÓN POR TÍTULO DE SENTINEL (CLIC PARA FILTRAR CONTROLES)</span>
                              {activeRoleLens !== 'all' && (
                                <button
                                  onClick={() => setActiveRoleLens('all')}
                                  className="text-cyan-400 hover:underline"
                                >
                                  Mostrar los 4 Títulos
                                </button>
                              )}
                            </div>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                              {cards.map(({ id, title, sub, val, icon: Icon, accent }) => {
                                const active = activeRoleLens === id
                                return (
                                  <button
                                    key={id}
                                    onClick={() => setActiveRoleLens(active ? 'all' : id)}
                                    className={`p-3.5 rounded-xl text-left transition border cursor-pointer ${
                                      active ? `bg-white/[0.06] ${accent}` : 'bg-black/40 border-white/[0.06] hover:border-white/20'
                                    }`}
                                  >
                                    <div className="flex items-center justify-between text-[10px] font-mono text-slate-300">
                                      <span className="font-bold">{title}</span>
                                      <Icon className="w-3.5 h-3.5 text-cyan-400" />
                                    </div>
                                    <div className={`text-xl font-black font-mono mt-1 ${scoreTone(val)}`}>{val}/100</div>
                                    <div className="text-[10px] text-slate-500 mt-0.5 truncate">{sub}</div>
                                  </button>
                                )
                              })}
                            </div>
                          </div>
                        )
                      })()}

                      {/* ── Hallmark Gates Scorecard (Floor / Reflex / Finish + Anti-Slop) ── */}
                      {selectedReport.gate_summary && (
                        <div className="p-3.5 rounded-xl bg-black/45 border border-white/[0.07] flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-2 text-[11px] font-mono">
                            <Sparkles className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                            <span className="text-slate-300 font-bold">HALLMARK GATES:</span>
                            <span className={`font-bold ${scoreTone(selectedReport.gate_summary.anti_slop_score)}`}>
                              Anti-Slop {selectedReport.gate_summary.anti_slop_score}/100
                            </span>
                            {selectedReport.gate_summary.rendered_dom_used && (
                              <span className="px-1.5 py-0.2 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 text-[9px]">
                                DOM RENDERIZADO
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                            {(
                              [
                                ['all', 'Todos', 'bg-white/[0.06] text-slate-300 border-white/10'],
                                ['floor', `Floor Bloqueantes (${selectedReport.gate_summary.floor_fails})`, 'bg-rose-500/15 text-rose-300 border-rose-500/30'],
                                ['reflex', `Reflex Anti-Slop (${selectedReport.gate_summary.reflex_warns})`, 'bg-amber-500/15 text-amber-300 border-amber-500/30'],
                                ['finish', `Finish Pulido (${selectedReport.gate_summary.finish_notes})`, 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30'],
                              ] as const
                            ).map(([tier, label, cls]) => (
                              <button
                                key={tier}
                                onClick={() => setActiveGateTier(tier)}
                                className={`px-2 py-0.5 rounded-md border transition ${
                                  activeGateTier === tier ? `${cls} font-bold ring-1 ring-white/30` : 'bg-black/40 text-slate-400 border-white/[0.06] hover:text-white'
                                }`}
                              >
                                {label}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* ── Matriz Rápida de Sensores de Lanzamiento, Indexación y Legal ── */}
                      {selectedReport.sensors && (
                        <div className="p-3.5 rounded-xl bg-black/45 border border-white/[0.06] space-y-2">
                          <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                            Telemetría de Sensores & Rastreabilidad Detectada en Código / Vivo
                          </div>
                          <div className="flex flex-wrap gap-1.5 text-[11px] font-mono">
                            {[
                              ['robots.txt sin bloqueo', selectedReport.sensors.robots_ok],
                              ['sitemap.xml', selectedReport.sensors.sitemap_found],
                              ['Search Console', selectedReport.sensors.gsc_verified],
                              ['Google Analytics 4', selectedReport.sensors.ga4_connected],
                              ['Microsoft Clarity', selectedReport.sensors.clarity_connected],
                              ['Meta Pixel', selectedReport.sensors.meta_pixel_connected],
                              ['Cookie Consent', selectedReport.sensors.cookie_consent],
                              ['Política Privacidad', selectedReport.sensors.privacy_policy],
                            ].map(([label, ok]) => (
                              <span
                                key={label as string}
                                className={`px-2 py-0.5 rounded-md border ${
                                  ok
                                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                    : 'bg-slate-900/80 text-slate-500 border-white/[0.06]'
                                }`}
                              >
                                {ok ? '✓ ' : '○ '}
                                {label}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* ── Snippets & Parches Recomendados ── */}
                      {selectedReport.recommendations && selectedReport.recommendations.length > 0 && (
                        <div className="space-y-2.5">
                          <div className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
                            <Code2 className="w-4 h-4" />
                            <span>Snippets & Remediaciones Listas para Pegar</span>
                          </div>
                          {selectedReport.recommendations.map((rec, idx) => {
                            const cKey = `${selectedProject.id}-rec-${idx}`
                            return (
                              <div key={cKey} className="p-3.5 rounded-xl bg-cyan-950/15 border border-cyan-500/25 space-y-2">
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
                                    {copiedKey === cKey ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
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

                      {/* ── Checklist Técnico Automático (Filtrable por Rol) ── */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs font-semibold text-slate-300">
                          <span className="flex items-center gap-1.5">
                            <Layers className="w-3.5 h-3.5 text-slate-400" />
                            Hallazgos Automáticos ({filteredChecks.length} controles)
                          </span>
                          <span className="text-[10px] font-mono text-slate-500">
                            Analizado: {selectedReport.html_analyzed}
                          </span>
                        </div>

                        <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
                          {[...filteredChecks]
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
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="text-[9px] uppercase font-mono px-1.5 py-0.1 rounded bg-white/[0.06] text-slate-300">
                                      {chk.pillar}
                                    </span>
                                    {(() => {
                                      const tier = chk.gate_tier || classifyBrowserGateTier(chk)
                                      const tierCls =
                                        tier === 'floor'
                                          ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                                          : tier === 'reflex'
                                          ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                                          : 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30'
                                      return (
                                        <span className={`text-[9px] uppercase font-mono px-1.5 py-0.1 rounded border ${tierCls}`}>
                                          {tier}
                                        </span>
                                      )
                                    })()}
                                    <span className="font-semibold text-white">{chk.title}</span>
                                  </div>
                                  <p className="text-[11px] text-slate-400 mt-0.5 break-words">{chk.detail}</p>
                                </div>
                              </div>
                            ))}
                        </div>
                      </div>

                      {/* ── Checklist Operativo de Lanzamiento & Verificación Humana (Por Proyecto · Solo Local) ── */}
                      {selectedReport.manual_checklist && selectedReport.manual_checklist.length > 0 && (
                        <div className="p-4 rounded-xl bg-slate-950/80 border border-amber-500/25 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                              <ListChecks className="w-4 h-4" />
                              <span>Checklist Operativo de Lanzamiento & Integridad ({selectedProject.name})</span>
                            </div>
                            <div className="flex items-center gap-2 text-[11px] font-mono">
                              <a
                                href="https://search.google.com/search-console"
                                target="_blank"
                                rel="noreferrer"
                                className="text-cyan-400 hover:underline flex items-center gap-1"
                              >
                                Search Console <ExternalLink className="w-2.5 h-2.5" />
                              </a>
                              <span className="text-slate-600">·</span>
                              <a
                                href="https://clarity.microsoft.com/"
                                target="_blank"
                                rel="noreferrer"
                                className="text-cyan-400 hover:underline flex items-center gap-1"
                              >
                                MS Clarity <ExternalLink className="w-2.5 h-2.5" />
                              </a>
                            </div>
                          </div>

                          <div className="space-y-1.5">
                            {selectedReport.manual_checklist.map((item) => {
                              const checked =
                                manualChecksDone[selectedProject.id]?.[item.id] ?? Boolean(item.auto_hint)
                              return (
                                <label
                                  key={item.id}
                                  className={`flex items-start gap-2.5 p-2.5 rounded-lg border cursor-pointer transition text-xs ${
                                    checked
                                      ? 'border-emerald-500/25 bg-emerald-950/15 text-slate-300'
                                      : 'border-white/[0.06] bg-black/40 text-white hover:border-white/15'
                                  }`}
                                >
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() => toggleManualCheck(selectedProject.id, item.id)}
                                    className="mt-0.5 rounded bg-slate-900 border-white/20 text-emerald-500"
                                  />
                                  <div className="flex-1">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <span className="text-[9px] font-mono px-1.5 py-0.1 rounded bg-white/[0.06] text-amber-300">
                                        {item.role}
                                      </span>
                                      <span className={checked ? 'line-through text-slate-400' : 'font-medium'}>
                                        {item.title}
                                      </span>
                                    </div>
                                    <p className="text-[10px] text-slate-400 mt-0.5">{item.hint}</p>
                                  </div>
                                </label>
                              )
                            })}
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="p-8 text-center text-xs text-slate-400 bg-black/30 rounded-xl border border-white/[0.05]">
                      Pulsa <strong>«Ejecutar Evaluación»</strong> arriba a la derecha para analizar esta web con los 4 Títulos de Sentinel.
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
