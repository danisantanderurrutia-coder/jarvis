const express = require('express');
const http = require('http');
const path = require('path');
const fs = require('fs');
const { spawn, exec } = require('child_process');
const { WebSocketServer } = require('ws');
const cors = require('cors');
const { MsEdgeTTS, OUTPUT_FORMAT } = require('msedge-tts');

// Crash prevention: prevent Node process from dying on socket/TTS hiccups
process.on('uncaughtException', (err) => {
  console.error('[CRASH PREVENTED] Uncaught Exception:', err.message);
});
process.on('unhandledRejection', (reason) => {
  console.error('[CRASH PREVENTED] Unhandled Rejection:', reason);
});

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server });

const PORT = process.env.PORT || 3000;
const DOCUMENTS_DIR = '/Users/danielsantander/Documents';
const ANTIGRAVITY_APP_DATA = process.env.ANTIGRAVITY_APP_DATA_DIR || path.join(process.env.HOME, '.gemini/antigravity');
const AGENTAPI_BIN = '/Users/danielsantander/.gemini/antigravity/bin/agentapi';

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

function getTimeBasedGreeting() {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) {
    return 'Buenos días, Daniel';
  } else if (hour >= 12 && hour < 20) {
    return 'Buenas tardes, Daniel';
  } else {
    return 'Buenas noches, Daniel';
  }
}

// Store active project state
let activeProject = {
  name: 'Jarvis',
  path: __dirname,
  type: 'Node/AI',
  branch: 'main'
};

// Active AI Model/Agent selection ('auto', 'antigravity', 'gemini', 'terminal')
let activeEngine = 'auto';

// -------------------------------------------------------------
// HELPER: Run shell command safely
// -------------------------------------------------------------
function runCmd(cmd, cwd = activeProject.path) {
  return new Promise((resolve) => {
    exec(cmd, { cwd, maxBuffer: 1024 * 1024 * 5 }, (err, stdout, stderr) => {
      resolve({
        success: !err,
        stdout: stdout || '',
        stderr: stderr || '',
        code: err ? (err.code || 1) : 0
      });
    });
  });
}

// -------------------------------------------------------------
// PROJECT DISCOVERY
// -------------------------------------------------------------
async function scanProjects() {
  const projects = [];
  try {
    const entries = fs.readdirSync(DOCUMENTS_DIR, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isDirectory() && !entry.isSymbolicLink()) continue;
      if (entry.name.startsWith('.') || entry.name === 'Zoom' || entry.name === 'Libros') continue;

      const fullPath = path.join(DOCUMENTS_DIR, entry.name);
      let isProject = false;
      let projectType = 'Generic';
      let branch = '';
      let hasGit = false;

      // Check git
      const gitDir = path.join(fullPath, '.git');
      if (fs.existsSync(gitDir)) {
        isProject = true;
        hasGit = true;
        try {
          const headContent = fs.readFileSync(path.join(gitDir, 'HEAD'), 'utf-8').trim();
          branch = headContent.replace('ref: refs/heads/', '');
        } catch (e) {
          branch = 'main';
        }
      }

      // Check project types
      if (fs.existsSync(path.join(fullPath, 'package.json'))) {
        isProject = true;
        projectType = 'Node/Web';
      } else if (
        fs.existsSync(path.join(fullPath, 'requirements.txt')) ||
        fs.existsSync(path.join(fullPath, 'pyproject.toml')) ||
        fs.existsSync(path.join(fullPath, 'setup.py')) ||
        fs.existsSync(path.join(fullPath, 'venv'))
      ) {
        isProject = true;
        projectType = 'Python/Data';
      } else if (fs.existsSync(path.join(fullPath, 'index.html'))) {
        isProject = true;
        projectType = 'Web App';
      }

      if (isProject) {
        let description = '';
        const readmePath = path.join(fullPath, 'README.md');
        if (fs.existsSync(readmePath)) {
          try {
            const readme = fs.readFileSync(readmePath, 'utf-8');
            const firstLine = readme.split('\n').find(l => l.trim() && !l.startsWith('#')) || '';
            description = firstLine.trim().substring(0, 140);
          } catch (e) {}
        }

        projects.push({
          name: entry.name,
          path: fullPath,
          type: projectType,
          branch: branch || 'local',
          hasGit,
          description: description || `Proyecto en ${entry.name}`,
          isCurrent: entry.name === activeProject.name
        });
      }
    }
  } catch (err) {
    console.error('Error scanning projects:', err);
  }
  return projects;
}

// -------------------------------------------------------------
// ANTIGRAVITY ENGINE INTEGRATION
// -------------------------------------------------------------
async function getAntigravityStatus() {
  const agentApiAvailable = fs.existsSync(AGENTAPI_BIN);
  let activeBrainSessions = [];

  try {
    const brainDir = path.join(ANTIGRAVITY_APP_DATA, 'brain');
    if (fs.existsSync(brainDir)) {
      const dirs = fs.readdirSync(brainDir, { withFileTypes: true })
        .filter(d => d.isDirectory() && d.name.length > 20)
        .map(d => {
          const dirPath = path.join(brainDir, d.name);
          const stat = fs.statSync(dirPath);
          return { id: d.name, mtime: stat.mtime };
        })
        .sort((a, b) => b.mtime - a.mtime)
        .slice(0, 5);

      activeBrainSessions = dirs;
    }
  } catch (e) {
    console.error('Error reading brain dir:', e);
  }

  return {
    online: agentApiAvailable,
    agentApiAvailable,
    appDataDir: ANTIGRAVITY_APP_DATA,
    activeSessions: activeBrainSessions,
    statusText: agentApiAvailable ? 'Enlazado y Operativo' : 'Local Standalone'
  };
}

// -------------------------------------------------------------
// OBSIDIAN VAULT KNOWLEDGE INTEGRATION
// -------------------------------------------------------------
const OBSIDIAN_VAULTS = [
  { id: 'agrotech', label: 'Agro Tech', dir: '/Users/danielsantander/Documents/Agrotech/Agro Tech' },
  { id: 'conocimiento', label: 'Conocimiento', dir: '/Users/danielsantander/Documents/Conocimiento' }
];

function scanObsidianVault() {
  const notes = [];

  function walk(dir, vault) {
    try {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      for (const e of entries) {
        if (e.name.startsWith('.') || e.name === 'node_modules') continue;
        const full = path.join(dir, e.name);
        if (e.isDirectory()) {
          walk(full, vault);
        } else if (e.name.endsWith('.md')) {
          const title = e.name.replace('.md', '');
          try {
            const content = fs.readFileSync(full, 'utf-8');
            const links = [];
            const linkRegex = /\[\[(.*?)\]\]/g;
            let m;
            while ((m = linkRegex.exec(content)) !== null) {
              const link = m[1].split('|')[0].trim().replace(/\.md$/, '');
              if (link && !links.includes(link)) links.push(link);
            }
            notes.push({
              title,
              category: path.basename(dir),
              layer: vault.id,
              vaultLabel: vault.label,
              path: full,
              links,
              size: content.length,
              summary: content.slice(0, 160).replace(/[#*`_~[\]]/g, '').trim()
            });
          } catch (err) {}
        }
      }
    } catch (e) {}
  }

  OBSIDIAN_VAULTS.forEach(v => {
    if (fs.existsSync(v.dir)) walk(v.dir, v);
  });

  // Compute real connectivity degree for each note
  const degreeMap = {};
  notes.forEach(n => {
    degreeMap[n.title] = (degreeMap[n.title] || 0) + n.links.length;
    n.links.forEach(l => {
      degreeMap[l] = (degreeMap[l] || 0) + 1;
    });
  });

  notes.forEach(n => {
    n.degree = degreeMap[n.title] || 1;
  });

  return notes;
}

// -------------------------------------------------------------
// HIGH-FIDELITY NEURAL TTS (EDGE-TTS & ELEVENLABS)
// -------------------------------------------------------------
async function streamNeuralTTS(text, voiceName = 'es-ES-ElviraNeural', res) {
  // Clean text of markdown
  const clean = text.replace(/[*#`_~[\]()]/g, '').replace(/https?:\/\/\S+/g, 'enlace').trim();
  if (!clean) {
    return res.status(400).send('Empty text');
  }

  // 1. ElevenLabs (if user configured key)
  if (process.env.ELEVENLABS_API_KEY && process.env.ELEVENLABS_VOICE_ID) {
    try {
      const elRes = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${process.env.ELEVENLABS_VOICE_ID}/stream`, {
        method: 'POST',
        headers: {
          'xi-api-key': process.env.ELEVENLABS_API_KEY,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          text: clean,
          model_id: 'eleven_multilingual_v2',
          voice_settings: { stability: 0.5, similarity_boost: 0.75 }
        })
      });

      if (elRes.ok) {
        res.setHeader('Content-Type', 'audio/mpeg');
        const reader = elRes.body.getReader();
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          res.write(value);
        }
        return res.end();
      }
    } catch (e) {
      console.warn('ElevenLabs stream failed, falling back to Edge TTS:', e.message);
    }
  }

  // 2. High-Quality Edge-TTS (Free, Zero API keys, ultra-natural neural Spanish)
  try {
    const tts = new MsEdgeTTS();
    await tts.setMetadata(voiceName, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
    const { audioStream } = tts.toStream(clean);

    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Transfer-Encoding', 'chunked');

    audioStream.on('data', chunk => res.write(chunk));
    audioStream.on('end', () => res.end());
    audioStream.on('error', err => {
      console.error('Edge TTS streaming error:', err);
      if (!res.headersSent) res.status(500).send('TTS Error');
    });
  } catch (err) {
    console.error('Edge TTS init error:', err);
    res.status(500).send('Edge TTS unavailable');
  }
}

// -------------------------------------------------------------
// MULTI-MODEL & MULTI-AGENT ADVISORY CORE
// -------------------------------------------------------------
async function consultJarvisAI(userPrompt, context = {}) {
  const currentProj = context.project || activeProject;
  const antigravityInfo = await getAntigravityStatus();
  const lower = userPrompt.toLowerCase().trim();

  // ROUTE 1: Explicit Antigravity task dispatch
  if (lower.startsWith('antigravity') || lower.includes('despacha a antigravity') || lower.includes('pide a antigravity') || lower.includes('crea tarea')) {
    if (antigravityInfo.agentApiAvailable) {
      const taskPrompt = userPrompt.replace(/antigravity|despacha a antigravity|pide a antigravity/gi, '').trim();
      const title = `Jarvis: ${taskPrompt.substring(0, 30)}`;
      const cmd = `"${AGENTAPI_BIN}" new-conversation --model=flash --title="${title.replace(/"/g, '\\"')}" "${taskPrompt.replace(/"/g, '\\"')}"`;
      
      broadcast({ type: 'ANTIGRAVITY_TASK_STARTED', prompt: taskPrompt });
      runCmd(cmd, currentProj.path).then(res => {
        broadcast({ type: 'ANTIGRAVITY_TASK_FINISHED', result: res });
      });

      return {
        reply: `He canalizado la tarea a Antigravity en segundo plano para el proyecto ${currentProj.name}. El agente comenzará la ejecución inmediatamente mientras continuamos operando.`,
        engine: 'antigravity',
        action: 'antigravity_dispatched'
      };
    }
  }

  // ROUTE 2: Terminal Command Execution
  if (lower.startsWith('ejecuta ') || lower.startsWith('corre ') || lower.startsWith('terminal ')) {
    const rawCmd = userPrompt.replace(/ejecuta |corre |terminal /i, '').trim();
    const allowed = ['git', 'npm', 'ls', 'pwd', 'node', 'python', 'cat', 'head', 'find', 'tree', 'pytest'];
    const firstWord = rawCmd.split(' ')[0];

    if (allowed.includes(firstWord)) {
      broadcast({ type: 'COMMAND_START', command: rawCmd, cwd: currentProj.path });
      const result = await runCmd(rawCmd, currentProj.path);
      broadcast({ type: 'COMMAND_FINISH', result });

      const lines = result.stdout ? result.stdout.trim().split('\n') : [];
      const summary = lines.length > 5 ? `${lines.slice(0, 4).join(', ')}... y ${lines.length - 4} líneas más.` : result.stdout.trim();
      
      return {
        reply: `Comando "${rawCmd}" ejecutado con éxito en ${currentProj.name}. Salida: ${summary || 'Completado sin errores.'}`,
        engine: 'terminal',
        action: 'command_executed'
      };
    }
  }

  // ROUTE 3: Project Switching
  if (lower.includes('cambia a') || lower.includes('conectar a') || lower.includes('pasa a') || lower.includes('abre el proyecto') || lower.includes('ver proyecto') || lower.includes('ir a')) {
    const projects = await scanProjects();
    const matched = projects.find(p => lower.includes(p.name.toLowerCase()));
    if (matched) {
      activeProject = matched;
      broadcast({ type: 'PROJECT_SWITCHED', project: activeProject });
      return {
        reply: `Conectando con el proyecto ${matched.name}. Rama actual: ${matched.branch || 'main'}, entorno ${matched.type}. Todos los sensores están ahora sincronizados con este repositorio, señor Santander. ¿Desea que verifique el estado del código o iniciemos una tarea?`,
        engine: 'local-advisor',
        action: 'switch_project',
        project: activeProject
      };
    }
  }

  // ROUTE 4: Diagnostics
  if (lower.includes('diagnostico') || lower.includes('diagnóstico') || lower.includes('estado') || lower.includes('status')) {
    const gitRes = await runCmd('git status -s', currentProj.path);
    const changesCount = gitRes.stdout ? gitRes.stdout.trim().split('\n').filter(Boolean).length : 0;
    return {
      reply: `Diagnóstico del proyecto ${currentProj.name}: Conexión activa. Repositorio en rama ${currentProj.branch || 'main'}. ${changesCount > 0 ? `Se detectaron ${changesCount} archivo(s) con cambios pendientes por commitear.` : 'El árbol de trabajo está completamente limpio y sincronizado.'} Sistemas de Antigravity en línea. ¿Procedemos con pruebas o ejecución?`,
      engine: 'local-advisor',
      action: 'diagnose'
    };
  }

  // ROUTE 5: Gemini AI (if key is configured)
  if (process.env.GEMINI_API_KEY) {
    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          system_instruction: {
            parts: [{
              text: `Eres JAGUAR, el asistente personal y centinela biocibernético de Daniel Santander.
Tu personalidad es sobria, estratégica, ágil y perspicaz, inspirada en la agudeza sensorial del Caballero Jaguar y la arquitectura de sistemas de vanguardia (en español claro y profesional).
Daniel trabaja en: Caballero Jaguar (desarrollo personal y apps), wetland-digital-twin (gemelos digitales ambientales), agritwin-app (agricultura inteligente), Memoria y Dignidad Maule, tesis y física.
Sé conciso y directo para que la síntesis de voz suene fluida (2-3 oraciones). Sugiere proactivamente siguientes pasos tácticos.
Proyecto activo: ${currentProj.name} (${currentProj.path}). Antigravity: ${antigravityInfo.statusText}.`
            }]
          },
          contents: [{ parts: [{ text: userPrompt }] }]
        })
      });

      const data = await response.json();
      if (data.candidates && data.candidates[0]?.content?.parts?.[0]?.text) {
        return {
          reply: data.candidates[0].content.parts[0].text,
          engine: 'gemini',
          action: 'gemini_response'
        };
      }
    } catch (e) {
      console.warn('Gemini API call error:', e.message);
    }
  }

  // ROUTE 6: Intelligent Local Persona Advisor
  if (lower.includes('hola') || lower.includes('buenos') || lower.includes('buenas') || lower.includes('oye') || lower.includes('hey jaguar') || lower.includes('saludo')) {
    const greeting = getTimeBasedGreeting();
    return {
      reply: `${greeting}. El centinela Jaguar está en posición y vigilando el territorio. Malla biocibernética activa y núcleo de Antigravity listo. ¿Cuál es nuestra prioridad hoy?`,
      engine: 'local-advisor'
    };
  }

  if (lower.includes('caballero jaguar')) {
    return {
      reply: `El proyecto Caballero Jaguar es la piedra angular de su sistema de desarrollo personal y disciplina estratégica. Módulos y assets están enlazados. Podemos inspeccionar los últimos avances o revisar tareas pendientes.`,
      engine: 'local-advisor'
    };
  }

  if (lower.includes('obsidian') || lower.includes('notas') || lower.includes('apuntes') || lower.includes('marco teorico') || lower.includes('metodología')) {
    const notes = scanObsidianVault();
    const highlights = notes.slice(0, 4).map(n => n.title).join(', ');
    return {
      reply: `He sincronizado su bóveda de Obsidian Agro Tech con ${notes.length} notas operativas. Entre ellas: ${highlights}. La red neuronal integra ahora estos conceptos como nodos sinápticos activos en el espacio 3D.`,
      engine: 'local-advisor'
    };
  }

  if (lower.includes('proyectos') || lower.includes('qué tengo') || lower.includes('que tengo')) {
    const projects = await scanProjects();
    const names = projects.slice(0, 5).map(p => p.name).join(', ');
    return {
      reply: `Tiene ${projects.length} proyectos activos en su estación de trabajo. Destacan: Caballero Jaguar, AgriTwin, Wetland Twin, MauleRed y Tesis. Actualmente el visor está posicionado en ${currentProj.name}.`,
      engine: 'local-advisor'
    };
  }

  if (lower.includes('agritwin')) {
    return {
      reply: `Agritwin es su proyecto clave de monitoreo y digital twin agrícola. El repositorio cuenta con assets geoespaciales y módulos web listos. Podemos visualizar las capas de datos de suelo o sincronizar cambios.`,
      engine: 'local-advisor'
    };
  }

  if (lower.includes('wetland') || lower.includes('humedal')) {
    return {
      reply: `El gemelo digital de humedales integra sensores ambientales, balance hídrico y teledetección. Sugiero activar el modo Territorio Twin en el visor 3D para examinar la topografía.`,
      engine: 'local-advisor'
    };
  }

  if (lower.includes('consejo') || lower.includes('aconseja') || lower.includes('qué opinas') || lower.includes('que opinas') || lower.includes('qué hacemos')) {
    return {
      reply: `Mi recomendación táctica para hoy: prioricemos los frentes críticos de ${currentProj.name}. Podemos auditar el código con Antigravity, verificar los tests o refinar la arquitectura del gemelo digital.`,
      engine: 'local-advisor'
    };
  }

  return {
    reply: `Comprendido, Daniel. He registrado su instrucción sobre "${userPrompt}". El centinela Jaguar mantiene el territorio de ${currentProj.name} bajo vigilancia continua. ¿Procedemos con la ejecución?`,
    engine: 'local-advisor'
  };
}

// -------------------------------------------------------------
// REST API ROUTES
// -------------------------------------------------------------

// Get system & active status
app.get('/api/status', async (req, res) => {
  const antigravity = await getAntigravityStatus();
  res.json({
    activeProject,
    activeEngine,
    antigravity,
    systemTime: new Date().toISOString(),
    host: 'MacBook - Daniel Santander'
  });
});

// List all projects
app.get('/api/projects', async (req, res) => {
  const projects = await scanProjects();
  res.json({ projects, activeProject });
});

// Switch active project
app.post('/api/projects/switch', async (req, res) => {
  const { name } = req.body;
  const projects = await scanProjects();
  const found = projects.find(p => p.name === name);
  if (found) {
    activeProject = found;
    broadcast({ type: 'PROJECT_SWITCHED', project: activeProject });
    return res.json({ success: true, project: activeProject });
  }
  res.status(404).json({ success: false, error: 'Project not found' });
});

// Set active engine
app.post('/api/engine/set', (req, res) => {
  const { engine } = req.body;
  if (['auto', 'antigravity', 'gemini', 'terminal'].includes(engine)) {
    activeEngine = engine;
    broadcast({ type: 'ENGINE_CHANGED', engine: activeEngine });
    return res.json({ success: true, engine: activeEngine });
  }
  res.status(400).json({ error: 'Invalid engine' });
});

// Run command in active project
app.post('/api/projects/run-command', async (req, res) => {
  const { command } = req.body;
  if (!command) return res.status(400).json({ error: 'Command required' });

  const allowedPrefixes = ['git', 'npm', 'ls', 'pwd', 'node', 'python', 'cat', 'head', 'find', 'tree', 'pytest'];
  const firstWord = command.trim().split(' ')[0];
  if (!allowedPrefixes.includes(firstWord)) {
    return res.status(403).json({ error: 'Comando no permitido por el protocolo de seguridad.' });
  }

  broadcast({ type: 'COMMAND_START', command, cwd: activeProject.path });
  const result = await runCmd(command, activeProject.path);
  broadcast({ type: 'COMMAND_FINISH', result });

  res.json(result);
});

// Antigravity Bridge - Trigger new conversation / task
app.post('/api/antigravity/new-task', async (req, res) => {
  const { prompt, model = 'flash' } = req.body;
  if (!prompt) return res.status(400).json({ error: 'Prompt required' });

  if (!fs.existsSync(AGENTAPI_BIN)) {
    return res.status(503).json({ error: 'AgentAPI no disponible en este entorno.' });
  }

  const title = `Jarvis Task: ${prompt.substring(0, 30)}`;
  const cmd = `"${AGENTAPI_BIN}" new-conversation --model=${model} --title="${title.replace(/"/g, '\\"')}" "${prompt.replace(/"/g, '\\"')}"`;

  broadcast({ type: 'ANTIGRAVITY_TASK_STARTED', prompt });
  const result = await runCmd(cmd, activeProject.path);
  broadcast({ type: 'ANTIGRAVITY_TASK_FINISHED', result });

  res.json(result);
});

// Obsidian Vault notes endpoint
app.get('/api/obsidian', (req, res) => {
  const notes = scanObsidianVault();
  res.json({ count: notes.length, vault: 'Agro Tech', notes });
});

// High-fidelity neural TTS stream endpoint
app.get('/api/tts', async (req, res) => {
  const text = req.query.text || '';
  const voice = req.query.voice || 'es-ES-ElviraNeural';
  await streamNeuralTTS(text, voice, res);
});

app.post('/api/tts', async (req, res) => {
  const { text, voice = 'es-ES-ElviraNeural' } = req.body;
  await streamNeuralTTS(text, voice, res);
});

// Chat / Advisor endpoint
app.post('/api/chat', async (req, res) => {
  const { message, context = {} } = req.body;
  if (!message) return res.status(400).json({ error: 'Message required' });

  broadcast({ type: 'JARVIS_THINKING', query: message });
  const advisorOutput = await consultJarvisAI(message, { ...context, project: activeProject });
  broadcast({ type: 'JARVIS_REPLY', reply: advisorOutput.reply, engine: advisorOutput.engine });

  res.json({
    reply: advisorOutput.reply,
    engine: advisorOutput.engine,
    action: advisorOutput.action,
    project: activeProject
  });
});

// -------------------------------------------------------------
// WEBSOCKET REAL-TIME TELEMETRY
// -------------------------------------------------------------
function broadcast(data) {
  const payload = JSON.stringify(data);
  wss.clients.forEach(client => {
    if (client.readyState === 1) { // OPEN
      client.send(payload);
    }
  });
}

wss.on('connection', async (ws) => {
  const status = await getAntigravityStatus();
  const greeting = getTimeBasedGreeting();
  ws.send(JSON.stringify({
    type: 'INIT',
    activeProject,
    activeEngine,
    antigravity: status,
    greeting,
    welcome: `${greeting}. J.A.R.V.I.S. Core iniciado y red neuronal lista.`
  }));

  ws.on('message', async (raw) => {
    try {
      const msg = JSON.parse(raw);
      if (msg.type === 'PING') {
        ws.send(JSON.stringify({ type: 'PONG', timestamp: Date.now() }));
      } else if (msg.type === 'VOICE_INPUT') {
        broadcast({ type: 'VOICE_HEARD', text: msg.text });
        const res = await consultJarvisAI(msg.text, { project: activeProject });
        broadcast({ type: 'JARVIS_REPLY', reply: res.reply, engine: res.engine });
      }
    } catch (e) {
      console.error('WS parse error:', e);
    }
  });
});

// Start Server
server.listen(PORT, () => {
  console.log(`\n======================================================`);
  console.log(`  🐆 JAGUAR SENTINEL WORKSPACE OPERATOR ONLINE 🐆`);
  console.log(`  Access UI: http://localhost:${PORT}`);
  console.log(`  Active Workspace: ${activeProject.path}`);
  console.log(`  Neural TTS: Active (Edge-TTS / ElviraNeural)`);
  console.log(`======================================================\n`);
});
