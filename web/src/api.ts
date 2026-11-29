export async function getJson<T = any>(url: string): Promise<T | null> {
  try {
    const r = await fetch(url);
    if (r.ok) return await r.json();
  } catch (e) {
    // Fallback if running on static host like GitHub Pages
  }

  // Fallbacks para GitHub Pages (modo demo sin backend local)
  if (url.includes('/feed/finance') || url.includes('/sentinel_feed.json')) {
    try {
      const base = import.meta.env.BASE_URL || '/';
      const r2 = await fetch(`${base.endsWith('/') ? base : base + '/'}data/sentinel_feed.json`);
      if (r2.ok) return await r2.json();
    } catch {}
  }
  if (url.includes('/hub/status')) {
    return {
      operator: { name: 'Jarvis Operator', port: 3000, online: true },
      finance: { name: 'Jarvis Finance', port: 0, online: true },
      security: { name: 'Jarvis Security', port: 8765, online: true }
    } as any;
  }
  if (url.includes('/api/jarvis/api/projects')) {
    return {
      projects: [
        { name: 'AgriTwin', type: 'Digital Twin', branch: 'main' },
        { name: 'Wetland Monitor', type: 'Geospatial/Sensor', branch: 'main' },
        { name: 'MauleRed', type: 'Comms Platform', branch: 'main' },
        { name: 'Caballero Jaguar', type: 'Neural Core', branch: 'main' },
        { name: 'Alina Studio OS', type: 'Virtual Engine', branch: 'main' },
        { name: 'Synthesis Lab', type: 'Physics Lab', branch: 'main' }
      ]
    } as any;
  }
  if (url.includes('/api/jarvis/api/obsidian')) {
    return {
      count: 14,
      notes: [
        { title: 'Agroecología Regenerativa', links: ['Modelos de Suelo', 'Biocibernética'] },
        { title: 'Biocibernética', links: ['Caballero Jaguar'] },
        { title: 'Modelos de Suelo', links: ['AgriTwin'] },
        { title: 'Tesis de Magíster', links: ['Wetland Monitor'] },
        { title: 'Gestión de Riesgo Financiero', links: ['Criterio de Kelly'] },
        { title: 'Criterio de Kelly', links: ['Telemetría Asimétrica'] },
        { title: 'Telemetría Asimétrica', links: [] },
        { title: 'Arquitectura Zero Trust', links: ['Sentinel Footprint'] },
        { title: 'Sentinel Footprint', links: [] }
      ]
    } as any;
  }
  if (url.includes('/api/sentinel/api/tracker')) {
    return [
      { platform: 'GitHub', username: 'danisantanderurrutia-coder', notes: 'Monitoreo de repositorios y secrets' },
      { platform: 'Email Principal', username: 'contacto@...', notes: 'Monitoreo en brechas HaveIBeenPwned' },
      { platform: 'Infraestructura Cloud', username: 'root@jarvis-cluster', notes: 'Auditoría TLS y cabeceras OWASP' }
    ] as any;
  }

  return null;
}
