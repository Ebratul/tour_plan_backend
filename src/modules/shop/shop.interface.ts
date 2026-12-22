import type { LocalizedText } from '../../types/common';

export interface ShopInput {
  destinationId: string;
  name: LocalizedText;
  slug?: string;
  description: LocalizedText;
  category: string;
  address: string;
  lat: number;
  lng: number;
  images: string[];
  phone?: string;
  deliveryRadiusKm: number;
}
