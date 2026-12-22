import type { LocalizedText } from '../../types/common';

export interface ProductInput {
  shopId: string;
  name: LocalizedText;
  description: LocalizedText;
  category: string;
  price: number;
  stock: number;
  images: string[];
  isActive: boolean;
}
