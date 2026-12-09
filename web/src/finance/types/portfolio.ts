export type SegmentId = 'dry_powder' | 'small_caps' | 'delta_neutral' | 'prediction_markets';

export interface PortfolioSegment {
  id: SegmentId;
  name: string;
  shortName: string;
  percentage: number;
  allocatedAmount: number;
  colorHex: string;
  colorName: string;
  badgeBg: string;
  badgeText: string;
  borderColor: string;
  accentGlow: string;
  targetAsset: string;
  holdingHorizon: string;
  recommendedAllocation: string;
  investmentUniverse: string;
  description: string;
}

export type ShiftType = 'AM' | 'PM';

export type OpportunityStatus = 'PENDING' | 'EXECUTED' | 'DISCARDED';

// live: dato en vivo del backend | reference: respaldo sin conexión
// example: ejemplo pedagógico fijo | system: generada por la app (p. ej. preservar reserva)
export type OpportunitySource = 'live' | 'reference' | 'example' | 'system';

export interface AgentCommittee {
  convictionScore: number;
  bull: string;
  bear: string;
  riskManager: {
    verdict: 'APROBADO' | 'PRECAUCIÓN' | 'VETADO';
    maxTicketUsd: number;
    kellyQuarterUsd: number;
    note: string;
  };
}

export interface MarketRegime {
  score: number;
  label: string;
  favoredSegment: SegmentId;
  fearGreedValue: number | null;
  avgFundingApyPct: number;
  summary: string;
  isReference?: boolean;
}

export interface WeeklyBasketPosition {
  id: string;
  category: SegmentId;
  ticker: string;
  title: string;
  allocatedUsd: number;
  entryMetricLabel: string;
  currentMetricLabel: string;
  entryValue: number;
  currentValue: number;
  pnlUsd: number;
  pnlPct: number;
  settlementsCount?: number;
  status: 'OPEN' | 'CLOSED';
  committeeScore: number;
  auditNote: string;
}

export interface WeeklyBasketSummary {
  currentTotalValue: number;
  totalPnlUsd: number;
  totalReturnPct: number;
  passiveBenchmarkValue: number;
  passiveBenchmarkPnlUsd: number;
  alphaVsBenchmarkUsd: number;
  winnersCount: number;
  losersCount: number;
  activeRiskPositions: number;
}

export interface WeeklyBasket {
  weekId: string;
  weekNumber: number;
  openedAt: string;
  targetCloseAt: string;
  lastAuditedAt: string;
  closedAt?: string;
  status: 'ACTIVE' | 'CLOSED';
  regimeAtOpen: string;
  initialCapital: number;
  daysElapsed: number;
  positions: WeeklyBasketPosition[];
  summary: WeeklyBasketSummary;
}

export interface WeeklyLabState {
  activeBasket: WeeklyBasket | null;
  completedWeeks: WeeklyBasket[];
}

export interface TurnOpportunity {
  id: string;
  shift: ShiftType;
  title: string;
  ticker: string;
  category: SegmentId;
  riskRewardRatio: string;
  entryPrice: number;
  stopLoss: number;
  targetPrice: number;
  winProbPercent: number | null; // probabilidad implícita del mercado; null si no existe una real
  capitalRequired: number; // e.g. $5 or $10
  thesis: string;
  catalystDate: string;
  expectedGainOnWin: number;
  expectedLossOnLoss: number;
  pedagogicalLesson: string;
  source: OpportunitySource;
  agentCommittee?: AgentCommittee;
}

export interface JournalEntry {
  id: string;
  timestamp: string;
  shift: ShiftType;
  ticker: string;
  opportunityTitle: string;
  action: 'EJECUTADA' | 'DESCARTADA';
  deltaPnl: number;
  resultingBalance: number;
  lesson: string;
  statusDetails?: string;
}


export interface ForwardPosition {
  id: string;
  openedAt: string;
  shift: ShiftType;
  ticker: string;
  title: string;
  category: SegmentId;
  ticketAmount: number;
  initialPriceOrRate: number;
  currentPriceOrRate: number;
  targetPriceOrRate: number;
  stopPriceOrRate: number;
  unrealizedPnl: number;
  status: 'OPEN' | 'RESOLVED_WIN' | 'RESOLVED_LOSS' | 'CLOSED_MANUAL';
  resolutionDate?: string;
  notes: string;
}

export interface ForwardWeekSummary {
  weekId: string;
  startDate: string;
  endDate: string;
  initialBalance: number;
  currentBalance: number;
  passiveBenchmarkBalance: number; // Lo que rendiría 100% en T-Bills (~+$0.14/sem)
  tradesExecutedCount: number;
  tradesDiscardedCount: number;
  netWeeklyReturnPct: number;
}

export interface PortfolioState {
  cashBalance: number;
  dryPowderReserve: number;
  smallCapsAllocation: number;
  deltaNeutralAllocation: number;
  predictionAllocation: number;
  activePositionsCount: number;
  totalRealizedPnl: number;
  passiveYieldAccrued: number;
  history: JournalEntry[];
  openPositions?: ForwardPosition[];
  currentWeek?: ForwardWeekSummary;
}

export interface SentinelLiveFeed {
  generatedAt: string;
  currentShift: ShiftType;
  dataMode?: 'live' | 'partial' | 'reference'; // ausente en feeds antiguos
  sources?: { funding: 'live' | 'reference'; polymarket: 'live' | 'reference' };
  trafficLight: 'VERDE' | 'ROJO' | 'AMARILLO';
  verdictTitle: string;
  verdictSummary: string;
  marketRegime?: MarketRegime;
  cryptoFunding: {
    symbol: string;
    fundingRate8hPct: number;
    apyPct: number;
    isAttractive: boolean;
    isReference?: boolean;
    agentCommittee?: AgentCommittee;
  }[];
  polymarketEvents: {
    id: string;
    question: string;
    volumeUsd: number;
    probYesPct: number;
    priceEntry: number;
    riskReward: string;
    isAttractive: boolean;
    isReference?: boolean;
    agentCommittee?: AgentCommittee;
  }[];
  weeklyLab?: WeeklyLabState;
}
