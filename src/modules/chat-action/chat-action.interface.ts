import type { z } from 'zod';
import type { ChatActionValidation } from './chat-action.validation';
import type { LocalizedText } from '../../types/common';

export type ProposeInput = z.infer<typeof ChatActionValidation.propose>['body'];

export type ActionSummary =
  | { kind: 'BUS_TICKET'; title: LocalizedText; operator: string; busType: string; departureAt: string; seats: string[]; passengerName: string }
  | { kind: 'HOTEL_BOOKING'; title: LocalizedText; room: LocalizedText; checkIn: string; checkOut: string; nights: number; units: number; guests: number }
  | { kind: 'TOUR_PLAN'; title: LocalizedText; origin: LocalizedText; startDate: string; endDate: string; travellers: number; budget: number };

/** What the assistant shows: a card the user confirms or cancels. */
export interface ActionCard {
  type: 'action';
  id: string;
  kind: ProposeInput['kind'];
  status: string;
  summary: ActionSummary;
  total: number;
  expiresAt: string;
  /** where to see the result once confirmed */
  href?: string;
}
