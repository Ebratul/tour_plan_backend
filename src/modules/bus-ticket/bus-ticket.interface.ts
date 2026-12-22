import type { TicketDirection } from '@prisma/client';

export interface CreateTicketInput {
  tripId: string;
  seats: string[];
  passengerName: string;
  phone: string;
  direction: TicketDirection;
  /** For a return ticket: the outbound ticket, used to check the return date. */
  outboundTicketId?: string;
  /** Optional trip plan this ticket belongs to. */
  tourPlanId?: string;
}
