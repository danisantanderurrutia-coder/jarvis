# J.A.R.V.I.S. // Autonomous Project & Strategy Operator

Centro de mando unificado y asistente de proyectos de Daniel Santander.

## Arquitectura Monorepo
- **`web/`**: Interfaz de usuario unificada desarrollada en React 19, TypeScript y Tailwind CSS con estética HUD sobria.
  - Grafo dinámico de interconexión de proyectos y notas de Obsidian.
  - Panel **Inversiones** nativo con Criterio de Kelly, Simulación Monte Carlo y telemetría de mercado en vivo.
  - Panel **Seguridad** nativo integrado con el motor Sentinel.
  - Vista **Operador** conectada al asistente neural.
- **`gateway/`**: Servidor Express que actúa como API Gateway, proxy unificado y agregador de estado para los módulos locales.
- **`modules/operator/`**: Servidor del operador neural, sintetizador TTS y conector de proyectos.
- **`modules/security/`**: Motor Sentinel (DevSecOps, escaneo de secretos, análisis de huella digital y auditoría web).
- **`modules/finance/`**: Ingestor de mercado y feeds asimétricos cuantitativos.

## Inicio Rápido Local
```bash
./start.sh
```
El script compilará el frontend si es necesario, verificará los entornos virtuales y abrirá automáticamente el centro de mando en `http://localhost:4000`.

Para detener los servicios en segundo plano:
```bash
./stop.sh
```
