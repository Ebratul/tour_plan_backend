export interface DashboardStats {
  users: { total: number; byRole: Record<string, number> };
  pending: { hotels: number; restaurants: number; homeKitchens: number; busOperators: number };
  bookings: { hotel: number; bus: number; food: number; today: number };
  revenue: { hotel: number; bus: number; food: number };
  errorsLast24h: number;
  daily: { date: string; hotel: number; bus: number; food: number }[];
}
