import { useEffect, useRef } from 'react'
import { getJson } from './api'

export type AreaId = 'finance' | 'security'
export type NodeSelection = { id: string; label: string; kind: 'core' | 'area' | 'project' | 'note'; details?: any }

type N = {
  id: string
  label: string
  kind: 'core' | 'area' | 'project' | 'note'
  x: number
  y: number
  vx: number
  vy: number
  r: number
  area?: string
  meta?: any
}
type E = { a: string; b: string; w: number }

const AREAS: { id: AreaId; label: string; angle: number }[] = [
  { id: 'finance', label: 'Inversiones', angle: Math.PI / 4 },
  { id: 'security', label: 'Seguridad', angle: (3 * Math.PI) / 4 },
]

export function Graph({
  onSelectNode,
  onOpenArea,
  selectedId
}: {
  onSelectNode: (node: NodeSelection) => void
  onOpenArea: (a: AreaId) => void
  selectedId?: string
}) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext('2d')!
    let W = 0, H = 0, raf = 0, hover: N | null = null, t = 0
    const nodes: N[] = [], edges: E[] = [], byId = new Map<string, N>()
    const dpr = Math.min(window.devicePixelRatio || 1, 2)

    const add = (n: Omit<N, 'vx' | 'vy'>) => {
      const m = { ...n, vx: 0, vy: 0 }
      nodes.push(m)
      byId.set(m.id, m)
      return m
    }
    const link = (a: string, b: string, w = 1) => edges.push({ a, b, w })

    const resize = () => {
      const r = canvas.getBoundingClientRect()
      W = r.width
      H = r.height
      canvas.width = W * dpr
      canvas.height = H * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)

    const R = () => Math.min(W, H) * 0.32

    // Nodo central JARVIS / OPERATOR
    add({ id: 'core', label: 'JARVIS OPERATOR', kind: 'core', x: 0, y: 0, r: 8 })

    // Áreas satélite estratégicas
    for (const a of AREAS) {
      add({
        id: a.id,
        label: a.label,
        kind: 'area',
        area: a.id,
        x: Math.cos(a.angle) * 140,
        y: Math.sin(a.angle) * 140,
        r: 5.5
      })
      link('core', a.id, 2)
    }

    // Carga dinámica de Workspaces reales y Obsidian
    ;(async () => {
      // 1. Proyectos / Workspaces
      const proj = await getJson('/api/jarvis/api/projects')
      const projectList = (proj?.projects ?? []).slice(0, 24)
      projectList.forEach((p: any, idx: number) => {
        const id = 'p:' + p.name
        if (byId.has(id)) return
        const angle = -Math.PI / 2 + (idx - projectList.length / 2) * (Math.PI / (projectList.length + 2))
        const dist = 140 + (idx % 2) * 50
        add({
          id,
          label: p.name,
          kind: 'project',
          meta: p,
          x: Math.cos(angle) * dist,
          y: Math.sin(angle) * dist,
          r: p.isCurrent ? 4.5 : 3.2
        })
        link('core', id, p.isCurrent ? 1.8 : 0.8)
      })

      // 2. Notas de Obsidian
      const obs = await getJson('/api/jarvis/api/obsidian')
      const notes = (obs?.notes ?? []).slice(0, 30)
      const titles = new Set(notes.map((n: any) => n.title))
      notes.forEach((n: any) => {
        const id = 'n:' + n.title
        if (byId.has(id)) return
        add({
          id,
          label: n.title,
          kind: 'note',
          meta: n,
          x: (Math.random() - 0.5) * 320,
          y: -160 + (Math.random() - 0.5) * 160,
          r: 2
        })
        link('core', id, 0.4)
        for (const l of n.links ?? []) {
          if (titles.has(l)) link(id, 'n:' + l, 0.25)
        }
      })
    })()

    const step = () => {
      for (const n of nodes) {
        if (n.id === 'core') {
          n.x *= 0.85
          n.y *= 0.85
          continue
        }

        const areaCfg = AREAS.find(a => a.id === n.id)
        if (areaCfg) {
          n.vx += (Math.cos(areaCfg.angle) * R() - n.x) * 0.02
          n.vy += (Math.sin(areaCfg.angle) * R() - n.y) * 0.02
        }

        // Repulsión física limpia
        for (const m of nodes) {
          if (m === n) continue
          const dx = n.x - m.x
          const dy = n.y - m.y
          const d2 = dx * dx + dy * dy + 0.1
          if (d2 < 8000) {
            const f = (n.kind === 'area' || m.kind === 'area' ? 70 : 16) / d2
            n.vx += dx * f
            n.vy += dy * f
          }
        }
      }

      // Tensión de enlaces
      for (const e of edges) {
        const a = byId.get(e.a)
        const b = byId.get(e.b)
        if (!a || !b) continue
        const k = 0.0035 * e.w
        a.vx += (b.x - a.x) * k
        a.vy += (b.y - a.y) * k
        b.vx += (a.x - b.x) * k
        b.vy += (a.y - b.y) * k
      }

      for (const n of nodes) {
        if (n.id === 'core') continue
        n.vx *= 0.88
        n.vy *= 0.88
        n.x += n.vx
        n.y += n.vy
      }
    }

    const col = (n: N, hot: boolean) => {
      if (n.id === selectedId) return '#38bdf8'
      if (n.kind === 'core') return hot ? '#ffffff' : '#e2e8f0'
      if (n.id === 'finance') return hot ? '#fbbf24' : '#d97706'
      if (n.id === 'security') return hot ? '#34d399' : '#059669'
      if (n.kind === 'project') return hot ? '#93c5fd' : '#475569'
      return hot ? '#cbd5e1' : '#334155'
    }

    const draw = () => {
      t += 0.015
      step()
      ctx.clearRect(0, 0, W, H)
      const cx = W / 2
      const cy = H / 2

      // Anillos orbitales sutiles de referencia (sin brillos de neón)
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)'
      ctx.lineWidth = 1
      for (const k of [0.5, 1, 1.45]) {
        ctx.beginPath()
        ctx.arc(cx, cy, R() * k, 0, 6.283)
        ctx.stroke()
      }

      // Enlaces
      for (const e of edges) {
        const a = byId.get(e.a)
        const b = byId.get(e.b)
        if (!a || !b) continue
        const hot = (hover && (hover.id === a.id || hover.id === b.id)) || (selectedId === a.id || selectedId === b.id)

        if (!hot && e.w < 0.4) continue // Reducción de ruido visual

        ctx.strokeStyle = hot
          ? 'rgba(147, 197, 253, 0.4)'
          : e.w >= 1
          ? 'rgba(255, 255, 255, 0.12)'
          : 'rgba(255, 255, 255, 0.04)'
        ctx.lineWidth = hot ? 1.2 : e.w >= 1 ? 1 : 0.6
        ctx.beginPath()
        ctx.moveTo(cx + a.x, cy + a.y)
        ctx.lineTo(cx + b.x, cy + b.y)
        ctx.stroke()

        // Pulso discreto hacia satélites principales
        if (e.a === 'core' && e.w >= 1) {
          const p = (t * 0.4 + Math.abs(b.x) * 0.002) % 1
          ctx.fillStyle = 'rgba(226, 232, 240, 0.6)'
          ctx.beginPath()
          ctx.arc(cx + a.x + (b.x - a.x) * p, cy + a.y + (b.y - a.y) * p, 1.2, 0, 6.283)
          ctx.fill()
        }
      }

      // Nodos
      for (const n of nodes) {
        const hot = hover?.id === n.id || selectedId === n.id
        const x = cx + n.x
        const y = cy + n.y

        // Anillo de selección discreto
        if (n.kind === 'core' || n.kind === 'area' || hot) {
          ctx.strokeStyle = col(n, hot)
          ctx.lineWidth = 1
          ctx.beginPath()
          ctx.arc(x, y, n.r + (hot ? 5 : 3), 0, 6.283)
          ctx.globalAlpha = hot ? 0.5 : 0.2
          ctx.stroke()
          ctx.globalAlpha = 1
        }

        ctx.fillStyle = col(n, hot)
        ctx.beginPath()
        ctx.arc(x, y, n.r * (hot ? 1.3 : 1), 0, 6.283)
        ctx.fill()

        // Etiquetas limpias y legibles
        if (n.kind === 'area' || n.kind === 'core' || n.kind === 'project' || hot) {
          ctx.font = n.kind === 'core'
            ? '600 11px Inter, sans-serif'
            : n.kind === 'area'
            ? '500 12px Inter, sans-serif'
            : '10px Inter, sans-serif'
          ctx.fillStyle = hot || n.kind === 'core' || n.kind === 'area' ? '#f1f5f9' : '#64748b'
          ctx.textAlign = 'center'
          ctx.fillText(
            n.label,
            x,
            y + (n.kind === 'core' ? 22 : n.kind === 'area' ? 20 : -8)
          )
        }
      }

      raf = requestAnimationFrame(draw)
    }
    draw()

    const find = (mx: number, my: number) => {
      let best: N | null = null
      let bd = 16
      for (const n of nodes) {
        const d = Math.hypot(W / 2 + n.x - mx, H / 2 + n.y - my)
        if (d < Math.max(bd, n.r + 6) && d <= bd + n.r) {
          best = n
          bd = d
        }
      }
      return best
    }

    const move = (e: MouseEvent) => {
      const r = canvas.getBoundingClientRect()
      hover = find(e.clientX - r.left, e.clientY - r.top)
      canvas.style.cursor = hover ? 'pointer' : 'default'
    }

    const click = () => {
      if (!hover) return
      if (hover.kind === 'area') {
        onOpenArea(hover.area as AreaId)
      } else {
        onSelectNode({
          id: hover.id,
          label: hover.label,
          kind: hover.kind,
          details: hover.meta
        })
      }
    }

    canvas.addEventListener('mousemove', move)
    canvas.addEventListener('click', click)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      canvas.removeEventListener('mousemove', move)
      canvas.removeEventListener('click', click)
    }
  }, [onOpenArea, onSelectNode, selectedId])

  return <canvas ref={ref} className="w-full h-full block" />
}
