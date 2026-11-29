# 🐆 JAGUAR // Sentinel Workspace Operator

> **Executive Biocibernetic Command Deck & Knowledge Architecture**
> Inspired by Daniel Santander's *Caballero Jaguar* ecosystem. Integrates real-time 3D spatial telemetry, real Obsidian Knowledge Graph synchronization, female Spanish neural speech synthesis, and local workspace orchestration.

[![GitHub Pages](https://img.shields.io/badge/Live-GitHub%20Pages-f59e0b?style=for-the-badge&logo=github)](https://danisantanderurrutia-coder.github.io/jaguar-operator/)
[![Node.js](https://img.shields.io/badge/Node.js-18%2B-38bdf8?style=for-the-badge&logo=node.js)](https://nodejs.org/)
[![Status](https://img.shields.io/badge/Status-Operational-10b981?style=for-the-badge)](https://github.com/danisantanderurrutia-coder/jaguar-operator)

---

## ⚡ Arquitectura & Capacidades

1. **Visor Espacial Biocibernético 3D (`Canvas/WebGL`)**:
   - **Malla Topográfica GIS/LiDAR**: $46 \times 30$ nodos con barrido láser dinámico y elevación de cuencas/humedales inspirada en *RewildMapper* y *Wetland Digital Twin*.
   - **Grafo Real de Conocimiento Obsidian**: Renderizado de nodos con física de fuerzas de Coulomb y resortes Hooke basados en el vault de notas (`AGROTECH`, `Agritwin`, `Permacultura`, `KioT Hardware`), con cálculo de grado de conectividad y paquetes de datos en tránsito sobre wikilinks.
   - **Constelación Facial del Jaguar**: Núcleo predatorio biocibernético con ojos ambarinos reactivos al espectro FFT del micrófono.

2. **Identidad Visual & Tipografía de Precisión**:
   - **Paleta**: *Nordic Slate* (`#090d16`), *Ámbar Técnico* (`#f59e0b` / `#fbbf24`), *Arctic Ice* (`#38bdf8`) y *Slate White* (`#f8fafc`).
   - **Tipografía**: *Space Grotesk* para interfaces ejecutivas y *JetBrains Mono* para telemetría y consola de comandos.
   - Sin estéticas de cómic ni gamificación arcade: diseño sobrio inspirado en consolas aeroespaciales e interfaces científicas (NASA JPL / Linear).

3. **Síntesis Vocal & Entrada de Audio**:
   - **Voz Neural**: Voz femenina en español de alta fidelidad (`es-ES-ElviraNeural`) mediante Edge-TTS con fallback automático a Web Speech Synthesis nativa.
   - **Modo Silencioso de Clics**: Interacción limpia sin beeps ni ruidos de videojuegos; retroalimentación pura por voz e iluminación HUD.

4. **Explorador Territorial & Orquestación Local**:
   - Escaneo automático de repositorios de Daniel Santander (`Caballero Jaguar`, `agritwin-app`, `wetland-digital-twin`, `MauleRed`, `Jarvis`).
   - Puente de orquestación compatible con **Google Antigravity**.

---

## 🚀 Inicio Rápido

### En Local con Node.js
```bash
git clone https://github.com/danisantanderurrutia-coder/jaguar-operator.git
cd jaguar-operator
npm install
npm start
```
Abre tu navegador en:
👉 **`http://localhost:3000`**

### Despliegue en Vivo (GitHub Pages)
El visualizador 3D interactivo y la interfaz se encuentran disponibles en vivo en:
👉 **[https://danisantanderurrutia-coder.github.io/jaguar-operator/](https://danisantanderurrutia-coder.github.io/jaguar-operator/)**

---

## 📁 Estructura del Repositorio

```
jaguar-operator/
├── docs/                        # Build estático para GitHub Pages
├── public/
│   ├── assets/branding/         # Opciones de logo y grilla 10 conceptos
│   │   ├── jaguar_10_options_grid.png
│   │   └── option_01.png ... option_10.png
│   ├── css/
│   │   └── style.css            # Estilos Nordic Slate & Space Grotesk
│   ├── js/
│   │   ├── app.js               # Controlador principal HUD & Multi-agent
│   │   ├── audio-engine.js      # Procesamiento FFT de audio
│   │   ├── neural-canvas.js     # Motor 3D LiDAR + Grafo Obsidian + Jaguar
│   │   └── voice-engine.js      # Motor de voz y reconocimiento
│   ├── apple-touch-icon.png
│   ├── favicon-32x32.png
│   ├── favicon.ico
│   ├── icon-512.png
│   └── index.html
├── .github/workflows/           # Despliegue automatizado GitHub Pages
├── package.json
├── server.js                    # Servidor Express, Edge-TTS & escáner Obsidian
└── README.md
```

---

## 🛡️ Licencia
Desarrollado para el ecosistema de **Daniel Santander** // *Caballero Jaguar*.
