import { useEffect, useRef } from 'react'
import { getJson } from './api'

export type AreaId = 'finance' | 'security'
export type NodeSelection = { id: string; label: string; kind: 'core' | 'area' | 'project' | 'note'; details?: any }

export function Neural3DCanvas({
  selectedId,
  onSelectNode,
  onOpenArea
}: {
  selectedId?: string
  onSelectNode: (node: NodeSelection) => void
  onOpenArea: (a: AreaId) => void
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current!
    const ctx = canvas.getContext('2d')!
    let animationFrameId = 0
    const dpr = Math.min(window.devicePixelRatio || 1, 2)

    // 3D Perspective & Orbit parameters
    const fov = 500
    let rotX = -0.14
    let rotY = 0
    let targetRotX = -0.14
    let targetRotY = 0
    const baseScale = 1.35
    let time = 0

    // Dimensions
    let W = 0, H = 0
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

    // Mouse Tracking
    const mouse = { x: -999, y: -999, hoveredNode: null as any }
    const onMouseMove = (e: MouseEvent) => {
      const r = canvas.getBoundingClientRect()
      mouse.x = e.clientX - r.left
      mouse.y = e.clientY - r.top

      const cx = W / 2
      const cy = H / 2
      targetRotY = ((mouse.x - cx) / cx) * 0.42
      targetRotX = -0.14 + ((mouse.y - cy) / cy) * 0.25
    }
    canvas.addEventListener('mousemove', onMouseMove)

    // 1. LAYER: LIDAR TOPOGRAPHIC TERRAIN
    const terrainCols = 40
    const terrainRows = 26
    const terrainSpacing = 42
    const terrainGrid: Array<{ c: number; r: number; x: number; z: number; y: number; baseY: number }> = []

    for (let r = 0; r < terrainRows; r++) {
      for (let c = 0; c < terrainCols; c++) {
        const x = (c - terrainCols / 2) * terrainSpacing
        const z = (r - terrainRows / 2) * terrainSpacing
        const dist = Math.sqrt(x * x + z * z)
        const elev = Math.sin(c * 0.22) * Math.cos(r * 0.22) * 40 - Math.sin(dist * 0.012) * 32 + Math.cos(c * 0.12) * 18
        terrainGrid.push({
          c, r, x, z,
          y: elev - 130,
          baseY: elev - 130
        })
      }
    }

    // 2. LAYER: JAGUAR NEURAL NEXUS (BIOCIBERNETIC CONSTELLATION)
    const jaguarNodes: Array<{ id: string; x: number; y: number; z: number; size: number; isEye?: boolean }> = []
    const jaguarEdges: Array<[number, number]> = []
    const half = [
      { id: 'nose', x: 0, y: 0, z: 68, size: 4.8 },
      { id: 'snout', x: 0, y: 28, z: 52, size: 4.0 },
      { id: 'brow', x: 0, y: 64, z: 36, size: 4.0 },
      { id: 'chin', x: 0, y: -34, z: 46, size: 3.6 },
      { id: 'eye_R', x: 28, y: 42, z: 42, size: 8.5, isEye: true },
      { id: 'whisker_R', x: 42, y: -10, z: 44, size: 3.4 },
      { id: 'cheek_R', x: 72, y: 18, z: 20, size: 4.0 },
      { id: 'ear_tip_R', x: 62, y: 104, z: -6, size: 4.2 }
    ]
    const mapJag: Record<string, number> = {}
    half.forEach(p => {
      if (p.x === 0) {
        jaguarNodes.push({ ...p })
        mapJag[p.id] = jaguarNodes.length - 1
      } else {
        jaguarNodes.push({ ...p })
        mapJag[p.id] = jaguarNodes.length - 1
        const leftId = p.id.replace('_R', '_L')
        jaguarNodes.push({ ...p, x: -p.x, id: leftId })
        mapJag[leftId] = jaguarNodes.length - 1
      }
    })
    const addEdge = (a: string, b: string) => {
      if (mapJag[a] !== undefined && mapJag[b] !== undefined) {
        jaguarEdges.push([mapJag[a], mapJag[b]])
      }
    }
    const addSym = (a: string, b: string) => {
      addEdge(a + '_R', b + '_R')
      addEdge(a + '_L', b + '_L')
    }
    addEdge('nose', 'snout')
    addEdge('snout', 'brow')
    addEdge('nose', 'chin')
    addSym('nose', 'whisker')
    addSym('chin', 'whisker')
    addSym('snout', 'eye')
    addSym('brow', 'eye')
    addSym('eye', 'cheek')
    addSym('whisker', 'cheek')
    addSym('brow', 'ear_tip')
    addSym('cheek', 'ear_tip')

    // 3. LAYER: OBSIDIAN KNOWLEDGE GRAPH & WORKSPACE HUBS
    type GraphNode = {
      id: string
      title: string
      x: number
      y: number
      z: number
      vx: number
      vy: number
      vz: number
      isHub?: boolean
      isArea?: boolean
      areaId?: AreaId
      isProject?: boolean
      projectMeta?: any
      degree: number
      category: string
      targetRadius: number
    }
    const graphNodes: GraphNode[] = []
    const graphEdges: Array<{ source: number; target: number }> = []
    const dataPackets: Array<{ edge: { source: number; target: number }; progress: number; speed: number }> = []

    const loadData = async () => {
      // Satélites estratégicos (Inversiones y Seguridad)
      graphNodes.push({
        id: 'area:finance',
        title: 'INVERSIONES // QUANT',
        x: 180, y: -20, z: 120,
        vx: 0, vy: 0, vz: 0,
        isHub: true, isArea: true, areaId: 'finance',
        degree: 45, category: 'Finanzas Asimétricas', targetRadius: 6.5
      })
      graphNodes.push({
        id: 'area:security',
        title: 'SEGURIDAD // SENTINEL',
        x: -180, y: -20, z: 120,
        vx: 0, vy: 0, vz: 0,
        isHub: true, isArea: true, areaId: 'security',
        degree: 42, category: 'DevSecOps & Ciberseguridad', targetRadius: 6.5
      })

      // Proyectos Workspaces
      const proj = await getJson('/api/jarvis/api/projects')
      const pList = (proj?.projects ?? []).slice(0, 18)
      pList.forEach((p: any, idx: number) => {
        const angle = (idx / pList.length) * Math.PI * 2
        const r = 210 + (idx % 2) * 50
        graphNodes.push({
          id: 'proj:' + p.name,
          title: p.name,
          x: Math.cos(angle) * r,
          y: -60 + Math.sin(angle) * 35,
          z: Math.sin(angle) * r,
          vx: 0, vy: 0, vz: 0,
          isProject: true,
          projectMeta: p,
          degree: p.isCurrent ? 50 : 25,
          category: p.type || 'Workspace',
          targetRadius: p.isCurrent ? 6 : 4
        })
      })

      // Obsidian Vault Notes
      const obs = await getJson('/api/jarvis/api/obsidian')
      const notes = (obs?.notes ?? []).slice(0, 36)
      const titleToIdx = new Map<string, number>()
      graphNodes.forEach((n, idx) => titleToIdx.set(n.title.toLowerCase(), idx))

      notes.forEach((n: any, idx: number) => {
        const angle = (idx / notes.length) * Math.PI * 2
        const rad = 130 + Math.random() * 110
        const nodeIdx = graphNodes.length
        titleToIdx.set(n.title.toLowerCase(), nodeIdx)
        graphNodes.push({
          id: 'obs:' + n.title,
          title: n.title,
          x: Math.cos(angle) * rad,
          y: -30 + (Math.random() - 0.5) * 80,
          z: Math.sin(angle) * rad,
          vx: 0, vy: 0, vz: 0,
          isHub: (n.links?.length || 0) > 3,
          degree: (n.links?.length || 0) * 8 + 12,
          category: n.category || 'Obsidian Vault',
          targetRadius: (n.links?.length || 0) > 3 ? 5.5 : 3.5
        })
      })

      // Enlaces Wikilinks
      notes.forEach((n: any) => {
        const sIdx = titleToIdx.get(n.title.toLowerCase())
        if (sIdx === undefined) return
        ;(n.links || []).forEach((linkTitle: string) => {
          const tIdx = titleToIdx.get(linkTitle.toLowerCase())
          if (tIdx !== undefined && sIdx !== tIdx) {
            graphEdges.push({ source: sIdx, target: tIdx })
          }
        })
      })

      // Conexiones de proyectos a satélites
      graphNodes.forEach((gn, idx) => {
        if (gn.isProject) {
          if (gn.title.toLowerCase().includes('invers') || gn.title.toLowerCase().includes('stock')) {
            graphEdges.push({ source: 0, target: idx })
          } else if (gn.title.toLowerCase().includes('sentinel') || gn.title.toLowerCase().includes('segur')) {
            graphEdges.push({ source: 1, target: idx })
          } else if (idx % 3 === 0) {
            graphEdges.push({ source: 0, target: idx })
          } else {
            graphEdges.push({ source: 1, target: idx })
          }
        }
      })

      // Paquetes de datos que recorren los enlaces
      for (let i = 0; i < 22; i++) {
        if (graphEdges.length > 0) {
          dataPackets.push({
            edge: graphEdges[Math.floor(Math.random() * graphEdges.length)],
            progress: Math.random(),
            speed: 0.005 + Math.random() * 0.008
          })
        }
      }
    }
    loadData()

    // Proyección 3D a 2D
    const project3D = (x: number, y: number, z: number) => {
      // Rotación Y (azimut / horizontal)
      const cosY = Math.cos(rotY)
      const sinY = Math.sin(rotY)
      const x1 = x * cosY - z * sinY
      const z1 = z * cosY + x * sinY

      // Rotación X (elevación / inclinación isométrica)
      const cosX = Math.cos(rotX)
      const sinX = Math.sin(rotX)
      const y2 = y * cosX - z1 * sinX
      const z2 = z1 * cosX + y * sinX

      const cameraZ = fov * 1.55
      const totalZ = cameraZ + z2
      if (totalZ <= 10) return { x: 0, y: 0, scale: 0, visible: false }

      const scale = (cameraZ / totalZ) * baseScale
      return {
        x: W / 2 + x1 * scale,
        y: H / 2 - y2 * scale,
        scale,
        visible: true,
        depth: z2
      }
    }

    // Bucle Principal de Renderizado
    const render = () => {
      time += 0.02
      rotX += (targetRotX - rotX) * 0.08
      rotY += (targetRotY - rotY) * 0.08

      ctx.clearRect(0, 0, W, H)

      // 1. RENDERIZAR MALLA LiDAR TOPOGRÁFICA
      const scanZ = ((time * 70) % 1200) - 600
      const projGrid = terrainGrid.map(pt => ({
        ...project3D(pt.x, pt.baseY, pt.z),
        pt
      }))

      for (let r = 0; r < terrainRows - 1; r++) {
        for (let c = 0; c < terrainCols - 1; c++) {
          const i0 = r * terrainCols + c
          const i1 = r * terrainCols + (c + 1)
          const i2 = (r + 1) * terrainCols + c

          const p0 = projGrid[i0]
          const p1 = projGrid[i1]
          const p2 = projGrid[i2]

          if (p0.visible && p1.visible) {
            const nearScan = Math.abs(p0.pt.z - scanZ) < 35
            ctx.strokeStyle = nearScan ? 'rgba(56, 189, 248, 0.65)' : 'rgba(255, 255, 255, 0.045)'
            ctx.lineWidth = nearScan ? 1.2 : 0.5
            ctx.beginPath()
            ctx.moveTo(p0.x, p0.y)
            ctx.lineTo(p1.x, p1.y)
            ctx.stroke()
          }

          if (p0.visible && p2.visible) {
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)'
            ctx.lineWidth = 0.5
            ctx.beginPath()
            ctx.moveTo(p0.x, p0.y)
            ctx.lineTo(p2.x, p2.y)
            ctx.stroke()
          }
        }
      }

      // 2. RENDERIZAR ENLACES DE GRAFO & PAQUETES
      mouse.hoveredNode = null
      let closest = 28

      const projGraph = graphNodes.map((n, i) => {
        // Leve física orbital armónica
        const curY = n.y + Math.sin(time * 1.5 + i) * 3
        const p = project3D(n.x, curY, n.z)
        if (p.visible) {
          const dx = p.x - mouse.x
          const dy = p.y - mouse.y
          const d = Math.hypot(dx, dy)
          if (d < closest) {
            closest = d
            mouse.hoveredNode = { node: n, proj: p }
          }
        }
        return { ...p, node: n, idx: i }
      })

      // Dibujar hilos de wikilinks y workspaces
      graphEdges.forEach(e => {
        const p1 = projGraph[e.source]
        const p2 = projGraph[e.target]
        if (!p1?.visible || !p2?.visible) return

        const isHub = p1.node.isHub || p2.node.isHub || p1.node.isArea || p2.node.isArea
        ctx.strokeStyle = isHub ? 'rgba(245, 158, 11, 0.32)' : 'rgba(255, 255, 255, 0.08)'
        ctx.lineWidth = isHub ? 1.1 : 0.6
        ctx.beginPath()
        ctx.moveTo(p1.x, p1.y)
        ctx.lineTo(p2.x, p2.y)
        ctx.stroke()
      })

      // Paquetes de datos viajando
      dataPackets.forEach(pkt => {
        pkt.progress += pkt.speed
        if (pkt.progress >= 1) {
          pkt.progress = 0
          if (graphEdges.length > 0) {
            pkt.edge = graphEdges[Math.floor(Math.random() * graphEdges.length)]
          }
        }
        const p1 = projGraph[pkt.edge.source]
        const p2 = projGraph[pkt.edge.target]
        if (p1?.visible && p2?.visible) {
          const px = p1.x + (p2.x - p1.x) * pkt.progress
          const py = p1.y + (p2.y - p1.y) * pkt.progress
          ctx.fillStyle = '#f59e0b'
          ctx.beginPath()
          ctx.arc(px, py, 1.6, 0, Math.PI * 2)
          ctx.fill()
        }
      })

      // 3. RENDERIZAR NODOS DE OBSIDIAN Y WORKSPACES
      projGraph.forEach(p => {
        if (!p.visible) return
        const n = p.node
        const isHovered = mouse.hoveredNode?.node.id === n.id || selectedId === n.id

        if (n.isArea) {
          // Satélite de área (Inversiones o Seguridad)
          ctx.fillStyle = n.areaId === 'finance' ? '#fbbf24' : '#34d399'
          ctx.beginPath()
          ctx.arc(p.x, p.y, (n.targetRadius + (isHovered ? 3 : 0)) * p.scale, 0, Math.PI * 2)
          ctx.fill()
        } else if (n.isProject) {
          // Workspace
          ctx.fillStyle = isHovered ? '#60a5fa' : '#3b82f6'
          ctx.beginPath()
          ctx.arc(p.x, p.y, (n.targetRadius + (isHovered ? 2.5 : 0)) * p.scale, 0, Math.PI * 2)
          ctx.fill()
        } else {
          // Obsidian Note
          ctx.fillStyle = n.isHub ? '#f59e0b' : 'rgba(255, 255, 255, 0.65)'
          ctx.beginPath()
          ctx.arc(p.x, p.y, n.targetRadius * p.scale, 0, Math.PI * 2)
          ctx.fill()
        }

        // Título si es hub, área o hover
        if (n.isArea || n.isHub || n.isProject || isHovered) {
          ctx.font = n.isArea ? '600 11px Inter, sans-serif' : '500 10px Inter, sans-serif'
          ctx.fillStyle = isHovered ? '#ffffff' : n.isArea ? '#f1f5f9' : '#94a3b8'
          ctx.textAlign = 'center'
          ctx.fillText(n.title, p.x, p.y - (n.targetRadius * p.scale + 6))
        }
      })

      // 4. RENDERIZAR JAGUAR NEURAL NEXUS (CONSTELACIÓN BIOCIBERNÉTICA CENTRAL)
      const projJaguar = jaguarNodes.map(pt => {
        const curY = pt.y + 15 + Math.sin(time * 2) * 2.5
        return {
          ...project3D(pt.x, curY, pt.z + 15),
          pt
        }
      })

      // Líneas de la máscara del Jaguar
      jaguarEdges.forEach(([a, b]) => {
        const p1 = projJaguar[a]
        const p2 = projJaguar[b]
        if (!p1?.visible || !p2?.visible) return

        ctx.strokeStyle = 'rgba(245, 158, 11, 0.48)'
        ctx.lineWidth = 1.3 * p1.scale
        ctx.beginPath()
        ctx.moveTo(p1.x, p1.y)
        ctx.lineTo(p2.x, p2.y)
        ctx.stroke()
      })

      // Ojos ambarinos brillantes y nodos del Jaguar
      projJaguar.forEach(({ x, y, scale, visible, pt }) => {
        if (!visible) return

        if (pt.isEye) {
          const eyeR = Math.max(4.5, pt.size * scale)
          // Brillo radial de joya ambarina
          const grad = ctx.createRadialGradient(x, y, 0, x, y, eyeR * 3.5)
          grad.addColorStop(0, '#fbbf24')
          grad.addColorStop(0.4, 'rgba(245, 158, 11, 0.7)')
          grad.addColorStop(1, 'rgba(0, 0, 0, 0)')

          ctx.fillStyle = grad
          ctx.beginPath()
          ctx.arc(x, y, eyeR * 3.5, 0, Math.PI * 2)
          ctx.fill()

          // Pupila blanca de alta precisión
          ctx.fillStyle = '#ffffff'
          ctx.beginPath()
          ctx.arc(x, y, eyeR * 0.7, 0, Math.PI * 2)
          ctx.fill()
        } else {
          ctx.fillStyle = 'rgba(245, 158, 11, 0.85)'
          ctx.beginPath()
          ctx.arc(x, y, pt.size * scale * 0.85, 0, Math.PI * 2)
          ctx.fill()
        }
      })

      // Eje de anclaje de la máscara del Jaguar al terreno
      const noseP = projJaguar[0]
      const terrainCenterP = project3D(0, -130, 0)
      if (noseP?.visible && terrainCenterP?.visible) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)'
        ctx.setLineDash([3, 4])
        ctx.lineWidth = 0.8
        ctx.beginPath()
        ctx.moveTo(noseP.x, noseP.y)
        ctx.lineTo(terrainCenterP.x, terrainCenterP.y)
        ctx.stroke()
        ctx.setLineDash([])
      }

      // 5. TOOLTIP HOVER TÉCNICO ELEGANTE
      if (mouse.hoveredNode) {
        const { node, proj } = mouse.hoveredNode
        ctx.save()
        ctx.font = '500 11px Inter, sans-serif'
        const title = `◈ ${node.title}`
        const meta = `[${node.category.toUpperCase()}] • ${node.degree} ENLACES`
        const w = Math.max(ctx.measureText(title).width, ctx.measureText(meta).width) + 24

        ctx.fillStyle = 'rgba(12, 16, 24, 0.94)'
        ctx.strokeStyle = '#f59e0b'
        ctx.lineWidth = 1
        ctx.beginPath()
        if (ctx.roundRect) ctx.roundRect(proj.x + 12, proj.y - 18, w, 40, 6)
        else ctx.rect(proj.x + 12, proj.y - 18, w, 40)
        ctx.fill()
        ctx.stroke()

        ctx.fillStyle = '#f59e0b'
        ctx.font = '500 9px JetBrains Mono, monospace'
        ctx.fillText(meta, proj.x + 20, proj.y - 3)

        ctx.fillStyle = '#ffffff'
        ctx.font = '600 11px Inter, sans-serif'
        ctx.fillText(title, proj.x + 20, proj.y + 13)
        ctx.restore()
      }

      canvas.style.cursor = mouse.hoveredNode ? 'pointer' : 'default'
      animationFrameId = requestAnimationFrame(render)
    }

    render()

    // Manejo de Clics
    const onClick = () => {
      if (!mouse.hoveredNode) return
      const n = mouse.hoveredNode.node
      if (n.isArea) {
        onOpenArea(n.areaId!)
      } else {
        onSelectNode({
          id: n.id,
          label: n.title,
          kind: n.isProject ? 'project' : 'note',
          details: n.projectMeta
        })
      }
    }
    canvas.addEventListener('click', onClick)

    return () => {
      cancelAnimationFrame(animationFrameId)
      window.removeEventListener('resize', resize)
      canvas.removeEventListener('mousemove', onMouseMove)
      canvas.removeEventListener('click', onClick)
    }
  }, [onOpenArea, onSelectNode, selectedId])

  return <canvas ref={canvasRef} className="w-full h-full block" />
}
