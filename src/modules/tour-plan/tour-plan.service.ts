import type { Prisma, TourPlan } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import { buildCrud, isAdmin, type ListQuery } from '../../utils/crud';
import { dhakaShortDate, dhakaTime, dhakaToday, nightsBetween, toDateOnly, ymd } from '../../utils/date';
import { PLANNER, budgetSplit, buildItinerary, valueScore, type PlanSight } from '../../utils/planner';
import type { LocalizedText } from '../../types/common';
import type { AuthUser } from '../../types/express';
import { BusTripService } from '../bus-trip/bus-trip.service';
import { NotificationService } from '../notification/notification.service';
import { bookedUnits } from '../room/room.service';
import { TravelMapService } from '../travel-map/travel-map.service';
import { OPEN_STATUSES } from './tour-plan.constant';
import type { BusOption, CreatePlanInput, HotelOption, PlanInput, Suggestion } from './tour-plan.interface';

const DAY = 86_400_000;
const L = (v: unknown) => v as LocalizedText;

const include = {
  user: { select: { id: true, name: true, email: true } },
  originDistrict: { select: { id: true, name: true, slug: true } },
  destination: { select: { id: true, name: true, slug: true, coverImage: true, districtId: true } },
} satisfies Prisma.TourPlanInclude;

const crud = buildCrud({ model: 'tourPlan', label: 'Tour plan', ownerField: 'userId', plainSearch: ['title'], filters: ['status', 'destinationId'], sortable: ['createdAt', 'startDate'], include, privateRead: true });

const toBusOption = (t: Awaited<ReturnType<typeof BusTripService.between>>[number], travellers: number): BusOption => ({
  tripId: t.id,
  operator: t.bus.operator.name,
  busType: t.bus.type,
  departureAt: t.departureAt,
  arrivalAt: t.arrivalAt,
  fare: t.fare,
  total: t.fare * travellers,
  availableSeats: t.availableSeats,
  boardingPoint: t.boardingPoint,
  droppingPoint: t.droppingPoint,
});

const busLabel = (b: BusOption) => `${b.operator} · ${b.busType.replace('_', ' ')} · ${dhakaShortDate(b.departureAt)} ${dhakaTime(b.departureAt)}`;

/** Put the chosen option first; fall back to the best one when the id is unknown. */
const pick = <T>(list: T[], match: (x: T) => boolean) => list.find(match) ?? list[0] ?? null;

const findPlace = async (key: string) => {
  const destination = await prisma.destination.findFirst({ where: { deletedAt: null, OR: [{ id: key }, { slug: key }] }, include: { district: true } });
  return destination;
};

export const TourPlanService = {
  ...crud,

  /** Bus there, value-ranked hotels, a day-by-day plan, bus back and the budget. Read only. */
  async suggest(input: PlanInput): Promise<Suggestion> {
    const start = toDateOnly(input.startDate);
    const end = toDateOnly(input.endDate);
    const nights = nightsBetween(start, end);
    if (start < dhakaToday()) throw new AppError(400, 'The trip cannot start in the past', 'INVALID_DATES');
    if (nights < 1) throw new AppError(400, 'The trip must end at least one day after it starts', 'INVALID_DATES');
    if (nights > PLANNER.MAX_NIGHTS) throw new AppError(400, `A plan can cover at most ${PLANNER.MAX_NIGHTS} nights`, 'INVALID_DATES');

    const [origin, destination] = await Promise.all([
      prisma.district.findFirst({ where: { deletedAt: null, OR: [{ id: input.origin }, { slug: input.origin }] } }),
      findPlace(input.destination),
    ]);
    if (!origin) throw new AppError(404, 'Starting city not found', 'NOT_FOUND');
    if (!destination) throw new AppError(404, 'Destination not found', 'NOT_FOUND');
    if (origin.id === destination.districtId) throw new AppError(400, 'You are already in this district. Pick another destination', 'SAME_PLACE');

    const days = nights + 1;
    const t = input.travellers;
    const startYmd = ymd(start);
    const endYmd = ymd(end);

    // buses that get you there by midday of the first day (night coach the evening before, or an early bus)
    const [outTrips, backTrips] = await Promise.all([
      BusTripService.between(origin.id, destination.districtId, { gte: new Date(`${ymd(new Date(start.getTime() - DAY))}T12:00:00+06:00`), lt: new Date(`${startYmd}T12:00:00+06:00`) }, t),
      BusTripService.between(destination.districtId, origin.id, { gte: new Date(`${endYmd}T00:00:00+06:00`), lt: new Date(`${endYmd}T23:59:59+06:00`) }, t),
    ]);
    const outbound = outTrips.slice(0, 4).map((x) => toBusOption(x, t));
    // leave after check-out: afternoon and night buses first, then by fare
    const afterNoon = (d: Date) => Number(dhakaTime(d).slice(0, 2)) >= 12;
    const inbound = [...backTrips]
      .sort((a, b) => Number(afterNoon(b.departureAt)) - Number(afterNoon(a.departureAt)) || a.fare - b.fare)
      .slice(0, 4)
      .map((x) => toBusOption(x, t));

    // hotels: cheapest room per hotel that fits everyone and is free for every night
    const hotels = await prisma.hotel.findMany({
      where: { destinationId: destination.id, status: 'APPROVED', deletedAt: null },
      include: { rooms: { where: { deletedAt: null } } },
    });
    const stayShare = Math.round(input.budget * PLANNER.STAY_SHARE);
    const candidates: Omit<HotelOption, 'valueScore' | 'withinBudget'>[] = [];
    for (const h of hotels) {
      let best: (typeof candidates)[number] | null = null;
      for (const r of h.rooms) {
        const units = Math.ceil(t / r.capacity);
        if (units > r.totalUnits || units > 6) continue;
        const free = r.totalUnits - (await bookedUnits(r.id, start, end));
        if (free < units) continue;
        const stayCost = r.pricePerNight * units * nights;
        if (!best || stayCost < best.stayCost) {
          best = { hotelId: h.id, slug: h.slug, name: L(h.name), image: h.images[0] ?? null, rating: h.avgRating || h.starRating, starRating: h.starRating, roomId: r.id, roomTitle: L(r.title), capacity: r.capacity, units, pricePerNight: r.pricePerNight, stayCost };
        }
      }
      if (best) candidates.push(best);
    }
    const maxCost = Math.max(0, ...candidates.map((c) => c.stayCost));
    const hotelOptions: HotelOption[] = candidates
      .map((c) => ({ ...c, valueScore: Number(valueScore(c.rating, c.stayCost, maxCost, hotels.find((h) => h.id === c.hotelId)!.amenities.length).toFixed(3)), withinBudget: c.stayCost <= stayShare }))
      .sort((a, b) => Number(b.withinBudget) - Number(a.withinBudget) || (a.withinBudget ? b.valueScore - a.valueScore : a.stayCost - b.stayCost))
      .slice(0, 4);

    const out = pick(outbound, (o) => o.tripId === input.outboundTripId);
    const back = pick(inbound, (o) => o.tripId === input.returnTripId);
    const stay = pick(hotelOptions, (h) => h.roomId === input.roomId);
    const hotelRow = stay ? hotels.find((h) => h.id === stay.hotelId) : undefined;

    const [attractions, foods] = await Promise.all([
      prisma.attraction.findMany({ where: { destinationId: destination.id, deletedAt: null } }),
      prisma.famousFood.findMany({ where: { destinationId: destination.id, deletedAt: null }, orderBy: { createdAt: 'asc' } }),
    ]);
    // prefer what the traveller asked for, keep the rest as fillers
    const wants = new Set(input.preferences.map((p) => p.toUpperCase()));
    const sights: PlanSight[] = [...attractions]
      .sort((a, b) => Number(wants.has(b.type)) - Number(wants.has(a.type)))
      .map((a) => ({ id: a.id, name: L(a.name), entryFee: a.entryFee, lat: a.lat, lng: a.lng }));

    const itinerary = buildItinerary({
      startDate: startYmd,
      days,
      travellers: t,
      start: hotelRow ? { lat: hotelRow.lat, lng: hotelRow.lng } : { lat: destination.lat, lng: destination.lng },
      sights,
      foods: foods.map((f) => {
        const spot = (f.spots as { name: string; address: string }[])[0];
        return { id: f.id, name: L(f.name), where: spot ? `${spot.name}, ${spot.address}` : undefined };
      }),
      destination: L(destination.name),
      destinationSlug: destination.slug,
      outbound: out ? { arrivalTime: dhakaTime(out.arrivalAt), label: busLabel(out) } : null,
      inbound: back ? { departureTime: dhakaTime(back.departureAt), label: busLabel(back) } : null,
      hotel: hotelRow && stay ? { name: stay.name, slug: stay.slug, checkIn: hotelRow.checkInTime, checkOut: hotelRow.checkOutTime } : null,
    });

    const sightsCost = itinerary.flatMap((d) => d.items).reduce((s, i) => s + i.cost, 0);
    const breakdown = budgetSplit({
      budget: input.budget,
      transport: (out?.total ?? 0) + (back?.total ?? 0),
      stay: stay?.stayCost ?? 0,
      food: PLANNER.FOOD_PER_PERSON_DAY * t * days,
      activities: sightsCost + PLANNER.LOCAL_TRANSPORT_PER_DAY * days,
    });

    return {
      origin: { id: origin.id, slug: origin.slug, name: L(origin.name) },
      destination: { id: destination.id, slug: destination.slug, name: L(destination.name), districtId: destination.districtId, coverImage: destination.coverImage },
      startDate: startYmd,
      endDate: endYmd,
      nights,
      days,
      travellers: t,
      outbound,
      inbound,
      hotels: hotelOptions,
      selection: { outboundTripId: out?.tripId ?? null, returnTripId: back?.tripId ?? null, roomId: stay?.roomId ?? null, roomUnits: stay?.units ?? 1 },
      breakdown,
      itinerary,
    };
  },

  async create(input: CreatePlanInput, user: AuthUser) {
    const s = await TourPlanService.suggest(input);
    const plan = await prisma.tourPlan.create({
      data: {
        userId: user.id,
        title: input.title ?? `${s.destination.name.en} · ${s.nights + 1} days`,
        originDistrictId: s.origin.id,
        destinationId: s.destination.id,
        startDate: toDateOnly(s.startDate),
        endDate: toDateOnly(s.endDate),
        travellers: s.travellers,
        budget: input.budget,
        preferences: input.preferences,
        outboundTripId: s.selection.outboundTripId,
        returnTripId: s.selection.returnTripId,
        roomId: s.selection.roomId,
        roomUnits: s.selection.roomUnits,
        itinerary: s.itinerary as unknown as Prisma.InputJsonValue,
        breakdown: s.breakdown as unknown as Prisma.InputJsonValue,
        estimatedTotal: s.breakdown.total,
      },
      include,
    });
    await TravelMapService.raise(user.id, s.destination.districtId, 'PLANNED');
    NotificationService.notify(user.id, {
      type: 'PLAN',
      title: { en: 'Trip plan saved', bn: 'ট্রিপ প্ল্যান সেভ হয়েছে' },
      body: { en: `${plan.title}. Book the bus and hotel when you are ready`, bn: `${plan.title}। প্রস্তুত হলে বাস ও হোটেল বুক করুন` },
      href: `/trips/${plan.id}`,
    });
    return plan;
  },

  listMy: (query: ListQuery, user: AuthUser) => crud.list(query, user, { userId: user.id }, true),

  /** Plan with the chosen bus trips, room and every booking already linked to it. */
  async getOne(id: string, user?: AuthUser) {
    const plan = (await crud.getOne(id, user)) as unknown as TourPlan;
    const tripInclude = { bus: { select: { type: true, busNumber: true, operator: { select: { name: true } } } }, fromDistrict: { select: { name: true, slug: true } }, toDistrict: { select: { name: true, slug: true } } };
    const [full, outboundTrip, returnTrip, room, busTickets, hotelBookings] = await Promise.all([
      prisma.tourPlan.findUniqueOrThrow({ where: { id }, include }),
      plan.outboundTripId ? prisma.busTrip.findUnique({ where: { id: plan.outboundTripId }, include: tripInclude }) : null,
      plan.returnTripId ? prisma.busTrip.findUnique({ where: { id: plan.returnTripId }, include: tripInclude }) : null,
      plan.roomId ? prisma.room.findUnique({ where: { id: plan.roomId }, include: { hotel: { select: { id: true, name: true, slug: true, images: true, address: true } } } }) : null,
      prisma.busTicket.findMany({ where: { tourPlanId: id, deletedAt: null }, include: { trip: { include: tripInclude } }, orderBy: { createdAt: 'asc' } }),
      prisma.hotelBooking.findMany({ where: { tourPlanId: id, deletedAt: null }, include: { hotel: { select: { name: true, slug: true } }, room: { select: { title: true } } }, orderBy: { createdAt: 'asc' } }),
    ]);
    return { ...full, outboundTrip, returnTrip, room, busTickets, hotelBookings };
  },

  async update(id: string, data: { title: string }, user?: AuthUser) {
    return crud.update(id, { title: data.title }, user);
  },

  /** Booking services call this so a ticket or room joins the plan and the plan becomes BOOKED. */
  async assertOpenPlan(planId: string, user: AuthUser) {
    const plan = await prisma.tourPlan.findFirst({ where: { id: planId, deletedAt: null } });
    if (!plan || plan.userId !== user.id) throw new AppError(404, 'Trip plan not found', 'NOT_FOUND');
    if (!(OPEN_STATUSES as readonly string[]).includes(plan.status)) throw new AppError(422, `This plan is ${plan.status.toLowerCase()}`, 'PLAN_CLOSED');
    return plan;
  },

  async markBooked(planId: string) {
    await prisma.tourPlan.updateMany({ where: { id: planId, status: 'DRAFT' }, data: { status: 'BOOKED' } });
  },

  async complete(id: string, user: AuthUser) {
    const plan = await prisma.tourPlan.findFirst({ where: { id, deletedAt: null }, include: { destination: { select: { districtId: true, name: true, slug: true } } } });
    if (!plan || (plan.userId !== user.id && !isAdmin(user))) throw new AppError(404, 'Trip plan not found', 'NOT_FOUND');
    if (!(OPEN_STATUSES as readonly string[]).includes(plan.status)) throw new AppError(422, `This plan is already ${plan.status.toLowerCase()}`, 'PLAN_CLOSED');
    if (plan.startDate > dhakaToday()) throw new AppError(422, 'You can complete a trip once it has started', 'TRIP_NOT_STARTED');
    const done = await prisma.tourPlan.update({ where: { id }, data: { status: 'COMPLETED', completedAt: new Date() }, include });
    await TravelMapService.raise(plan.userId, plan.destination.districtId, 'VISITED');
    NotificationService.notify(plan.userId, {
      type: 'PLAN',
      title: { en: 'Welcome back!', bn: 'ফিরে আসায় স্বাগতম!' },
      body: { en: `${L(plan.destination.name).en} is now on your map. Share a review of the places you tried`, bn: `${L(plan.destination.name).bn} এখন আপনার ম্যাপে। ঘুরে আসা জায়গার রিভিউ দিন` },
      href: `/destinations/${plan.destination.slug}`,
    });
    return done;
  },

  async cancel(id: string, user: AuthUser) {
    const plan = await prisma.tourPlan.findFirst({ where: { id, deletedAt: null } });
    if (!plan || (plan.userId !== user.id && !isAdmin(user))) throw new AppError(404, 'Trip plan not found', 'NOT_FOUND');
    if (!(OPEN_STATUSES as readonly string[]).includes(plan.status)) throw new AppError(422, `This plan is already ${plan.status.toLowerCase()}`, 'PLAN_CLOSED');
    return prisma.tourPlan.update({ where: { id }, data: { status: 'CANCELLED' }, include });
  },
};
