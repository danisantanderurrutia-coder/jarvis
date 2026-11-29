/**
 * Schema y Contrato de API para el Agente Neural / Jaguar Operator.
 * Permite que el operador autónomo (vía voz o texto) consulte telemetría
 * y despache órdenes para ejecutar tesis, descartar oportunidades o rebalancear.
 */

import type { ShiftType, TurnOpportunity, ForwardPosition, SentinelLiveFeed } from './portfolio';

export interface FinanceFeedResponse {
  status: 'ok' | 'degraded' | 'offline';
  timestamp: string;
  telemetry: SentinelLiveFeed;
  activeShift: ShiftType;
  portfolio: {
    cashBalance: number;
    dryPowderReserve: number;
    activePositionsCount: number;
    totalRealizedPnl: number;
    openPositions: ForwardPosition[];
  };
  availableOpportunities: TurnOpportunity[];
}

export type AutonomousFinanceAction =
  | 'EXECUTE_THESIS'
  | 'DISCARD_THESIS'
  | 'REBALANCE_RESERVE'
  | 'AUDIT_POSITION'
  | 'RESET_WEEKLY_SPRINT';

export interface AutonomousFinanceOrderRequest {
  action: AutonomousFinanceAction;
  opportunityId?: string;
  ticker?: string;
  shift?: ShiftType;
  simulatedOutcome?: 'WIN' | 'LOSS';
  customPnl?: number;
  reasoningVoicePrompt?: string; // Transcripción de voz del operador
}

export interface AutonomousFinanceOrderResponse {
  success: boolean;
  orderId: string;
  actionTaken: AutonomousFinanceAction;
  timestamp: string;
  deltaPnl: number;
  newBalance: number;
  pedagogicalLog: string;
}
