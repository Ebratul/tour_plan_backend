import type { Hotel, Room } from '@prisma/client';

export interface HotelListQuery {
  page?: number;
  limit?: number;
  searchTerm?: string;
  destinationId?: string;
  starRating?: number;
  minPrice?: number;
  maxPrice?: number;
  guests?: number;
  sortBy?: 'value' | 'price' | 'rating' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
  scope?: 'public' | 'mine' | 'admin';
}

export type HotelWithPrice = Hotel & { rooms: Pick<Room, 'pricePerNight' | 'capacity'>[]; minPrice: number | null; valueScore: number };
