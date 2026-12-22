import type { LocalizedText } from '../../types/common';

export interface MenuItemInput {
  restaurantId: string;
  name: LocalizedText;
  category: string;
  price: number;
  image?: string;
  isAvailable: boolean;
}

export interface TodayInput {
  onToday: boolean;
  portions?: number | null;
}
