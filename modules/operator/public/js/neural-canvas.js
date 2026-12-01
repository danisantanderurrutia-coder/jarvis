/**
 * JAGUAR // Unified Biocibernetic Spatial Engine
 * 
 * Expanded, Full-Viewport Integration:
 * 1. Broad GIS / LiDAR Topographic Terrain (Sweeping contour mesh across the whole bottom base)
 * 2. Real Obsidian Force-Directed Knowledge Graph (Expanded physics-based cluster cloud with hub scaling)
 * 3. Jaguar Neural Nexus (Central predatory constellation, large piercing amber eyes, biocibernetic anchors)
 * 
 * Aesthetic: Space Grotesk + Nordic Slate + Technical Amber + Carbon depths.
 */

class NeuralCanvas {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas.getContext('2d');

    // 3D Perspective & Orbit
    this.fov = 500;
    this.rotX = -0.12; // Isometric angle for depth view of terrain + graph
    this.rotY = 0;
    this.targetRotX = -0.12;
    this.targetRotY = 0;
    this.baseScale = 1.48; // Expanded to fill almost the entire central block
    this.time = 0;
    this.audioLevel = 0;
    this.state = 'IDLE';

    // Mouse Interaction
    this.mouse = { x: -999, y: -999, hoveredNode: null };

    // Layer 1: LiDAR Terrain Data (Expanded width & depth spanning the whole inferior block)
    this.terrainCols = 46;
    this.terrainRows = 30;
    this.terrainSpacing = 44;
    this.terrainGrid = [];

    // Layer 2: Real Obsidian Force-Directed Graph Data
    this.obsidianNotes = [];
    this.allNotes = [];
    this.activeLayer = 'maestro';
    this.isLocalBackend = false;
    this.graphNodes = [];
    this.graphEdges = [];
    this.dataPackets = [];

    // Layer 3: Jaguar Neural Nexus
    this.jaguarNodes = [];
    this.jaguarEdges = [];

    this.init();
  }

  async init() {
    this.resize();
    window.addEventListener('resize', () => this.resize());

    // Mouse orbit
    window.addEventListener('mousemove', (e) => {
      const cx = window.innerWidth / 2;
      const cy = window.innerHeight / 2;
      this.targetRotY = ((e.clientX - cx) / cx) * 0.45;
      this.targetRotX = -0.13 + ((e.clientY - cy) / cy) * 0.28;
      this.mouse.x = e.clientX;
      this.mouse.y = e.clientY;
    });

    // Build models
    this.buildTerrainLayer();
    this.buildJaguarNexus();
    await this.loadObsidianVault();

    this.canvas.addEventListener('click', () => {
      if (!this.mouse.hoveredNode) return;
      const node = this.mouse.hoveredNode.node;
      if (node.layer === 'finance' || node.layer === 'security') {
        window.parent.postMessage({ type: 'OPEN_MODE', mode: node.layer }, '*');
        return;
      }
      if (!this.isLocalBackend) {
        this.showToast(`🔒 "${node.title}" — Nota privada (${node.category}). Pasa a tu versión local (localhost:4000) para abrirla.`);
      } else {
        this.showToast(`◈ ${node.title} (${node.category}): ${node.summary || 'Nota local disponible en tu vault.'}`);
      }
    });

    this.animate();
  }

  resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = this.width * window.devicePixelRatio;
    this.canvas.height = this.height * window.devicePixelRatio;
    this.ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
  }

  setState(state) {
    this.state = state;
  }

  setAudioLevel(lvl) {
    this.audioLevel = Math.max(0, Math.min(1, lvl));
  }

  // --------------------------------------------------------------------------
  // LAYER 1: EXPANDED GIS / LiDAR TOPOGRAPHIC TERRAIN
  // --------------------------------------------------------------------------
  buildTerrainLayer() {
    this.terrainGrid = [];
    const cols = this.terrainCols;
    const rows = this.terrainRows;
    const sp = this.terrainSpacing;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = (c - cols / 2) * sp;
        const z = (r - rows / 2) * sp;
        const dist = Math.sqrt(x * x + z * z);

        // Sweeping topographic curves (wetland basin + hills + riverbed elevation)
        const elev = Math.sin(c * 0.20) * Math.cos(r * 0.20) * 44 
                   - Math.sin(dist * 0.010) * 36
                   + Math.cos(c * 0.10) * 22;

        this.terrainGrid.push({
          c, r, x, z,
          y: elev - 135, // Positioned at base
          baseY: elev - 135
        });
      }
    }
  }

  // --------------------------------------------------------------------------
  // LAYER 2: EXPANDED OBSIDIAN FORCE-DIRECTED KNOWLEDGE GRAPH
  // --------------------------------------------------------------------------
  showToast(msg) {
    const el = document.getElementById('graph-toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('visible');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => el.classList.remove('visible'), 4500);
  }

  setLayer(layer) {
    this.activeLayer = layer || 'maestro';
    this.buildForceGraph();
  }

  async loadObsidianVault() {
    this.allNotes = [];
    this.isLocalBackend = false;

    try {
      const res = await fetch('/api/obsidian');
      if (res.ok) {
        const data = await res.json();
        if (data.notes && data.notes.length > 0) {
          this.allNotes = data.notes;
          this.isLocalBackend = true;
        }
      }
    } catch (e) {}

    if (this.allNotes.length === 0) {
      try {
        const res2 = await fetch('./data/obsidian-graph.json');
        if (res2.ok) {
          const data2 = await res2.json();
          if (data2.notes && data2.notes.length > 0) {
            this.allNotes = data2.notes;
          }
        }
      } catch (e) {}
    }

    if (this.allNotes.length === 0) {
      this.allNotes = [
        { title: 'AGROTECH', category: 'Agro Tech', layer: 'agrotech', degree: 146, links: ['Agritwin', 'Permacultura'] },
        { title: 'Agritwin', category: 'Arquitectura', layer: 'agrotech', degree: 89, links: ['KioT Hardware', 'RewildMapper'] }
      ];
    }

    // Constelación Inversiones (Color propio: Cian / Azul Acero #38bdf8)
    const financeNodes = [
      { title: 'INVERSIONES QUANT', category: 'Estrategia Financiera', layer: 'finance', degree: 55, isAreaHub: true, links: ['Semáforo Asimétrico', 'Criterio de Kelly', 'Simulador Monte Carlo', 'Curva de Capital'] },
      { title: 'Semáforo Asimétrico', category: 'Inversiones', layer: 'finance', degree: 22, links: ['INVERSIONES QUANT', 'Curva de Capital'] },
      { title: 'Criterio de Kelly', category: 'Inversiones', layer: 'finance', degree: 26, links: ['INVERSIONES QUANT', 'Simulador Monte Carlo'] },
      { title: 'Simulador Monte Carlo', category: 'Inversiones', layer: 'finance', degree: 20, links: ['INVERSIONES QUANT', 'Criterio de Kelly'] },
      { title: 'Curva de Capital', category: 'Inversiones', layer: 'finance', degree: 18, links: ['INVERSIONES QUANT', 'Semáforo Asimétrico'] }
    ];

    // Constelación Sentinel (Color propio: Esmeralda #10b981)
    const securityNodes = [
      { title: 'SENTINEL DEVSECOPS', category: 'Seguridad Digital', layer: 'security', degree: 55, isAreaHub: true, links: ['Huella Digital', 'Auditoría OWASP', 'Escáner de Secretos', 'Monitor RGPD'] },
      { title: 'Huella Digital', category: 'Sentinel', layer: 'security', degree: 24, links: ['SENTINEL DEVSECOPS', 'Monitor RGPD'] },
      { title: 'Auditoría OWASP', category: 'Sentinel', layer: 'security', degree: 22, links: ['SENTINEL DEVSECOPS', 'Escáner de Secretos'] },
      { title: 'Escáner de Secretos', category: 'Sentinel', layer: 'security', degree: 20, links: ['SENTINEL DEVSECOPS', 'Auditoría OWASP'] },
      { title: 'Monitor RGPD', category: 'Sentinel', layer: 'security', degree: 16, links: ['SENTINEL DEVSECOPS', 'Huella Digital'] }
    ];

    this.allNotes = [...this.allNotes, ...financeNodes, ...securityNodes];
    this.buildForceGraph();
  }

  buildForceGraph() {
    this.graphNodes = [];
    this.graphEdges = [];
    this.dataPackets = [];

    this.obsidianNotes = this.activeLayer === 'maestro'
      ? this.allNotes
      : this.allNotes.filter(n => (n.layer || 'agrotech') === this.activeLayer);

    const noteIndexMap = {};

    // 1. Create nodes with degree-based mass & radius across a broad volume
    this.obsidianNotes.forEach((n, idx) => {
      const deg = n.degree || 1;
      const layer = n.layer || 'agrotech';
      const radius = Math.max(3.2, Math.min(13, 2.6 + Math.sqrt(deg) * 0.8));
      const isHub = deg > 24 || n.isAreaHub;

      let angle = (idx / Math.max(1, this.obsidianNotes.length)) * Math.PI * 2 + Math.random() * 0.25;
      let dist = 170 + Math.random() * 290;

      // Posicionar Inversiones a la derecha y Sentinel a la izquierda en modo Maestro
      if (this.activeLayer === 'maestro') {
        if (layer === 'finance') { angle = (Math.random() - 0.5) * 0.9; dist = 290 + Math.random() * 90; }
        else if (layer === 'security') { angle = Math.PI + (Math.random() - 0.5) * 0.9; dist = 290 + Math.random() * 90; }
      }

      const node = {
        idx,
        id: n.title,
        title: n.title,
        category: n.category,
        layer,
        isAreaHub: !!n.isAreaHub,
        degree: deg,
        links: n.links || [],
        summary: n.summary || '',
        radius,
        isHub,
        x: Math.cos(angle) * dist,
        y: 25 + (Math.random() - 0.5) * 200,
        z: Math.sin(angle) * dist,
        vx: 0, vy: 0, vz: 0
      };

      this.graphNodes.push(node);
      noteIndexMap[n.title] = idx;
    });

    // 2. Resolve real wikilink edges
    this.graphNodes.forEach((node) => {
      node.links.forEach((targetTitle) => {
        const targetIdx = noteIndexMap[targetTitle];
        if (targetIdx !== undefined && targetIdx !== node.idx) {
          const exists = this.graphEdges.some(e =>
            (e.source === node.idx && e.target === targetIdx) ||
            (e.source === targetIdx && e.target === node.idx)
          );
          if (!exists) {
            this.graphEdges.push({
              source: node.idx,
              target: targetIdx,
              layer: node.layer,
              length: 110 + Math.random() * 90
            });
          }
        }
      });
    });

    // 3. Pre-populate traveling data packets
    for (let p = 0; p < 28; p++) {
      if (this.graphEdges.length > 0) {
        this.dataPackets.push({
          edge: this.graphEdges[Math.floor(Math.random() * this.graphEdges.length)],
          progress: Math.random(),
          speed: 0.005 + Math.random() * 0.012
        });
      }
    }
  }

  // --------------------------------------------------------------------------
  // LAYER 3: ENLARGED JAGUAR NEURAL NEXUS (BIOCIBERNETIC CORE)
  // --------------------------------------------------------------------------
  buildJaguarNexus() {
    this.jaguarNodes = [];
    this.jaguarEdges = [];

    // Scaled up by ~1.7x for commanding central presence
    const half = [
      { id: 'nose', x: 0, y: 0, z: 68, size: 5.0 },
      { id: 'snout', x: 0, y: 28, z: 52, size: 4.2 },
      { id: 'brow', x: 0, y: 64, z: 36, size: 4.2 },
      { id: 'chin', x: 0, y: -34, z: 46, size: 3.8 },

      // Bilateral features
      { id: 'eye_R', x: 28, y: 42, z: 42, size: 8.5, isEye: true },
      { id: 'whisker_R', x: 42, y: -10, z: 44, size: 3.5 },
      { id: 'cheek_R', x: 72, y: 18, z: 20, size: 4.2 },
      { id: 'ear_tip_R', x: 62, y: 104, z: -6, size: 4.5 }
    ];

    const map = {};
    half.forEach(p => {
      if (p.x === 0) {
        this.jaguarNodes.push({ ...p, isJaguar: true });
        map[p.id] = this.jaguarNodes.length - 1;
      } else {
        this.jaguarNodes.push({ ...p, isJaguar: true });
        map[p.id] = this.jaguarNodes.length - 1;

        const leftId = p.id.replace('_R', '_L');
        this.jaguarNodes.push({ ...p, x: -p.x, id: leftId, isJaguar: true });
        map[leftId] = this.jaguarNodes.length - 1;
      }
    });

    const addEdge = (a, b) => {
      if (map[a] !== undefined && map[b] !== undefined) {
        this.jaguarEdges.push([map[a], map[b]]);
      }
    };
    const addSym = (a, b) => {
      addEdge(a + '_R', b + '_R');
      addEdge(a + '_L', b + '_L');
    };

    addEdge('nose', 'snout');
    addEdge('snout', 'brow');
    addEdge('nose', 'chin');
    addSym('nose', 'whisker');
    addSym('chin', 'whisker');
    addSym('snout', 'eye');
    addSym('brow', 'eye');
    addSym('eye', 'cheek');
    addSym('whisker', 'cheek');
    addSym('brow', 'ear_tip');
    addSym('cheek', 'ear_tip');
  }

  // --------------------------------------------------------------------------
  // FORCE-DIRECTED PHYSICS ENGINE (EXPANDED TO OCCUPY BROAD SPACE)
  // --------------------------------------------------------------------------
  updatePhysics() {
    if (this.graphNodes.length === 0) return;

    const nodes = this.graphNodes;
    const edges = this.graphEdges;
    const repulsionStrength = 750;
    const springStrength = 0.038;
    const centerGravity = 0.009; // Low gravity allows notes to fan out wide

    // 1. Coulomb Electrostatic Repulsion
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const dx = nodes[i].x - nodes[j].x;
        const dy = nodes[i].y - nodes[j].y;
        const dz = nodes[i].z - nodes[j].z;
        const distSq = dx * dx + dy * dy + dz * dz + 100;
        const dist = Math.sqrt(distSq);

        const force = (repulsionStrength * (nodes[i].radius * nodes[j].radius)) / distSq;
        const fx = (dx / dist) * force * 0.18;
        const fy = (dy / dist) * force * 0.18;
        const fz = (dz / dist) * force * 0.18;

        nodes[i].vx += fx;
        nodes[i].vy += fy;
        nodes[i].vz += fz;
        nodes[j].vx -= fx;
        nodes[j].vy -= fy;
        nodes[j].vz -= fz;
      }
    }

    // 2. Hooke's Law Spring Attraction
    edges.forEach(e => {
      const src = nodes[e.source];
      const dst = nodes[e.target];
      if (!src || !dst) return;

      const dx = dst.x - src.x;
      const dy = dst.y - src.y;
      const dz = dst.z - src.z;
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
      const displacement = dist - e.length;

      const fx = (dx / dist) * displacement * springStrength;
      const fy = (dy / dist) * displacement * springStrength;
      const fz = (dz / dist) * displacement * springStrength;

      src.vx += fx;
      src.vy += fy;
      src.vz += fz;
      dst.vx -= fx;
      dst.vy -= fy;
      dst.vz -= fz;
    });

    // 3. Central Gravity & Position Integration
    nodes.forEach(n => {
      n.vx -= n.x * centerGravity;
      n.vy -= (n.y - 25) * centerGravity; // Elevated above terrain
      n.vz -= n.z * centerGravity;

      n.vx *= 0.88;
      n.vy *= 0.88;
      n.vz *= 0.88;

      n.x += n.vx;
      n.y += n.vy;
      n.z += n.vz;
    });
  }

  // --------------------------------------------------------------------------
  // 3D PROJECTION (SCALED FOR FULL-VIEWPORT COVERAGE)
  // --------------------------------------------------------------------------
  project3D(x, y, z) {
    const cosY = Math.cos(this.rotY);
    const sinY = Math.sin(this.rotY);
    const cosX = Math.cos(this.rotX);
    const sinX = Math.sin(this.rotX);

    // Y rotation
    let x1 = x * cosY + z * sinY;
    let y1 = y;
    let z1 = -x * sinY + z * cosY;

    // X rotation
    let x2 = x1;
    let y2 = y1 * cosX - z1 * sinX;
    let z2 = y1 * sinX + z1 * cosX;

    const scale = this.fov / (this.fov + z2 + 420);
    const screenX = this.width / 2 + x2 * scale * this.baseScale;
    const screenY = this.height / 2 - y2 * scale * this.baseScale;

    return { x: screenX, y: screenY, z: z2, scale, visible: z2 + 420 > 10 };
  }

  // --------------------------------------------------------------------------
  // RENDER: UNIFIED BIOCIBERNETIC SPATIAL ENGINE
  // --------------------------------------------------------------------------
  render() {
    const ctx = this.ctx;
    const scanZ = ((this.time * 65) % 1300) - 650;

    // ------------------------------------------------------------------------
    // 1. RENDER EXPANDED TERRAIN (BROAD LiDAR TOPOGRAPHY SPANNING THE BASE)
    // ------------------------------------------------------------------------
    const cols = this.terrainCols;
    const rows = this.terrainRows;

    const projGrid = this.terrainGrid.map(pt => {
      const dY = pt.baseY + Math.sin(pt.c * 0.35 + this.time * 2) * (this.audioLevel * 14);
      return {
        ...this.project3D(pt.x, dY, pt.z),
        pt
      };
    });

    for (let r = 0; r < rows - 1; r++) {
      for (let c = 0; c < cols - 1; c++) {
        const i0 = r * cols + c;
        const i1 = r * cols + (c + 1);
        const i2 = (r + 1) * cols + c;

        const p0 = projGrid[i0];
        const p1 = projGrid[i1];
        const p2 = projGrid[i2];

        if (p0.visible && p1.visible) {
          const nearLiDAR = Math.abs(p0.pt.z - scanZ) < 35;
          ctx.strokeStyle = nearLiDAR 
            ? 'rgba(56, 189, 248, 0.65)' 
            : 'rgba(255, 255, 255, 0.055)';
          ctx.lineWidth = nearLiDAR ? 1.2 : 0.5;

          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
        }

        if (p0.visible && p2.visible) {
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
          ctx.lineWidth = 0.5;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.stroke();
        }
      }
    }

    // ------------------------------------------------------------------------
    // 2. RENDER EXPANDED OBSIDIAN FORCE GRAPH
    // ------------------------------------------------------------------------
    this.mouse.hoveredNode = null;
    let closestDist = 24;

    const projGraph = this.graphNodes.map((n, i) => {
      const p = this.project3D(n.x, n.y, n.z);

      if (p.visible) {
        const dx = p.x - this.mouse.x;
        const dy = p.y - this.mouse.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < closestDist) {
          closestDist = dist;
          this.mouse.hoveredNode = { node: n, proj: p };
        }
      }
      return { ...p, node: n, idx: i };
    });

    // Draw real Obsidian Wikilink threads
    this.graphEdges.forEach(e => {
      const p1 = projGraph[e.source];
      const p2 = projGraph[e.target];
      if (!p1.visible || !p2.visible) return;

      const isHubLink = p1.node.isHub || p2.node.isHub;
      const lyr = p1.node.layer;
      if (lyr === 'finance') ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
      else if (lyr === 'security') ctx.strokeStyle = 'rgba(16, 185, 129, 0.35)';
      else if (lyr === 'conocimiento') ctx.strokeStyle = isHubLink ? 'rgba(167, 139, 250, 0.32)' : 'rgba(167, 139, 250, 0.14)';
      else ctx.strokeStyle = isHubLink ? 'rgba(245, 158, 11, 0.26)' : 'rgba(255, 255, 255, 0.09)';
      ctx.lineWidth = isHubLink ? 1.0 : 0.6;

      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    });

    // Traveling Data Packets along Wikilinks
    this.dataPackets.forEach(pkt => {
      pkt.progress += pkt.speed * (1 + this.audioLevel * 2);
      if (pkt.progress >= 1) {
        pkt.progress = 0;
        if (this.graphEdges.length > 0) {
          pkt.edge = this.graphEdges[Math.floor(Math.random() * this.graphEdges.length)];
        }
      }

      const p1 = projGraph[pkt.edge.source];
      const p2 = projGraph[pkt.edge.target];
      if (p1 && p2 && p1.visible && p2.visible) {
        const t = pkt.progress;
        const px = p1.x + (p2.x - p1.x) * t;
        const py = p1.y + (p2.y - p1.y) * t;

        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(px, py, 2.2 * p1.scale, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // Draw Obsidian Nodes sorted by depth
    const sortedNodes = [...projGraph].sort((a, b) => b.z - a.z);
    sortedNodes.forEach(({ x, y, scale, visible, node }) => {
      if (!visible) return;

      const r = node.radius * scale;

      const lyrColor = node.layer === 'finance' ? '#38bdf8' : node.layer === 'security' ? '#10b981' : node.layer === 'conocimiento' ? '#a78bfa' : '#f59e0b';
      if (node.isHub) {
        ctx.fillStyle = lyrColor;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = lyrColor + '66';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(x, y, r * 1.7, 0, Math.PI * 2);
        ctx.stroke();

        ctx.font = '600 11px Space Grotesk, sans-serif';
        ctx.fillStyle = '#f8fafc';
        ctx.textAlign = 'center';
        ctx.fillText(node.title, x, y + r + 13);
      } else {
        ctx.fillStyle = node.layer === 'agrotech' ? 'rgba(255, 255, 255, 0.75)' : lyrColor + 'cc';
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // Hover Card for Obsidian Note
    if (this.mouse.hoveredNode) {
      const { node, proj } = this.mouse.hoveredNode;
      ctx.save();
      ctx.font = '500 12px Space Grotesk, sans-serif';
      const title = `◈ ${node.title}`;
      const hint = (node.layer === 'finance' || node.layer === 'security') ? 'CLIC PARA ABRIR' : (!this.isLocalBackend ? 'SOLO LOCAL' : `${node.degree} ENLACES`);
      const meta = `[${(node.layer || 'OBSIDIAN').toUpperCase()} // ${node.category}]  •  ${hint}`;
      const w = Math.max(ctx.measureText(title).width, ctx.measureText(meta).width) + 26;

      ctx.fillStyle = 'rgba(11, 16, 27, 0.95)';
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(proj.x + 14, proj.y - 20, w, 44, 4);
      else ctx.rect(proj.x + 14, proj.y - 20, w, 44);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#f59e0b';
      ctx.font = '500 9.5px JetBrains Mono, monospace';
      ctx.fillText(meta, proj.x + 22, proj.y - 4);

      ctx.fillStyle = '#ffffff';
      ctx.font = '600 12px Space Grotesk, sans-serif';
      ctx.fillText(title, proj.x + 22, proj.y + 14);
      ctx.restore();
    }

    // ------------------------------------------------------------------------
    // 3. RENDER ENLARGED JAGUAR NEURAL NEXUS (BIOCIBERNETIC CORE)
    // ------------------------------------------------------------------------
    const projJaguar = this.jaguarNodes.map(pt => {
      const curY = pt.y + 20 + Math.sin(this.time * 2) * 2.5;
      return {
        ...this.project3D(pt.x, curY, pt.z + 10),
        pt
      };
    });

    // Draw Jaguar Facet Edges
    this.jaguarEdges.forEach(([a, b]) => {
      const p1 = projJaguar[a];
      const p2 = projJaguar[b];
      if (!p1.visible || !p2.visible) return;

      ctx.strokeStyle = 'rgba(245, 158, 11, 0.45)';
      ctx.lineWidth = 1.3 * p1.scale;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    });

    // Draw Jaguar Eyes (Emissive Amber Jewels)
    projJaguar.forEach(({ x, y, scale, visible, pt }) => {
      if (!visible) return;

      if (pt.isEye) {
        const eyeIntensity = 1 + this.audioLevel * 2.2;
        const eyeR = Math.max(4.5, pt.size * scale * eyeIntensity);

        // Outer radial amber glow
        const grad = ctx.createRadialGradient(x, y, 0, x, y, eyeR * 4.2);
        grad.addColorStop(0, '#fbbf24');
        grad.addColorStop(0.4, 'rgba(245, 158, 11, 0.65)');
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y, eyeR * 4.2, 0, Math.PI * 2);
        ctx.fill();

        // Sharp white jewel pupil
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(x, y, eyeR * 0.7, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(245, 158, 11, 0.85)';
        ctx.beginPath();
        ctx.arc(x, y, pt.size * scale * 0.9, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // Nexus Anchor Axon to the Ground Terrain
    const noseP = projJaguar[0];
    const terrainCenterP = this.project3D(0, -135, 0);
    if (noseP && terrainCenterP && noseP.visible && terrainCenterP.visible) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
      ctx.setLineDash([3, 4]);
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(noseP.x, noseP.y);
      ctx.lineTo(terrainCenterP.x, terrainCenterP.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  // --------------------------------------------------------------------------
  // MAIN ANIMATION LOOP
  // --------------------------------------------------------------------------
  animate() {
    requestAnimationFrame(() => this.animate());

    this.time += 0.016;

    // Smooth rotational damping
    this.rotX += (this.targetRotX - this.rotX) * 0.05;
    this.rotY += (this.targetRotY - this.rotY) * 0.05;

    // Continuous force-directed physics
    this.updatePhysics();

    this.ctx.clearRect(0, 0, this.width, this.height);
    this.render();
  }
}

// Export globally
window.NeuralCanvas = NeuralCanvas;
