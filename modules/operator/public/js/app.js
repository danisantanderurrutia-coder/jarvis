/**
 * J.A.R.V.I.S. Core Application Controller (v3 - Multi-Agent & Barge-in)
 * Coordinates Neural Canvas, Audio & Voice Engines, WebSockets, Project Explorer & Antigravity Bridge.
 */

document.addEventListener('DOMContentLoaded', () => {
  // Elements
  const clockEl = document.getElementById('hud-clock');
  const projectPillName = document.getElementById('active-project-name');
  const projectPillBranch = document.getElementById('active-project-branch');
  const antigravityStatusEl = document.getElementById('antigravity-status');
  const coreStateBadge = document.getElementById('core-state-badge');
  const jarvisStatusMode = document.getElementById('jarvis-status-mode');
  const userSpeechText = document.getElementById('user-speech-text');
  const jarvisSpeechText = document.getElementById('jarvis-speech-text');
  const jarvisSpeechBox = document.getElementById('jarvis-speech-box');
  const btnCloseSpeech = document.getElementById('btn-close-speech');
  if (btnCloseSpeech && jarvisSpeechBox) {
    btnCloseSpeech.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      jarvisSpeechBox.style.setProperty('display', 'none', 'important');
    });
  }

  const speechWaveBars = document.getElementById('speech-wave-bars');
  const aiEngineTag = document.getElementById('ai-engine-tag');
  const selectActiveEngine = document.getElementById('select-active-engine');
  const projectListContainer = document.getElementById('project-list-container');
  const projectSearchInput = document.getElementById('project-search-input');
  const projectCountEl = document.getElementById('project-count');
  const terminalOutput = document.getElementById('terminal-output');
  const btnClearTerminal = document.getElementById('btn-clear-terminal');
  const btnRescanProjects = document.getElementById('btn-rescan-projects');
  const btnMicToggle = document.getElementById('btn-mic-toggle');
  const micStatusLabel = document.getElementById('mic-status-label');
  const micVuBar = document.getElementById('mic-vu-bar');
  const micDiagnosticText = document.getElementById('mic-diagnostic-text');
  const toggleContinuous = document.getElementById('toggle-continuous-voice');
  const chatTextInput = document.getElementById('chat-text-input');
  const btnSendText = document.getElementById('btn-send-text');
  const btnToggleSound = document.getElementById('btn-toggle-sound');
  const btnTestVoice = document.getElementById('btn-test-voice');
  const soundIcon = document.getElementById('sound-icon');
  const quickChips = document.querySelectorAll('.chip');
  const tacticalBtns = document.querySelectorAll('.tactical-btn');
  const startupOverlay = document.getElementById('startup-overlay');
  const btnStartupActivate = document.getElementById('btn-startup-activate');

  // State
  let projects = [];
  let activeProject = null;
  let activeEngine = 'auto';
  let ws = null;
  let systemInitialized = true;

  // Initialize Canvas & Audio
  const neuralCanvas = new NeuralCanvas('neural-canvas');
  const audioEngine = new AudioEngine();

  // Voice Engine setup (v3 with Edge-TTS and Barge-In)
  const voiceEngine = new VoiceEngine({
    onSpeechResult: (text) => {
  if (userSpeechText) if (userSpeechText) userSpeechText.textContent = `"${text}"`;
      appendTerminal(`🎤 Daniel: "${text}"`);
      handleUserInstruction(text);
    },
    onSpeechInterim: (interim) => {
  if (userSpeechText) if (userSpeechText) userSpeechText.textContent = `"${interim}..."`;
    },
    onStateChange: (state) => {
      updateSystemState(state);
    },
    onSpeakStart: () => {
      if (speechWaveBars) speechWaveBars.classList.add('active');
      btnMicToggle.classList.add('speaking');
    },
    onSpeakEnd: () => {
      if (speechWaveBars) speechWaveBars.classList.remove('active');
      btnMicToggle.classList.remove('speaking');
    },
    onDiagnostic: (msg) => {
      if (micDiagnosticText) micDiagnosticText.textContent = msg;
      if (msg.includes('ERROR') || msg.includes('Interrupción') || msg.includes('Neural')) {
        appendTerminal(`» [AUDIO] ${msg}`);
      }
    },
    onInterrupted: () => {
      // Audio chime and visual pulse on barge-in
      audioEngine.playAcknowledge();
      neuralCanvas.setState('LISTENING');
      if (jarvisStatusMode) jarvisStatusMode.textContent = 'INTERRUPCIÓN DETECTADA // ESCUCHANDO A DANIEL';
      micStatusLabel.textContent = 'ESCUCHANDO...';
    }
  });

  // Dynamic greeting based on time of day
  const currentGreeting = VoiceEngine.getTimeGreeting();
  if (jarvisSpeechText) if (jarvisSpeechText) jarvisSpeechText.textContent = `"${currentGreeting}. Tótem del Jaguar enlazado y vigilando su estación de trabajo. Proyectos territoriales y puente de Antigravity en línea. ¿Qué orden táctica ejecutamos hoy?"`;

  // -------------------------------------------------------------
  // SYSTEM CLOCK
  // -------------------------------------------------------------
  function updateClock() {
    const now = new Date();
    if (clockEl) clockEl.textContent = now.toTimeString().split(" ")[0];
  }
  setInterval(updateClock, 1000);
  updateClock();

  // -------------------------------------------------------------
  // INITIALIZE / UNLOCK AUDIO & PERMISSIONS
  // -------------------------------------------------------------
  async function activateSystem() {
    if (systemInitialized) return;
    systemInitialized = true;

    audioEngine.ensureContext();
    voiceEngine.unlockAudio();
    audioEngine.playWakeChime();

    // Setup mic hardware listener
    await audioEngine.setupMicStream((normalized, avg) => {
      // Only react to mic if currently listening to Daniel
      if (voiceEngine.isListening) {
        neuralCanvas.setAudioLevel(normalized);
        if (micVuBar) {
          micVuBar.style.width = Math.round(normalized * 100) + '%';
        }
      } else {
        if (micVuBar) micVuBar.style.width = '0%';
        if (!voiceEngine.isSpeaking) {
          neuralCanvas.setAudioLevel(0);
        }
      }
    });

    if (startupOverlay) {
      startupOverlay.classList.add('hidden');
    }

    // Vocal greeting on startup using high-fidelity Neural TTS
    setTimeout(() => {
      voiceEngine.speak(`${currentGreeting}. Sistemas operativos al cien por ciento. Red neuronal enlazada.`);
    }, 600);
  }

  if (btnStartupActivate) {
    btnStartupActivate.addEventListener('click', activateSystem);
  }
  if (startupOverlay) {
    startupOverlay.addEventListener('click', activateSystem);
  }

  // -------------------------------------------------------------
  // STATE MANAGEMENT
  // -------------------------------------------------------------
  function updateSystemState(state) {
    neuralCanvas.setState(state);

    if (state === 'LISTENING') {
      btnMicToggle.classList.add('listening');
      micStatusLabel.textContent = 'ESCUCHANDO...';
      if (jarvisStatusMode) jarvisStatusMode.textContent = 'RECEPCIÓN AUDIO ACTIVA // HABLE AHORA';
      if (coreStateBadge) coreStateBadge.querySelector('.state-text').textContent = 'CANAL DE VOZ ACTIVO';
    } else if (state === 'THINKING') {
      btnMicToggle.classList.remove('listening');
      micStatusLabel.textContent = 'PROCESANDO...';
      if (jarvisStatusMode) jarvisStatusMode.textContent = 'PROCESANDO // ACTIVIDAD SINÁPTICA';
      if (coreStateBadge) coreStateBadge.querySelector('.state-text').textContent = 'CALCULANDO RESPUESTA';
    } else if (state === 'SPEAKING') {
      btnMicToggle.classList.remove('listening');
      micStatusLabel.textContent = 'TRANSMITIENDO...';
      if (micVuBar) micVuBar.style.width = '0%';
      if (micDiagnosticText) micDiagnosticText.textContent = 'Micrófono cerrado';
      if (jarvisStatusMode) jarvisStatusMode.textContent = 'J.A.R.V.I.S. COMUNICANDO // ASESORÍA EN CURSO';
      if (coreStateBadge) coreStateBadge.querySelector('.state-text').textContent = 'TRANSMISIÓN VOCAL';
    } else if (state === 'MIC_BLOCKED') {
      btnMicToggle.classList.remove('listening');
      micStatusLabel.textContent = 'MICRÓFONO BLOQUEADO';
      if (jarvisStatusMode) jarvisStatusMode.textContent = 'PERMISO DE MICRÓFONO REQUERIDO EN EL NAVEGADOR';
      appendTerminal('! Por favor autorice el permiso de micrófono en la barra de direcciones de su navegador.');
    } else {
      btnMicToggle.classList.remove('listening', 'speaking');
      micStatusLabel.textContent = 'PRESIONE PARA HABLAR';
      if (micVuBar) micVuBar.style.width = '0%';
      if (jarvisStatusMode) jarvisStatusMode.textContent = 'EN ESPERA // LISTO PARA INSTRUCCIONES';
      if (coreStateBadge) coreStateBadge.querySelector('.state-text').textContent = 'SISTEMAS OPERATIVOS';
    }
  }

  // -------------------------------------------------------------
  // WEBSOCKET TELEMETRY
  // -------------------------------------------------------------
  function initWebSocket() {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    ws = new WebSocket(`${protocol}//${window.location.host}`);

    ws.onopen = () => {
      appendTerminal('» WebSocket enlazado con el núcleo de Jarvis.');
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        handleWsMessage(msg);
      } catch (e) {
        console.error('WS parse error:', e);
      }
    };

    ws.onclose = () => {
      appendTerminal('! WebSocket desconectado. Reintentando en 3s...');
      setTimeout(initWebSocket, 3000);
    };
  }

  function handleWsMessage(msg) {
    if (msg.type === 'INIT') {
      setActiveProject(msg.activeProject);
      updateAntigravityStatus(msg.antigravity);
      if (msg.activeEngine && selectActiveEngine) {
        selectActiveEngine.value = msg.activeEngine;
      }
      appendTerminal(`» Conectado a ${msg.activeProject.name} (${msg.activeProject.type})`);
    } else if (msg.type === 'PROJECT_SWITCHED') {
      setActiveProject(msg.project);
      appendTerminal(`» Proyecto activo cambiado a: ${msg.project.name}`);
    } else if (msg.type === 'COMMAND_START') {
      appendTerminal(`\n$ [${msg.cwd}] ${msg.command}`);
    } else if (msg.type === 'COMMAND_FINISH') {
      if (msg.result.stdout) appendTerminal(msg.result.stdout);
      if (msg.result.stderr) appendTerminal(`[stderr] ${msg.result.stderr}`);
    } else if (msg.type === 'ANTIGRAVITY_TASK_STARTED') {
      appendTerminal(`⚡ Despachando tarea a Antigravity: "${msg.prompt}"`);
      audioEngine.playWakeChime();
    } else if (msg.type === 'ANTIGRAVITY_TASK_FINISHED') {
      appendTerminal(`⚡ Tarea de Antigravity finalizada.`);
      if (msg.result.stdout) appendTerminal(msg.result.stdout);
    }
  }

  // -------------------------------------------------------------
  // REST API CALLS
  // -------------------------------------------------------------
  async function loadProjects() {
    try {
      const res = await fetch('/api/projects');
      if (!res.ok) throw new Error('API offline');
      const data = await res.json();
      projects = data.projects || [];
      projectCountEl.textContent = projects.length;
      renderProjects(projects);
      if (data.activeProject) {
        setActiveProject(data.activeProject);
      }
    } catch (e) {
      // Fallback para GitHub Pages o modo estático
      projects = [
        { name: 'Caballero Jaguar', type: 'Cognitive / AI', description: 'Sistema biocibernético de asistencia y memoria táctica territorial', hasGit: true, branch: 'main' },
        { name: 'agritwin-app', type: 'Digital Twin 3D', description: 'Gemelo digital de agricultura regenerativa y sensores IoT', hasGit: true, branch: 'main' },
        { name: 'wetland-digital-twin', type: 'GIS / Biosphere', description: 'Monitoreo de humedales y cuencas con LiDAR y sensores', hasGit: true, branch: 'main' },
        { name: 'MauleRed', type: 'Network / Community', description: 'Plataforma comunitaria de innovación territorial distribuida', hasGit: true, branch: 'main' },
        { name: 'Jarvis', type: 'Sentinel Operator', description: 'Centro de comando local y puente Antigravity', hasGit: true, branch: 'main' }
      ];
      projectCountEl.textContent = projects.length;
      renderProjects(projects);
      setActiveProject(projects[0]);
    }
  }

  function renderProjects(list) {
    projectListContainer.innerHTML = '';
    if (list.length === 0) {
      projectListContainer.innerHTML = '<div class="proj-desc">No se encontraron proyectos.</div>';
      return;
    }

    list.forEach(proj => {
      const el = document.createElement('div');
      el.className = `project-item ${activeProject && activeProject.name === proj.name ? 'active' : ''}`;
      el.innerHTML = `
        <div class="proj-top">
          <span class="proj-title">${proj.name}</span>
          <span class="proj-badge">${proj.type}</span>
        </div>
        <div class="proj-desc">${proj.description}</div>
        <div class="proj-footer">
          <span>${proj.hasGit ? '🌿 ' + (proj.branch || 'main') : '📁 local'}</span>
          <span class="connect-hint">Click para enlazar</span>
        </div>
      `;

      el.addEventListener('click', () => {
        switchProject(proj.name);
      });

      projectListContainer.appendChild(el);
    });
  }

  async function switchProject(name) {
    audioEngine.playAcknowledge();
    try {
      const res = await fetch('/api/projects/switch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name })
      });
      const data = await res.json();
      if (data.success) {
        setActiveProject(data.project);
        renderProjects(projects);
        voiceEngine.speak(`Enlace establecido con el proyecto ${data.project.name}. Sistemas listos.`);
        return;
      }
    } catch (e) {
      // Fallback estático
      const target = projects.find(p => p.name === name);
      if (target) {
        setActiveProject(target);
        renderProjects(projects);
        voiceEngine.speak(`Enlace táctico establecido con ${target.name}.`);
      }
    }
  }

  function setActiveProject(proj) {
    if (!proj) return;
    activeProject = proj;
    if (projectPillName) if (projectPillName) projectPillName.textContent = proj.name;
    if (projectPillBranch) if (projectPillBranch) projectPillBranch.textContent = proj.branch || 'main';
    document.querySelectorAll('.project-item').forEach(el => {
      const title = el.querySelector('.proj-title')?.textContent;
      el.classList.toggle('active', title === proj.name);
    });
  }

  function updateAntigravityStatus(antigravity) {
    if (antigravity && antigravity.online) {
      if (antigravityStatusEl) antigravityStatusEl.textContent = 'OPERATIVO';
      antigravityStatusEl.parentElement.querySelector('.pill-dot').className = 'pill-dot glow-green';
    } else {
      if (antigravityStatusEl) antigravityStatusEl.textContent = 'STANDALONE';
      antigravityStatusEl.parentElement.querySelector('.pill-dot').className = 'pill-dot glow-cyan';
    }
  }

  // -------------------------------------------------------------
  // USER PROMPT & ADVISOR HANDLING (MULTI-AGENT)
  // -------------------------------------------------------------
  async function handleUserInstruction(promptText) {
    if (!promptText || !promptText.trim()) return;

  if (userSpeechText) if (userSpeechText) userSpeechText.textContent = `"${promptText}"`;
    updateSystemState('THINKING');
    audioEngine.playWakeChime();

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          message: promptText,
          engine: selectActiveEngine ? selectActiveEngine.value : 'auto'
        })
      });

      const data = await res.json();
      const reply = data.reply || 'Instrucción procesada correctamente, Daniel.';

      // Update Engine Badge
      if (aiEngineTag) {
        const engineLabel = data.engine === 'antigravity' ? '⚡ ANTIGRAVITY AGENT' :
                            data.engine === 'gemini' ? '🧠 GEMINI 2.5' :
                            data.engine === 'terminal' ? '💻 TERMINAL RUNNER' : '◈ LOCAL ADVISOR';
        if (aiEngineTag) aiEngineTag.textContent = engineLabel;
      }

  if (jarvisSpeechText) if (jarvisSpeechText) jarvisSpeechText.textContent = `"${reply}"`;
      voiceEngine.speak(reply);

      if (data.project) {
        setActiveProject(data.project);
      }
    } catch (err) {
      updateSystemState('IDLE');
      const fallbackReply = `Instrucción registrada para ${activeProject ? activeProject.name : 'la estación de trabajo'}. Red sináptica y telemetría de territorio activas.`;
  if (jarvisSpeechText) if (jarvisSpeechText) jarvisSpeechText.textContent = `"${fallbackReply}"`;
      voiceEngine.speak(fallbackReply);
      appendTerminal(`[OFFLINE/PAGES] ${promptText}`);
    }
  }

  // -------------------------------------------------------------
  // TERMINAL OUTPUT
  // -------------------------------------------------------------
  function appendTerminal(text) {
    terminalOutput.textContent += text + '\n';
    terminalOutput.scrollTop = terminalOutput.scrollHeight;
  }

  btnClearTerminal.addEventListener('click', () => {
    terminalOutput.textContent = 'JARVIS OS Console cleared.\n';
  });

  // -------------------------------------------------------------
  // TACTICAL BUTTONS
  // -------------------------------------------------------------
  tacticalBtns.forEach(btn => {
    btn.addEventListener('click', async () => {
      const action = btn.dataset.action;
      audioEngine.playAcknowledge();

      if (action === 'git-status') {
        runCommand('git status');
      } else if (action === 'diagnose') {
        handleUserInstruction('Diagnosticar proyecto actual');
      } else if (action === 'antigravity-audit') {
        launchAntigravityAudit();
      } else if (action === 'run-tests') {
        runCommand('npm test || pytest || ls -la');
      }
    });
  });

  async function runCommand(command) {
    updateSystemState('THINKING');
    try {
      const res = await fetch('/api/projects/run-command', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ command })
      });
      const data = await res.json();
      updateSystemState('IDLE');
      if (data.stdout) {
        voiceEngine.speak(`Comando ejecutado en ${activeProject ? activeProject.name : 'el repositorio'}.`);
      }
    } catch (e) {
      appendTerminal('Error: ' + e.message);
      updateSystemState('IDLE');
    }
  }

  async function launchAntigravityAudit() {
    const prompt = `Realizar una auditoría técnica completa del proyecto ${activeProject.name}. Revisar arquitectura, dependencias y sugerir mejoras.`;
    appendTerminal(`⚡ Iniciando auditoría con Antigravity...`);
    try {
      const res = await fetch('/api/antigravity/new-task', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, model: 'flash' })
      });
      const data = await res.json();
      voiceEngine.speak(`He canalizado la auditoría del proyecto ${activeProject.name} al motor de Antigravity.`);
    } catch (e) {
      appendTerminal('Error Antigravity: ' + e.message);
    }
  }

  // -------------------------------------------------------------
  // EVENT LISTENERS (MIC, KEYBOARD, CHIPS, ENGINE)
  // -------------------------------------------------------------
  if (selectActiveEngine) {
    selectActiveEngine.addEventListener('change', async (e) => {
      const engine = e.target.value;
      audioEngine.playAcknowledge();
      await fetch('/api/engine/set', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ engine })
      });
      appendTerminal(`» Núcleo de razonamiento cambiado a: [${engine.toUpperCase()}]`);
    });
  }

  btnMicToggle.addEventListener('click', async () => {
    await activateSystem();
    if (!voiceEngine.isListening) {
      audioEngine.playAcknowledge();
    }
    voiceEngine.handleMicButtonAction();
  });

  toggleContinuous.addEventListener('change', async (e) => {
    await activateSystem();
    voiceEngine.setContinuous(e.target.checked);
    if (e.target.checked) {
      audioEngine.playAcknowledge();
    }
  });

  if (btnTestVoice) {
    btnTestVoice.addEventListener('click', async () => {
      await activateSystem();
      const greeting = VoiceEngine.getTimeGreeting();
      voiceEngine.speak(`${greeting}. Probando canal de comunicación de alta fidelidad con voz neural. Todos los subsistemas responden correctamente.`);
    });
  }

  btnSendText.addEventListener('click', () => {
    const text = chatTextInput.value.trim();
    if (text) {
      chatTextInput.value = '';
      handleUserInstruction(text);
    }
  });

  chatTextInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const text = chatTextInput.value.trim();
      if (text) {
        chatTextInput.value = '';
        handleUserInstruction(text);
      }
    }
  });

  // Push to talk & Interruption with spacebar
  window.addEventListener('keydown', async (e) => {
    if (e.code === 'Space' && document.activeElement !== chatTextInput) {
      e.preventDefault();
      await activateSystem();

      if (voiceEngine.isSpeaking) {
        // Spacebar interrupts Jarvis immediately and starts listening to Daniel
        audioEngine.playAcknowledge();
        voiceEngine.handleMicButtonAction();
      } else if (!voiceEngine.isListening) {
        audioEngine.playAcknowledge();
        voiceEngine.startListening();
      }
    }
  });

  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space' && document.activeElement !== chatTextInput) {
      if (!toggleContinuous.checked && voiceEngine.isListening) {
        voiceEngine.stopListening();
      }
    }
  });

  quickChips.forEach(chip => {
    chip.addEventListener('click', async () => {
      await activateSystem();
      const prompt = chip.dataset.prompt;
      handleUserInstruction(prompt);
    });
  });

  projectSearchInput.addEventListener('input', (e) => {
    const q = e.target.value.toLowerCase();
    const filtered = projects.filter(p => p.name.toLowerCase().includes(q) || p.type.toLowerCase().includes(q));
    renderProjects(filtered);
  });

  btnRescanProjects.addEventListener('click', () => {
    audioEngine.playAcknowledge();
    loadProjects();
  });

  if (btnToggleSound) btnToggleSound.addEventListener('click', () => {
    const enabled = audioEngine.toggleSound();
    soundIcon.textContent = enabled ? '🔊' : '🔇';
  });


  
  const layerBtns = document.querySelectorAll('.layer-btn');
  layerBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      layerBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      neuralCanvas.setLayer(btn.dataset.layer);
    });
  });

  // Initialize WebSockets and Projects
  initWebSocket();
  loadProjects();
});
