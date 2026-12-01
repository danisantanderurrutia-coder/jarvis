// Jarvis Hub: gateway + shell. Cada módulo conserva su propio proceso/repo.
const express = require('express');
const path = require('path');
const fs = require('fs');
const cfg = require('./modules.config.json');

const app = express();
const DIST = path.join(__dirname, '..', 'web', 'dist');
// Feed de Inversiones leído directo del módulo 03 (no requiere su servidor Vite)
app.get('/feed/finance', (_req, res) => {
  const f = path.join(__dirname, cfg.modules.finance.dir, 'data', 'sentinel_feed.json');
  fs.existsSync(f) ? res.type('json').send(fs.readFileSync(f)) : res.status(404).json({ error: 'feed no disponible' });
});

// Estado de todos los módulos
app.get('/hub/status', async (_req, res) => {
  const out = {};
  await Promise.all(Object.entries(cfg.modules).map(async ([id, m]) => {
    if (m.feedOnly) { out[id] = { name: m.name, port: 0, online: fs.existsSync(path.join(__dirname, m.dir, 'data', 'sentinel_feed.json')) }; return; }
    try {
      const r = await fetch(`http://127.0.0.1:${m.port}${m.health}`, { signal: AbortSignal.timeout(1500) });
      out[id] = { name: m.name, port: m.port, online: r.ok };
    } catch { out[id] = { name: m.name, port: m.port, online: false }; }
  }));
  res.json(out);
});

// Proxy de APIs (mismo origen para el shell y el iframe del operador)
const proxies = { jarvis: 'operator', sentinel: 'security' };
for (const [prefix, id] of Object.entries(proxies)) {
  app.use(`/api/${prefix}`, express.raw({ type: '*/*' }), async (req, res) => {
    try {
      const target = `http://127.0.0.1:${cfg.modules[id].port}${req.url === '/' ? '' : req.url}`;
      const options = {
        method: req.method,
        headers: {},
        signal: AbortSignal.timeout(15000),
      };
      if (req.headers['content-type']) {
        options.headers['content-type'] = req.headers['content-type'];
      }
      if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) && req.body && req.body.length > 0) {
        options.body = req.body;
      }
      const r = await fetch(target, options);
      res.status(r.status).type(r.headers.get('content-type') || 'application/json').send(await r.text());
    } catch {
      res.status(502).json({ error: `${id} offline` });
    }
  });
}

// Rutas directas del operador dentro del iframe (/api/obsidian, /api/projects, /api/status, /api/chat, /api/tts, /api/engine, /api/antigravity)
for (const opRoute of ['/api/obsidian', '/api/projects', '/api/status', '/api/chat', '/api/tts', '/api/engine', '/api/antigravity']) {
  app.use(opRoute, express.raw({ type: '*/*' }), async (req, res) => {
    try {
      const target = `http://127.0.0.1:${cfg.modules.operator.port}${req.originalUrl}`;
      const options = { method: req.method, headers: {}, signal: AbortSignal.timeout(15000) };
      if (req.headers['content-type']) options.headers['content-type'] = req.headers['content-type'];
      if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) && req.body && req.body.length > 0) options.body = req.body;
      const r = await fetch(target, options);
      res.status(r.status).type(r.headers.get('content-type') || 'application/json').send(await r.text());
    } catch {
      res.status(502).json({ error: 'operator offline' });
    }
  });
}

app.use(express.static(DIST));
app.get(/^\/(?!api|hub|feed).*/, (_req, res) => res.sendFile(path.join(DIST, 'index.html')));

app.listen(cfg.hubPort, () => console.log(`Jarvis Hub → http://localhost:${cfg.hubPort}`));
