export interface DogMasteryModule {
  id: string;
  category: 'Fundamentos' | 'Delta-Neutral' | 'Mercados de Predicción' | 'IA-Estratega';
  title: string;
  subtitle: string;
  dogQuote: string;
  strategicRole: string; // Tu rol como estratega
  aiRole: string; // El rol de la IA ejecutando
  tactics: string[];
  promptTemplate: string;
}

export const DOG_LIBRARY_MODULES: DogMasteryModule[] = [
  {
    id: 'asymmetric-philosophy',
    category: 'Fundamentos',
    title: '1. Filosofía de Asimetría Convexa ($100 Antifrágiles)',
    subtitle: 'Por qué el 95% pierde dinero y cómo Taleb y Thorp cambiaron las reglas.',
    dogQuote: '¡Guau! Los novatos intentan adivinar si el mercado subirá o bajará. Los cracks construimos una fortaleza donde ganar nos paga 4 a 1 y perder solo nos rasguña $0.50.',
    strategicRole: 'Tú eres el Comandante General. Tu misión es NO tocar el 60% de Pólvora Seca ($60) pase lo que pase, y no operar fuera de las dos ventanas de tiempo diarias.',
    aiRole: 'La IA es tu radar de alerta temprana. Escanea miles de contratos y descarta el 98% del ruido para traerte únicamente anomalías matemáticas con R:R > 1:2.5.',
    tactics: [
      'Supervivencia ante todo: El 60% en T-Bills te da la paz mental para no vender en pánico.',
      'Convexidad matemática: Pérdida acotada y conocida de antemano vs beneficio abierto y multiplicado.',
      'Cero sobreoperación: Revisión estricta a las 08:00 (AM) y 18:00 (PM). Fuera de ahí, apaga la pantalla.'
    ],
    promptTemplate: 'Actúa como analista cuantitativo senior. Analiza [Activo/Evento]. Identifica si existe asimetría convexa (Riesgo < 1x frente a Beneficio > 2.5x). Si no la hay, recomiéndame quedar 100% en liquidez.'
  },
  {
    id: 'delta-neutral-arbitrage',
    category: 'Delta-Neutral',
    title: '2. Arbitraje de Funding Rate (Cripto Sin Dirección)',
    subtitle: 'Cobrar el "alquiler" cada 8 horas sin importar si Bitcoin o Solana suben o caen un 40%.',
    dogQuote: '¡No nos importa para dónde va el precio! Si los traders apalancados están eufóricos pagando comisiones brutales, nosotros ponemos la mano y cobramos.',
    strategicRole: 'Determinas el umbral de entrada (APY > 18%) y vigilas el riesgo de colateral. Decides cuándo desenrollar la posición si la tasa se comprime a niveles mediocres.',
    aiRole: 'Monitorea con CCXT y APIs cada bloque de 8 horas los rates de Binance, Bybit y Hyperliquid, alertando al instante cuando el APY anualizado supera el costo de oportunidad.',
    tactics: [
      'Compra Spot 1x + Venta Futuro Perpetuo 1x = Delta Cero absoluto (inmune a la volatilidad).',
      'Cobro cada 8 horas (00:00, 08:00, 16:00 UTC).',
      'Desarme rápido si el funding se vuelve negativo o neutro (< 8% APY).'
    ],
    promptTemplate: 'Extrae las 3 tasas de financiamiento perpetuas más desalineadas en Binance y Bybit. Calcula el APY anualizado neto de comisiones de entrada/salida (taker/maker fee 0.05%) e indícame si el spread spot-perp es seguro.'
  },
  {
    id: 'prediction-markets-ev',
    category: 'Mercados de Predicción',
    title: '3. Mercados de Predicción y Valor Esperado (+EV)',
    subtitle: 'Polymarket y Kalshi: Explotar el sesgo emocional de la masa.',
    dogQuote: 'En la política y macroeconomía la gente vota con el corazón. Nosotros compramos contratos binarios Yes/No con la cabeza y a descuento.',
    strategicRole: 'Detectas narrativas sobrecalentadas (pánico infundado o euforia prematura). Autorizas tickets de $1 a $2.50 con mentalidad de opción binaria.',
    aiRole: 'Cruza encuestas ponderadas, probabilidades implícitas en swaps de tasas de interés y noticias oficiales con el precio de los contratos en Polymarket para detectar divergencias de probabilidad.',
    tactics: [
      'Si Polymarket descuenta un evento en 35% ($0.35) pero la matemática real indica 60%, el valor esperado es masivo (+EV).',
      'Nunca arriesgar más del 2.5% del portafolio en un único ticket.',
      'Aceptar que fallarás más del 50% de las veces, pero la matemática del 1:3.4 compensa con creces.'
    ],
    promptTemplate: 'Compara el consenso del mercado de futuros de la Reserva Federal (CME FedWatch) con la cotización del contrato en Polymarket para la próxima reunión. ¿Hay divergencia explotable en el precio del contrato Yes/No?'
  },
  {
    id: 'ia-strategist-playbook',
    category: 'IA-Estratega',
    title: '4. El Playbook: Cómo ser un Crack con la IA como Asistente',
    subtitle: 'La IA procesa y propone; TÚ cuestionas, calibras y ejecutas.',
    dogQuote: '¡Guau! La IA no tiene piel en el juego (Skin in the Game). Tú eres quien asume el riesgo. Úsala como un ejército de 20 analistas de Wall Street trabajando para ti.',
    strategicRole: 'Tú aportas: Disciplina de hierro, criterio de supervivencia, validación de sesgos y la decisión final de disparo o preservación.',
    aiRole: 'La IA aporta: Velocidad infinita para filtrar balances, calcular Criterio de Kelly, graficar curvas de Monte Carlo y escribir scripts centinela sin cansancio.',
    tactics: [
      'Paso 1: Pide a la IA que juegue al "Abogado del Diablo" de cada trade antes de ejecutar.',
      'Paso 2: Exígele ratios numéricos exactos, no opiniones cualitativas vagas.',
      'Paso 3: Si la IA no encuentra nada calificado, celebra quedarte en liquidez. El no-trade es una victoria.'
    ],
    promptTemplate: 'Actúa como un gestor de fondos implacable. Te presento esta tesis de inversión: [Detalle]. Destrúyela. Dime los 3 peores riesgos ocultos, por qué podría perder el 100% del ticket y qué variables no estoy considerando.'
  }
];
