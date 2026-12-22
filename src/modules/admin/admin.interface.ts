export interface DashboardStats {
  users: { total: number; byRole: Record<string, number> };
  pending: { hotels: number; restaurants: number; homeKitchens: number; busOperators: number; shops: number };
  bookings: { hotel: number; bus: number; food: number; shop: number; today: number };
  revenue: { hotel: number; bus: number; food: number; shop: number };
  errorsLast24h: number;
  daily: { date: string; hotel: number; bus: number; food: number; shop: number }[];
}
