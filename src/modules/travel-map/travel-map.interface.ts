import type { MarkStatus } from '@prisma/client';

export interface MapStats {
  totalDistricts: number;
  visited: number;
  planned: number;
  wishlist: number;
  byDivision: { division: string; visited: number; total: number }[];
}

export interface MarkInput {
  status: MarkStatus;
}
