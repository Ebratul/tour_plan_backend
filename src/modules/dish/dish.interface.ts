import type { LocalizedText } from '../../types/common';

export type MealType = 'BREAKFAST' | 'LUNCH' | 'SNACKS' | 'DINNER';

export interface DishInput {
  kitchenId: string;
  name: LocalizedText;
  mealType: MealType;
  price: number;
  image?: string;
  date?: string;
  maxPortions: number;
}
