import { describe, expect, it } from 'vitest';
import { budgetSplit, buildItinerary, haversineKm, orderByProximity, sightsPerDay, splitIntoDays, valueScore } from '../../src/utils/planner';

const L = (en: string) => ({ en, bn: en });

describe('planner helpers', () => {
  it('measures distance between two points', () => {
    // Laboni beach to Inani beach is roughly 24 km
    expect(haversineKm({ lat: 21.4393, lng: 91.9767 }, { lat: 21.2316, lng: 92.0466 })).toBeGreaterThan(20);
    expect(haversineKm({ lat: 1, lng: 1 }, { lat: 1, lng: 1 })).toBe(0);
  });

  it('orders places by nearest neighbour', () => {
    const route = orderByProximity({ lat: 0, lng: 0 }, [
      { id: 'far', lat: 0, lng: 3 },
      { id: 'near', lat: 0, lng: 1 },
      { id: 'mid', lat: 0, lng: 2 },
    ]);
    expect(route.map((r) => r.id)).toEqual(['near', 'mid', 'far']);
  });

  it('gives fewer sights on arrival and departure days', () => {
    expect(sightsPerDay(1)).toEqual([2]);
    expect(sightsPerDay(4)).toEqual([2, 3, 3, 1]);
    expect(splitIntoDays([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 3)).toEqual([[1, 2], [3, 4, 5], [6]]);
  });

  it('adds a 10 % buffer and flags an over-budget plan', () => {
    const ok = budgetSplit({ budget: 20000, transport: 5000, stay: 6000, food: 4000, activities: 1000 });
    expect(ok.buffer).toBe(1600);
    expect(ok.total).toBe(17600);
    expect(ok.overBudget).toBe(false);
    expect(budgetSplit({ budget: 10000, transport: 5000, stay: 6000, food: 0, activities: 0 }).overBudget).toBe(true);
  });

  it('scores cheaper, better rated hotels higher', () => {
    expect(valueScore(4.5, 3000, 9000, 6)).toBeGreaterThan(valueScore(4.5, 9000, 9000, 6));
    expect(valueScore(5, 3000, 9000, 6)).toBeGreaterThan(valueScore(3, 3000, 9000, 6));
  });

  it('builds a day plan that ends with the bus home', () => {
    const days = buildItinerary({
      startDate: '2026-12-26',
      days: 3,
      travellers: 2,
      start: { lat: 0, lng: 0 },
      sights: [1, 2, 3, 4, 5, 6].map((n) => ({ id: `s${n}`, name: L(`Sight ${n}`), entryFee: 50, lat: 0, lng: n })),
      foods: [{ id: 'f1', name: L('Rupchanda fry') }],
      destination: L("Cox's Bazar"),
      destinationSlug: 'coxs-bazar',
      outbound: { arrivalTime: '07:00', label: 'Bus' },
      inbound: { departureTime: '21:00', label: 'Bus' },
      hotel: { name: L('Inn'), slug: 'inn', checkIn: '14:00', checkOut: '12:00' },
    });
    expect(days).toHaveLength(3);
    expect(days[0]!.items[0]!.type).toBe('TRANSPORT');
    expect(days[2]!.date).toBe('2026-12-28');
    expect(days[2]!.items.at(-1)!.title.en).toBe('Bus back home');
    expect(days.flatMap((d) => d.items).filter((i) => i.type === 'ATTRACTION')).toHaveLength(6);
    expect(days[0]!.items.find((i) => i.type === 'ATTRACTION')!.cost).toBe(100);
  });
});
