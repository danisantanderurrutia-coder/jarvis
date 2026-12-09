import type { SentinelLiveFeed, ShiftType, TurnOpportunity } from '../types/portfolio';
import { EXAMPLE_OPPORTUNITIES, buildPreserveOpportunity } from './portfolioData';

// Supuestos de la simulación (se explican en la tesis de cada tarjeta)
const FUNDING_TICKET = 7.5; // máx. la mitad del segmento amarillo ($15)
const FUNDING_HOLD_DAYS = 7; // horizonte supuesto: 3 liquidaciones diarias x 7 días
const FUNDING_ROUNDTRIP_FEE = 0.002; // ~0.2%: 4 patas (spot+perp, entrada+salida) a ~0.05%
const POLY_TICKET = 2.5; // 2.5% del capital: tope del segmento rojo

const round2 = (n: number) => Number(n.toFixed(2));

export const FEED_STALE_HOURS = 12;

export const isFeedStale = (feed: SentinelLiveFeed | null): boolean => {
  if (!feed) return false;
  const ageMs = Date.now() - new Date(feed.generatedAt).getTime();
  return Number.isNaN(ageMs) || ageMs > FEED_STALE_HOURS * 3600 * 1000;
};

const fundingToOpportunity = (
  f: SentinelLiveFeed['cryptoFunding'][number],
  shift: ShiftType
): TurnOpportunity => {
  const settlements = 3 * FUNDING_HOLD_DAYS;
  const gain = round2((FUNDING_TICKET * f.fundingRate8hPct * settlements) / 100);
  const loss = round2(FUNDING_TICKET * FUNDING_ROUNDTRIP_FEE);
  const base = f.symbol.split('/')[0];
  const ratio = loss > 0 ? (gain / loss).toFixed(1) : 'n/d';
  return {
    id: `funding-${base}-${shift}`,
    shift,
    title: `Carry delta-neutral ${f.symbol}: cobrar funding en Binance`,
    ticker: `${base}-PERP`,
    category: 'delta_neutral',
    riskRewardRatio: `1:${ratio} (estimado)`,
    entryPrice: 0,
    stopLoss: 0,
    targetPrice: 0,
    winProbPercent: null,
    capitalRequired: FUNDING_TICKET,
    thesis:
      `Funding de ${f.fundingRate8hPct}% por 8h (~${f.apyPct}% APY, umbral 18%). ` +
      `Estimación: si el funding se mantiene ${FUNDING_HOLD_DAYS} días, un ticket de $${FUNDING_TICKET.toFixed(2)} cobra ~$${gain.toFixed(2)}; ` +
      `el costo estimado de comisiones ida y vuelta es ~$${loss.toFixed(2)}. El funding cambia cada 8h y puede volverse negativo.`,
    catalystDate: 'Liquidaciones de funding cada 8h (00:00 / 08:00 / 16:00 UTC)',
    expectedGainOnWin: gain,
    expectedLossOnLoss: loss,
    pedagogicalLesson:
      'En delta-neutral no adivinas la dirección del precio; cobras el "alquiler" que pagan los apalancados alcistas. El riesgo real son comisiones, base y que el funding se desplome.',
    source: f.isReference ? 'reference' : 'live',
    agentCommittee: f.agentCommittee,
  };
};

const polyToOpportunity = (
  e: SentinelLiveFeed['polymarketEvents'][number],
  shift: ShiftType
): TurnOpportunity => {
  const gain = round2((POLY_TICKET * (1 - e.priceEntry)) / e.priceEntry);
  return {
    id: `poly-${e.id}-${shift}`,
    shift,
    title: `Polymarket: ${e.question}`,
    ticker: `POLY-${e.id.slice(0, 8).toUpperCase()}`,
    category: 'prediction_markets',
    riskRewardRatio: e.riskReward,
    entryPrice: e.priceEntry,
    stopLoss: 0,
    targetPrice: 1,
    winProbPercent: e.probYesPct,
    capitalRequired: POLY_TICKET,
    thesis:
      `El mercado cotiza "Sí" a ${e.probYesPct}% con volumen de $${Math.round(e.volumeUsd).toLocaleString('es-ES')}. ` +
      `Pasó el filtro (volumen > $50k, probabilidad 30–60%), pero eso NO es una ventaja: solo hay valor si TÚ crees que la probabilidad real es mayor que ${e.probYesPct}%.`,
    catalystDate: 'Resolución del contrato (consulta la fecha en Polymarket)',
    expectedGainOnWin: gain,
    expectedLossOnLoss: POLY_TICKET,
    pedagogicalLesson:
      'Un R:R alto permite ser rentable acertando menos de la mitad, pero solo con tickets pequeños y una probabilidad estimada mejor que la del mercado.',
    source: e.isReference ? 'reference' : 'live',
    agentCommittee: e.agentCommittee,
  };
};

/** Oportunidades de la consola: feed del backend + ejemplo small cap + preservar reserva por turno. */
export const buildOpportunities = (feed: SentinelLiveFeed | null): TurnOpportunity[] => {
  const result: TurnOpportunity[] = [];

  if (feed) {
    const shift = feed.currentShift;
    // En vivo solo pasan las atractivas; las de referencia se muestran todas, marcadas.
    feed.cryptoFunding
      .filter((f) => f.isReference || f.isAttractive)
      .forEach((f) => result.push(fundingToOpportunity(f, shift)));
    feed.polymarketEvents
      .filter((e) => e.isReference || e.isAttractive)
      .forEach((e) => result.push(polyToOpportunity(e, shift)));
  }

  result.push(...EXAMPLE_OPPORTUNITIES);
  result.push(buildPreserveOpportunity('AM'), buildPreserveOpportunity('PM'));
  return result;
};
