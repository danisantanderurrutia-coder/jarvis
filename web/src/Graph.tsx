import { useEffect, useRef } from 'react'
import { getJson } from './api'

export type AreaId = 'projects' | 'finance' | 'security'
type N = { id: string; label: string; kind: 'core' | 'area' | 'project' | 'note'; x: number; y: number; vx: number; vy: number; r: number; area?: AreaId }
type E = { a: string; b: string; w: number }

const AREAS: { id: AreaId; label: string; angle: number }[] = [
  { id: 'projects', label: 'Proyectos', angle: -Math.PI / 2 },
  { id: 'finance', label: 'Inversiones', angle: Math.PI / 6 },
  { id: 'security', label: 'Seguridad', angle: (5 * Math.PI) / 6 },
]

export function Graph({ onOpen }: { onOpen: (a: AreaId) => void }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current!, ctx = canvas.getContext('2d')!
    let W = 0, H = 0, raf = 0, hover: N | null = null, t = 0
    const nodes: N[] = [], edges: E[] = [], byId = new Map<string, N>()
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const add = (n: Omit<N, 'vx' | 'vy'>) => { const m = { ...n, vx: 0, vy: 0 }; nodes.push(m); byId.set(m.id, m); return m }
    const link = (a: string, b: string, w = 1) => edges.push({ a, b, w })

    const resize = () => {
      const r = canvas.getBoundingClientRect(); W = r.width; H = r.height
      canvas.width = W * dpr; canvas.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize(); window.addEventListener('resize', resize)

    const R = () => Math.min(W, H) * 0.34
    add({ id: 'core', label: 'JARVIS', kind: 'core', x: 0, y: 0, r: 7 })
    for (const a of AREAS) {
      add({ id: a.id, label: a.label, kind: 'area', area: a.id, x: Math.cos(a.angle) * 120, y: Math.sin(a.angle) * 120, r: 5 })
      link('core', a.id, 2)
    }

    ;(async () => {
      const proj = await getJson('/api/jarvis/api/projects')
      for (const p of (proj?.projects ?? []).slice(0, 22)) {
        const id = 'p:' + p.name; if (byId.has(id)) continue
        const a = Math.random() * 6.28
        add({ id, label: p.name, kind: 'project', area: 'projects', x: Math.cos(a) * 200, y: -120 + Math.sin(a) * 120, r: 2.6 })
        link('projects', id)
      }
      const obs = await getJson('/api/jarvis/api/obsidian')
      const notes = (obs?.notes ?? []).slice(0, 36)
      const titles = new Set(notes.map((n: any) => n.title))
      for (const n of notes) {
        const id = 'n:' + n.title; if (byId.has(id)) continue
        add({ id, label: n.title, kind: 'note', area: 'projects', x: (Math.random() - 0.5) * 300, y: -150 + (Math.random() - 0.5) * 200, r: 1.8 })
        link('projects', id, 0.3)
        for (const l of n.links ?? []) if (titles.has(l)) link(id, 'n:' + l, 0.2)
      }
    })()

    const step = () => {
      const ax = new Map(AREAS.map(a => [a.id as string, a]))
      for (const n of nodes) {
        if (n.id === 'core') { n.x *= 0.9; n.y *= 0.9; continue }
        const a = ax.get(n.id)
        if (a) { // anclas de área en anillo
          n.vx += (Math.cos(a.angle) * R() - n.x) * 0.02; n.vy += (Math.sin(a.angle) * R() - n.y) * 0.02
        } else {
          const anc = byId.get(n.area!)!
          n.vx += (anc.x - n.x) * 0.0025; n.vy += (anc.y - n.y) * 0.0025
        }
        for (const m of nodes) { // repulsión
          if (m === n) continue
          const dx = n.x - m.x, dy = n.y - m.y, d2 = dx * dx + dy * dy + 0.1
          if (d2 < 9000) { const f = (n.kind === 'area' || m.kind === 'area' ? 90 : 14) / d2; n.vx += dx * f; n.vy += dy * f }
        }
      }
      for (const e of edges) {
        const a = byId.get(e.a), b = byId.get(e.b); if (!a || !b) continue
        const k = 0.004 * e.w; a.vx += (b.x - a.x) * k; a.vy += (b.y - a.y) * k; b.vx += (a.x - b.x) * k; b.vy += (a.y - b.y) * k
      }
      for (const n of nodes) { if (n.id === 'core') continue; n.vx *= 0.86; n.vy *= 0.86; n.x += n.vx; n.y += n.vy }
    }

    const col = (n: N, hot: boolean) => {
      if (n.kind === 'core') return '#e8eef2'
      if (n.area === 'finance') return hot ? '#e6b85c' : '#c9a24d'
      if (n.area === 'security') return hot ? '#7fd0b0' : '#5fae92'
      return hot ? '#a8cfdc' : '#7fa7b8'
    }

    const draw = () => {
      t += 0.01; step()
      ctx.clearRect(0, 0, W, H)
      const cx = W / 2, cy = H / 2
      // anillo guía
      ctx.strokeStyle = 'rgba(255,255,255,.04)'; ctx.lineWidth = 1
      for (const k of [0.6, 1, 1.5]) { ctx.beginPath(); ctx.arc(cx, cy, R() * k, 0, 6.283); ctx.stroke() }
      for (const e of edges) {
        const a = byId.get(e.a), b = byId.get(e.b); if (!a || !b) continue
        const hot = hover && (hover.id === a.id || hover.id === b.id)
        if (!hot && e.w < 0.5) continue
        ctx.strokeStyle = hot ? 'rgba(220,235,242,.45)' : e.w >= 1 ? 'rgba(255,255,255,.16)' : 'rgba(255,255,255,.07)'
        ctx.lineWidth = e.w >= 1 ? 1 : 0.6
        ctx.beginPath(); ctx.moveTo(cx + a.x, cy + a.y); ctx.lineTo(cx + b.x, cy + b.y); ctx.stroke()
        if (e.a === 'core') { // pulso de datos hacia cada área
          const p = (t * 0.6 + (b.x * 0.001)) % 1
          ctx.fillStyle = 'rgba(232,238,242,.7)'; ctx.beginPath()
          ctx.arc(cx + a.x + (b.x - a.x) * p, cy + a.y + (b.y - a.y) * p, 1.4, 0, 6.283); ctx.fill()
        }
      }
      for (const n of nodes) {
        const hot = hover?.id === n.id
        const x = cx + n.x, y = cy + n.y
        if (n.kind === 'area' || n.kind === 'core') {
          ctx.strokeStyle = col(n, hot); ctx.lineWidth = 1
          ctx.beginPath(); ctx.arc(x, y, n.r + 6 + Math.sin(t * 2 + n.x) * 0.6, 0, 6.283); ctx.globalAlpha = 0.35; ctx.stroke(); ctx.globalAlpha = 1
        }
        ctx.fillStyle = col(n, hot); ctx.globalAlpha = n.kind === 'note' ? 0.55 : 1
        ctx.beginPath(); ctx.arc(x, y, n.r * (hot ? 1.5 : 1), 0, 6.283); ctx.fill(); ctx.globalAlpha = 1
        if (n.kind === 'area' || n.kind === 'core' || hot) {
          ctx.font = n.kind === 'area' ? '500 12px Inter, sans-serif' : n.kind === 'core' ? '500 11px Inter, sans-serif' : '11px Inter, sans-serif'
          ctx.fillStyle = hot || n.kind !== 'project' ? '#e8eef2' : '#9aa7b0'
          ctx.textAlign = 'center'
          ctx.fillText(n.kind === 'core' ? n.label.split('').join(' ') : n.label, x, y + (n.kind === 'area' ? 24 : n.kind === 'core' ? 26 : -10))
        }
      }
      raf = requestAnimationFrame(draw)
    }
    draw()

    const find = (mx: number, my: number) => {
      let best: N | null = null, bd = 14
      for (const n of nodes) { const d = Math.hypot(W / 2 + n.x - mx, H / 2 + n.y - my); if (d < Math.max(bd, n.r + 4) && d <= bd + n.r) { best = n; bd = d } }
      return best
    }
    const move = (e: MouseEvent) => { const r = canvas.getBoundingClientRect(); hover = find(e.clientX - r.left, e.clientY - r.top); canvas.style.cursor = hover?.area && (hover.kind === 'area') ? 'pointer' : 'default' }
    const click = () => { if (hover?.kind === 'area') onOpen(hover.area!) }
    canvas.addEventListener('mousemove', move); canvas.addEventListener('click', click)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); canvas.removeEventListener('mousemove', move); canvas.removeEventListener('click', click) }
  }, [onOpen])

  return <canvas ref={ref} className="w-full h-full block" />
}
