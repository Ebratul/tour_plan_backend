export interface CreateHotelBookingInput {
  roomId: string;
  checkIn: string;
  checkOut: string;
  units: number;
  guests: number;
  guestName?: string;
  guestPhone?: string;
  /** Optional trip plan this stay belongs to. */
  tourPlanId?: string;
}
