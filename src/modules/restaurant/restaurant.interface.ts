import type { LocalizedText } from '../../types/common';

export interface RestaurantInput {
  destinationId: string;
  name: LocalizedText;
  description: LocalizedText;
  address: string;
  lat: number;
  lng: number;
  cuisine: string[];
  openHours: string;
  deliveryRadiusKm: number;
  images: string[];
  phone?: string;
}
