export interface BusTripInput {
  busId: string;
  fromDistrictId: string;
  toDistrictId: string;
  departureAt: string;
  arrivalAt: string;
  fare: number;
  boardingPoint: string;
  droppingPoint: string;
}

export interface TripSearchQuery {
  from?: string;
  to?: string;
  date?: string;
  type?: string;
  maxFare?: number;
  page?: number;
  limit?: number;
  scope?: 'public' | 'mine' | 'admin';
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface SeatState {
  seatNo: string;
  booked: boolean;
}
