import type { LocalizedText } from '../../types/common';

export interface DestinationInput {
  name: LocalizedText;
  slug: string;
  districtId: string;
  summary: LocalizedText;
  description: LocalizedText;
  coverImage?: string;
  gallery: string[];
  bestTime?: LocalizedText;
  avgBudgetPerDay: number;
  lat: number;
  lng: number;
  isFeatured: boolean;
}
