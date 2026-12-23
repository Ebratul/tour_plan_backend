import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import { haversineKm } from '../../utils/planner';
import type { LocalizedText } from '../../types/common';
import { AVG_ROAD_SPEED, ROAD_FACTOR } from './distance.constant';
import type { BusSummary, DistanceResult, Place, PlaceKind } from './distance.interface';

const name = (v: unknown) => v as LocalizedText;
const districtSelect = { slug: true, name: true } as const;

/** Every measurable place: districts, destinations and attractions, with coordinates. */
const places = async (): Promise<Place[]> => {
  const [districts, destinations, attractions] = await Promise.all([
    prisma.district.findMany({ select: { slug: true, name: true, lat: true, lng: true }, orderBy: { slug: 'asc' } }),
    prisma.destination.findMany({
      where: { deletedAt: null },
      select: { slug: true, name: true, lat: true, lng: true, district: { select: districtSelect } },
      orderBy: { slug: 'asc' },
    }),
    prisma.attraction.findMany({
      where: { deletedAt: null, destination: { deletedAt: null } },
      select: { id: true, name: true, lat: true, lng: true, destination: { select: { district: { select: districtSelect } } } },
    }),
  ]);
  const d = (x: { slug: string; name: unknown }) => ({ slug: x.slug, name: name(x.name) });
  return [
    ...destinations.map((p) => ({ key: `destination:${p.slug}`, kind: 'destination' as const, name: name(p.name), district: d(p.district), lat: p.lat, lng: p.lng })),
    ...attractions.map((p) => ({ key: `attraction:${p.id}`, kind: 'attraction' as const, name: name(p.name), district: d(p.destination.district), lat: p.lat, lng: p.lng })),
    ...districts.map((p) => ({ key: `district:${p.slug}`, kind: 'district' as const, name: name(p.name), district: d(p), lat: p.lat, lng: p.lng })),
  ];
};

const find = async (key: string): Promise<Place> => {
  const [kind, ref] = key.split(':') as [PlaceKind, string];
  const d = (x: { slug: string; name: unknown }) => ({ slug: x.slug, name: name(x.name) });
  let place: Place | null = null;
  if (kind === 'district') {
    const p = await prisma.district.findUnique({ where: { slug: ref }, select: { slug: true, name: true, lat: true, lng: true } });
    if (p) place = { key, kind, name: name(p.name), district: d(p), lat: p.lat, lng: p.lng };
  } else if (kind === 'destination') {
    const p = await prisma.destination.findFirst({ where: { slug: ref, deletedAt: null }, select: { name: true, lat: true, lng: true, district: { select: districtSelect } } });
    if (p) place = { key, kind, name: name(p.name), district: d(p.district), lat: p.lat, lng: p.lng };
  } else {
    const p = await prisma.attraction.findFirst({ where: { id: ref, deletedAt: null }, select: { name: true, lat: true, lng: true, destination: { select: { district: { select: districtSelect } } } } });
    if (p) place = { key, kind, name: name(p.name), district: d(p.destination.district), lat: p.lat, lng: p.lng };
  }
  if (!place) throw new AppError(404, `Place not found: ${key}`, 'PLACE_NOT_FOUND');
  return place;
};

/** Upcoming scheduled buses between two districts (either direction counts as the same road). */
const busBetween = async (fromSlug: string, toSlug: string): Promise<BusSummary | null> => {
  if (fromSlug === toSlug) return null;
  const trips = await prisma.busTrip.findMany({
    where: { deletedAt: null, status: 'SCHEDULED', departureAt: { gt: new Date() }, fromDistrict: { slug: fromSlug }, toDistrict: { slug: toSlug } },
    select: { fare: true, departureAt: true, arrivalAt: true },
    orderBy: { departureAt: 'asc' },
    take: 50,
  });
  if (!trips.length) return null;
  const durations = trips.map((t) => (t.arrivalAt.getTime() - t.departureAt.getTime()) / 60000).sort((a, b) => a - b);
  return {
    trips: trips.length,
    minFare: Math.min(...trips.map((t) => t.fare)),
    durationMin: Math.round(durations[Math.floor(durations.length / 2)]!),
    nextDepartureAt: trips[0]!.departureAt.toISOString(),
  };
};

const measure = async (fromKey: string, toKey: string): Promise<DistanceResult> => {
  const [from, to] = await Promise.all([find(fromKey), find(toKey)]);
  const straight = haversineKm(from, to);
  const road = straight * ROAD_FACTOR;
  return {
    from,
    to,
    straightKm: Math.round(straight * 10) / 10,
    roadKmApprox: Math.round(road),
    driveMinApprox: Math.round((road / AVG_ROAD_SPEED) * 60),
    bus: await busBetween(from.district.slug, to.district.slug),
  };
};

export const DistanceService = { places, measure };
