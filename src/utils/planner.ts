/**
 * Pure helpers for the trip planner. No database access here, so they are unit tested directly.
 */
import type { LocalizedText } from '../types/common';

export interface Point {
  lat: number;
  lng: number;
}

/** Great-circle distance in km. */
export const haversineKm = (a: Point, b: Point) => {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
};

/** Greedy nearest-neighbour route from `start`: always walk to the closest place not yet visited. */
export const orderByProximity = <T extends Point>(start: Point, items: T[]): T[] => {
  const left = [...items];
  const route: T[] = [];
  let here = start;
  while (left.length) {
    let best = 0;
    for (let i = 1; i < left.length; i++) if (haversineKm(here, left[i]!) < haversineKm(here, left[best]!)) best = i;
    const next = left.splice(best, 1)[0]!;
    route.push(next);
    here = next;
  }
  return route;
};

/** How many sights fit on each day: arrival day 2, full days 3, departure day 1, a single-day trip 2. */
export const sightsPerDay = (days: number) => Array.from({ length: days }, (_, i) => (days === 1 ? 2 : i === 0 ? 2 : i === days - 1 ? 1 : 3));

/** Split an ordered route into day buckets using `sightsPerDay`. Days without sights get an empty list. */
export const splitIntoDays = <T>(route: T[], days: number): T[][] => {
  const caps = sightsPerDay(days);
  const out: T[][] = [];
  let i = 0;
  for (const cap of caps) {
    out.push(route.slice(i, i + cap));
    i += cap;
  }
  return out;
};

/** 0..1, higher is better: rating 50 %, cheapness 35 %, amenities 15 %. */
export const valueScore = (rating: number, price: number | null, maxPrice: number, amenities: number) =>
  (rating / 5) * 0.5 + (price === null || maxPrice === 0 ? 0 : 1 - price / maxPrice) * 0.35 + (Math.min(amenities, 10) / 10) * 0.15;

export const PLANNER = {
  /** Share of the budget a hotel may take before it is flagged as over budget. */
  STAY_SHARE: 0.45,
  FOOD_PER_PERSON_DAY: 700,
  LOCAL_TRANSPORT_PER_DAY: 600,
  BUFFER_RATE: 0.1,
  MAX_NIGHTS: 14,
} as const;

export interface BudgetInput {
  budget: number;
  transport: number;
  stay: number;
  food: number;
  activities: number;
}

export interface BudgetBreakdown {
  budget: number;
  transport: number;
  stay: number;
  food: number;
  activities: number;
  buffer: number;
  total: number;
  remaining: number;
  overBudget: boolean;
}

/** Adds a 10 % safety buffer and compares the total with the budget. Integer BDT throughout. */
export const budgetSplit = ({ budget, transport, stay, food, activities }: BudgetInput): BudgetBreakdown => {
  const subtotal = transport + stay + food + activities;
  const buffer = Math.round(subtotal * PLANNER.BUFFER_RATE);
  const total = subtotal + buffer;
  return { budget, transport, stay, food, activities, buffer, total, remaining: budget - total, overBudget: total > budget };
};

export type ItemType = 'TRANSPORT' | 'STAY' | 'ATTRACTION' | 'MEAL' | 'FREE';

export interface ItineraryItem {
  time: string;
  type: ItemType;
  title: LocalizedText;
  note?: LocalizedText;
  refId?: string;
  href?: string;
  cost: number;
}

export interface ItineraryDay {
  day: number;
  date: string;
  items: ItineraryItem[];
}

export interface PlanSight extends Point {
  id: string;
  name: LocalizedText;
  entryFee: number;
}

export interface PlanFood {
  id: string;
  name: LocalizedText;
  where?: string;
}

export interface ItineraryInput {
  startDate: string;
  days: number;
  travellers: number;
  start: Point;
  sights: PlanSight[];
  foods: PlanFood[];
  destination: LocalizedText;
  destinationSlug: string;
  outbound?: { arrivalTime: string; label: string } | null;
  inbound?: { departureTime: string; label: string } | null;
  hotel?: { name: LocalizedText; slug: string; checkIn: string; checkOut: string } | null;
}

const addDays = (ymd: string, n: number) => new Date(Date.parse(`${ymd}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const SIGHT_TIMES = [['10:00', '15:30'], ['09:00', '12:00', '16:00'], ['09:30']] as const;
const timesFor = (count: number) => (count >= 3 ? SIGHT_TIMES[1] : count === 2 ? SIGHT_TIMES[0] : SIGHT_TIMES[2]);

/** Day-by-day plan: bus in, hotel check-in, sights by proximity, meals with famous local food, bus out. */
export const buildItinerary = (input: ItineraryInput): ItineraryDay[] => {
  const route = orderByProximity(input.start, input.sights);
  const buckets = splitIntoDays(route, input.days);
  let foodIndex = 0;
  const nextFood = () => (input.foods.length ? input.foods[foodIndex++ % input.foods.length] : undefined);

  return buckets.map((sights, i) => {
    const items: ItineraryItem[] = [];
    const first = i === 0;
    const last = i === input.days - 1;
    if (first && input.outbound) {
      items.push({ time: input.outbound.arrivalTime, type: 'TRANSPORT', title: { en: `Arrive in ${input.destination.en}`, bn: `${input.destination.bn} পৌঁছানো` }, note: { en: input.outbound.label, bn: input.outbound.label }, cost: 0 });
    }
    if (first && input.hotel) {
      items.push({ time: input.hotel.checkIn, type: 'STAY', title: { en: `Check in · ${input.hotel.name.en}`, bn: `চেক-ইন · ${input.hotel.name.bn}` }, href: `/hotels/${input.hotel.slug}`, cost: 0 });
    }
    if (last && !first && input.hotel) {
      items.push({ time: input.hotel.checkOut, type: 'STAY', title: { en: 'Check out', bn: 'চেক-আউট' }, href: `/hotels/${input.hotel.slug}`, cost: 0 });
    }
    const times = timesFor(sights.length);
    sights.forEach((s, k) => {
      items.push({ time: times[k] ?? '16:00', type: 'ATTRACTION', title: s.name, refId: s.id, href: `/destinations/${input.destinationSlug}`, cost: s.entryFee * input.travellers });
    });
    if (!sights.length) {
      items.push({ time: '16:00', type: 'FREE', title: { en: 'Free time at the beach or market', bn: 'সৈকত বা বাজারে অবসর সময়' }, cost: 0 });
    }
    const lunch = nextFood();
    items.push({ time: '13:30', type: 'MEAL', title: lunch ? { en: `Lunch · ${lunch.name.en}`, bn: `দুপুরের খাবার · ${lunch.name.bn}` } : { en: 'Lunch', bn: 'দুপুরের খাবার' }, note: lunch?.where ? { en: lunch.where, bn: lunch.where } : undefined, refId: lunch?.id, href: '/food', cost: 0 });
    if (!last || !input.inbound) {
      const dinner = nextFood();
      items.push({ time: '20:30', type: 'MEAL', title: dinner ? { en: `Dinner · ${dinner.name.en}`, bn: `রাতের খাবার · ${dinner.name.bn}` } : { en: 'Dinner', bn: 'রাতের খাবার' }, note: dinner?.where ? { en: dinner.where, bn: dinner.where } : undefined, refId: dinner?.id, href: '/food', cost: 0 });
    }
    if (last && input.inbound) {
      items.push({ time: input.inbound.departureTime, type: 'TRANSPORT', title: { en: 'Bus back home', bn: 'বাড়ি ফেরার বাস' }, note: { en: input.inbound.label, bn: input.inbound.label }, cost: 0 });
    }
    items.sort((a, b) => a.time.localeCompare(b.time));
    // nothing after the bus home leaves
    const leave = last && input.inbound ? input.inbound.departureTime : null;
    const kept = leave ? items.filter((it) => it.time <= leave || it.type === 'TRANSPORT') : items;
    return { day: i + 1, date: addDays(input.startDate, i), items: kept };
  });
};
