export interface CreateHotelBookingInput {
  roomId: string;
  checkIn: string;
  checkOut: string;
  units: number;
  guests: number;
  guestName?: string;
  guestPhone?: string;
}
