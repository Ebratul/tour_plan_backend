import type { LocalizedText } from '../../types/common';

export interface HomeKitchenInput {
  destinationId: string;
  name: LocalizedText;
  story: LocalizedText;
  address: string;
  lat: number;
  lng: number;
  deliveryRadiusKm: number;
  images: string[];
  phone?: string;
}
