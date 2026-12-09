import type { PortfolioSegment, TurnOpportunity } from '../types/portfolio';

export const INITIAL_SEGMENTS: PortfolioSegment[] = [
  {
    id: 'dry_powder',
    name: 'Reserva Segura / Pólvora Seca',
    shortName: 'Pólvora Seca',
    percentage: 60,
    allocatedAmount: 60,
    colorHex: '#3b82f6', // Tailwind blue-500
    colorName: 'Azul',
    badgeBg: 'bg-blue-500/10 border-blue-500/30 text-blue-400',
    badgeText: 'text-blue-400',
    borderColor: 'border-blue-400/60',
    accentGlow: 'shadow-[0_0_20px_rgba(59,130,246,0.35)]',
    targetAsset: 'Renta fija ultracorta (T-Bills a 1-3 meses / ETF SGOV o Billetes US Treasury) y liquidez remunerada en USD.',
    holdingHorizon: 'Permanente hasta que surja una anomalía con asimetría extrema (R:R > 1:3). No se toca en condiciones normales de mercado.',
    recommendedAllocation: '$60.00 de los $100 iniciales (60% innegociable). Constituye el ancla de supervivencia psicológica y solvencia.',
    investmentUniverse: 'US Treasury Bills, ETF SGOV, BIL, repos nocturnos (Overnight Repos) o cuentas money-market de alta calidad.',
    description: 'La pólvora seca te da el superpoder de no ser forzado a vender en pánicos y recolectar rendimiento libre de riesgo (+4.5% a 5.0% APY anual compuesto diariamente) mientras esperas pacientemente las mejores cartas.'
  },
  {
    id: 'small_caps',
    name: 'Small Caps con Catalizador',
    shortName: 'Small Caps',
    percentage: 20,
    allocatedAmount: 20,
    colorHex: '#10b981', // Tailwind emerald-500
    colorName: 'Verde',
    badgeBg: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400',
    badgeText: 'text-emerald-400',
    borderColor: 'border-emerald-400/60',
    accentGlow: 'shadow-[0_0_20px_rgba(16,185,129,0.35)]',
    targetAsset: 'Acciones de baja capitalización con catalizador temporal binario inminente: aprobación FDA, earnings call con sorpresa esperada, arbitraje de fusiones o adjudicación de contratos públicos.',
    holdingHorizon: 'Estricto límite temporal de < 15 días. Si el catalizador ocurre o expira la ventana sin reacción, se cierra la posición sin sesgo de apego.',
    recommendedAllocation: '$20.00 totales divididos en máximo 2 ideas de $10.00 c/u (20% del portafolio).',
    investmentUniverse: 'Russell 2000 Micro-caps, biotecnología pre-fase III, adquisiciones y spinoffs con spin-off date confirmada.',
    description: 'Buscamos desajustes de valoración temporal antes de una noticia conocida por el calendario financiero, con stops predefinidos y ratio R:R mínimo de 1:2.5.'
  },
  {
    id: 'delta_neutral',
    name: 'Cripto Delta-Neutral (Funding Rate)',
    shortName: 'Delta-Neutral',
    percentage: 15,
    allocatedAmount: 15,
    colorHex: '#eab308', // Tailwind yellow-500
    colorName: 'Amarillo',
    badgeBg: 'bg-yellow-500/10 border-yellow-500/30 text-yellow-400',
    badgeText: 'text-yellow-400',
    borderColor: 'border-yellow-400/60',
    accentGlow: 'shadow-[0_0_20px_rgba(234,179,8,0.35)]',
    targetAsset: 'Arbitraje de tasa de financiamiento (Cash and Carry): Compra de activo Spot y Venta idéntica en Contrato Futuro Perpetuo para eliminar la volatilidad direccional del precio.',
    holdingHorizon: 'De 3 a 30 días, mientras la tasa de financiamiento perpetua anualizada (Funding APY) permanezca por encima del umbral de rendimiento benchmark (> 12% - 18% APY).',
    recommendedAllocation: '$15.00 (15% del portafolio). No asume riesgo de liquidación si se calibra con colateral 1x.',
    investmentUniverse: 'Pares perpetuos con alto interés abierto y funding desequilibrado en Binance, Bybit u OKX (SOL-PERP, BTC-PERP, ETH-PERP).',
    description: 'Monetiza la euforia alcista del mercado apalancado cobrando funding cada 8 horas sin importar si Bitcoin o Solana suben o caen un 30%.'
  },
  {
    id: 'prediction_markets',
    name: 'Mercados de Predicción Asimétricos',
    shortName: 'Polymarket',
    percentage: 5,
    allocatedAmount: 5,
    colorHex: '#ef4444', // Tailwind red-500
    colorName: 'Rojo',
    badgeBg: 'bg-red-500/10 border-red-500/30 text-red-400',
    badgeText: 'text-red-400',
    borderColor: 'border-rose-400/60',
    accentGlow: 'shadow-[0_0_20px_rgba(239,68,68,0.35)]',
    targetAsset: 'Contratos binarios (Yes/No) en eventos geopolíticos, regulatorios, macroeconómicos o tecnológicos mal valorados por el sesgo emocional de la masa.',
    holdingHorizon: 'Días u horas exactas hasta la resolución del contrato o hasta que el spread de arbitraje converja al valor razonable.',
    recommendedAllocation: '$5.00 máximo en tickets fraccionados de $1 a $2.50 (5% del portafolio). Se asume riesgo de pérdida total del ticket a cambio de retornos de 300% a 800%.',
    investmentUniverse: 'Polymarket, Kalshi, PredictIt sobre decisiones de tasas de la Reserva Federal (FOMC), sentencias judiciales o lanzamientos tech.',
    description: 'La punta asimétrica del portafolio al estilo Nassim Taleb: pequeñas pérdidas controladas y conocidas de antemano frente a pagos altamente convexos.'
  }
];

// Único ejemplo fijo que se conserva: no hay fuente de datos para Small Caps en el backend.
// Los números son ILUSTRATIVOS, no corresponden a un activo ni a un catalizador reales.
export const EXAMPLE_OPPORTUNITIES: TurnOpportunity[] = [
  {
    id: 'example-smallcap-am',
    shift: 'AM',
    title: 'EJEMPLO — Small Cap biotech con catalizador FDA (datos ilustrativos)',
    ticker: 'EJEMPLO-SC',
    category: 'small_caps',
    riskRewardRatio: '1:2.8',
    entryPrice: 32.4,
    stopLoss: 29.8,
    targetPrice: 39.68,
    winProbPercent: 62,
    capitalRequired: 10.0,
    thesis:
      'Ejemplo pedagógico: fecha PDUFA de la FDA en 9 días para un tratamiento huérfano, con caja neta alta que reduce el riesgo de dilución. Activo y cifras inventados para practicar el flujo; no hay feed de small caps.',
    catalystDate: 'Resolución FDA estimada en 9 días hábiles (ejemplo)',
    expectedGainOnWin: 2.25,
    expectedLossOnLoss: 0.8,
    pedagogicalLesson:
      'Con Small Caps y catalizadores fijos, el factor tiempo es el rey: si llega el día 15 sin veredicto, cerramos la operación sin excusas.',
    source: 'example',
  },
];

export const buildPreserveOpportunity = (shift: 'AM' | 'PM'): TurnOpportunity => ({
  id: `preserve-${shift.toLowerCase()}`,
  shift,
  title: 'Preservar pólvora seca: no operar este turno',
  ticker: 'CASH-PRESERVE',
  category: 'dry_powder',
  riskRewardRatio: 'Sin apuesta',
  entryPrice: 0,
  stopLoss: 0,
  targetPrice: 0,
  winProbPercent: null,
  capitalRequired: 0.0,
  thesis:
    'Si ninguna oportunidad cumple tus reglas (R:R mínimo y ticket máximo), la decisión disciplinada es no hacer nada y mantener la reserva en T-Bills.',
  catalystDate: shift === 'AM' ? 'Próxima revisión: Turno PM 18:00' : 'Próxima revisión: Turno AM 08:00',
  expectedGainOnWin: 0.02,
  expectedLossOnLoss: 0.0,
  pedagogicalLesson:
    'El mejor trade a menudo es no hacer nada. Mantenerse en liquidez remunerada genera rendimiento sin riesgo mientras se preserva la munición.',
  source: 'system',
});
