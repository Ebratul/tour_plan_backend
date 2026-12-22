import type { LocalizedText } from '../../types/common';
import type { BudgetBreakdown, ItineraryDay } from '../../utils/planner';

export interface PlanInput {
  origin: string;
  destination: string;
  startDate: string;
  endDate: string;
  travellers: number;
  budget: number;
  preferences: string[];
  outboundTripId?: string;
  returnTripId?: string;
  roomId?: string;
}

export interface CreatePlanInput extends PlanInput {
  title?: string;
}

export interface BusOption {
  tripId: string;
  operator: string;
  busType: string;
  departureAt: Date;
  arrivalAt: Date;
  fare: number;
  total: number;
  availableSeats: number;
  boardingPoint: string;
  droppingPoint: string;
}

export interface HotelOption {
  hotelId: string;
  slug: string;
  name: LocalizedText;
  image: string | null;
  rating: number;
  starRating: number;
  roomId: string;
  roomTitle: LocalizedText;
  capacity: number;
  units: number;
  pricePerNight: number;
  stayCost: number;
  valueScore: number;
  withinBudget: boolean;
}

export interface Suggestion {
  origin: { id: string; slug: string; name: LocalizedText };
  destination: { id: string; slug: string; name: LocalizedText; districtId: string; coverImage: string | null };
  startDate: string;
  endDate: string;
  nights: number;
  days: number;
  travellers: number;
  outbound: BusOption[];
  inbound: BusOption[];
  hotels: HotelOption[];
  selection: { outboundTripId: string | null; returnTripId: string | null; roomId: string | null; roomUnits: number };
  breakdown: BudgetBreakdown;
  itinerary: ItineraryDay[];
}
