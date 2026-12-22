import type { LocalizedText } from '../../types/common';

export interface AttractionInput {
  destinationId: string;
  name: LocalizedText;
  description: LocalizedText;
  type: string;
  entryFee: number;
  openHours?: string;
  image?: string;
  lat: number;
  lng: number;
}
