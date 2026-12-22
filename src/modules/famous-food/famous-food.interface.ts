import type { LocalizedText } from '../../types/common';

export interface FoodSpot {
  name: string;
  address: string;
}

export interface FamousFoodInput {
  destinationId: string;
  name: LocalizedText;
  description: LocalizedText;
  image?: string;
  priceRange?: string;
  spots: FoodSpot[];
}
