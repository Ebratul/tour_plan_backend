import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { Prisma, PrismaClient, type Role } from '@prisma/client';
import { DISTRICTS } from './data/districts';
import { GUIDE } from './data/guide';
import IMAGES from './data/images.json';

const prisma = new PrismaClient();

const L = (en: string, bn: string) => ({ en, bn });
const IMG = {
  coxBeach: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/92/Cox%27s_Bazar_sea_beach_01.jpg/1280px-Cox%27s_Bazar_sea_beach_01.jpg',
  coxBeach2: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/92/Cox%27s_Bazar_sea_beach_01.jpg/1280px-Cox%27s_Bazar_sea_beach_01.jpg',
  seaView: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/81/Sea_Beach_View.jpg/1280px-Sea_Beach_View.jpg',
  hilsaCurry: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3f/Hilsa_curry_with_aubergine_and_pumpkin.jpg/1280px-Hilsa_curry_with_aubergine_and_pumpkin.jpg',
  hilsaVapa: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/45/Hilsa_vapa.jpg/1280px-Hilsa_vapa.jpg',
  shutki: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/Shutki_mach%28dried_fish%29-_Dried_Hilsa_fishes_and_dried_shrimps%28left_to_right%29%2C_Siliguri%2C_West_Bengal_DSC_1012.jpg/1280px-Shutki_mach%28dried_fish%29-_Dried_Hilsa_fishes_and_dried_shrimps%28left_to_right%29%2C_Siliguri%2C_West_Bengal_DSC_1012.jpg',
  breakfast: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/17/Bangladeshi_breakfast.jpg/1280px-Bangladeshi_breakfast.jpg',
  puri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/54/Bangladeshi_Cuisine_Puri.jpg/1280px-Bangladeshi_Cuisine_Puri.jpg',
  bhuri: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c9/Gorur_Vuri_Bhaja.jpg/1280px-Gorur_Vuri_Bhaja.jpg',
};

const todayDhaka = () => new Date(`${new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka' }).format(new Date())}T00:00:00.000Z`);

const upsertUser = async (email: string, name: string, role: Role, password: string, phone?: string) =>
  prisma.user.upsert({
    where: { email },
    update: {},
    create: { email, name, role, phone, passwordHash: await bcrypt.hash(password, 12) },
  });

async function main() {
  // ---------- districts
  for (const [slug, en, bn, division, lat, lng] of DISTRICTS) {
    await prisma.district.upsert({ where: { slug }, update: { name: L(en, bn), division, lat, lng }, create: { slug, name: L(en, bn), division, lat, lng } });
  }
  const d = Object.fromEntries((await prisma.district.findMany()).map((x) => [x.slug, x.id]));
  console.log(`districts: ${DISTRICTS.length}`);

  // ---------- users
  const admin = await upsertUser(process.env.ADMIN_EMAIL ?? 'admin@tourplan.bd', 'Site Admin', 'ADMIN', process.env.ADMIN_PASSWORD ?? 'Admin@12345');
  await upsertUser('tourist@tourplan.bd', 'Nusrat Jahan', 'TOURIST', 'Tourist@123', '01711000001');
  const hotelier = await upsertUser('hotel@tourplan.bd', 'Kamal Uddin', 'HOTEL_MANAGER', 'Vendor@123', '01711000002');
  const chef = await upsertUser('restaurant@tourplan.bd', 'Tanvir Hasan', 'RESTAURANT_OWNER', 'Vendor@123', '01711000003');
  const cook = await upsertUser('homecook@tourplan.bd', 'Ayesha Begum', 'HOME_COOK', 'Vendor@123', '01711000004');
  const busOwner = await upsertUser('bus@tourplan.bd', 'Rafiq Ahmed', 'BUS_OPERATOR', 'Vendor@123', '01711000005');
  const shopOwner = await upsertUser('shop@tourplan.bd', 'Mitu Akter', 'SHOP_OWNER', 'Vendor@123', '01711000006');
  console.log(`admin: ${admin.email}`);

  const seeded = (await prisma.destination.count()) > 0;
  if (!seeded) await seedContent({ hotelier: hotelier.id, chef: chef.id, cook: cook.id, busOwner: busOwner.id }, d);
  await seedShops(shopOwner.id);
  await seedGuide(hotelier.id, busOwner.id, d);
  await tagDestinations();
  await seedForum();
  await seedStories();
  await fillImages();
  await refreshDemo();
}

/**
 * Fills empty photo fields from prisma/data/images.json (Wikimedia Commons / Wikipedia photos).
 * Only empty fields are touched, so uploads by admins and vendors are never replaced. Safe to rerun.
 * Places without a good match fall back to their destination's cover photo.
 */
async function fillImages() {
  const en = (v: unknown) => (typeof v === 'string' ? v : (v as { en?: string } | null)?.en ?? '');
  const img = IMAGES as unknown as {
    destinations: Record<string, string>; attractions: Record<string, string>; foods: Record<string, string>;
    menuItems: Record<string, string>; dishes: Record<string, string>; restaurants: Record<string, string[]>;
    homeKitchens: Record<string, string[]>; shops: Record<string, string[]>; products: Record<string, string[]>; roomPool: string[];
  };
  const noImage = { OR: [{ image: null }, { image: '' }] };
  let n = 0;
  for (const [slug, url] of Object.entries(img.destinations)) {
    n += (await prisma.destination.updateMany({ where: { slug, OR: [{ coverImage: null }, { coverImage: '' }] }, data: { coverImage: url } })).count;
  }
  const covers = new Map((await prisma.destination.findMany({ select: { id: true, coverImage: true } })).map((d) => [d.id, d.coverImage]));

  for (const a of await prisma.attraction.findMany({ where: { deletedAt: null, ...noImage }, select: { id: true, name: true, destinationId: true } })) {
    const url = img.attractions[en(a.name)] ?? covers.get(a.destinationId);
    if (url) { await prisma.attraction.update({ where: { id: a.id }, data: { image: url } }); n++; }
  }
  for (const f of await prisma.famousFood.findMany({ where: { deletedAt: null, ...noImage }, select: { id: true, name: true } })) {
    const url = img.foods[en(f.name)];
    if (url) { await prisma.famousFood.update({ where: { id: f.id }, data: { image: url } }); n++; }
  }
  for (const m of await prisma.menuItem.findMany({ where: { deletedAt: null, ...noImage }, select: { id: true, name: true } })) {
    const url = img.menuItems[en(m.name)];
    if (url) { await prisma.menuItem.update({ where: { id: m.id }, data: { image: url } }); n++; }
  }
  for (const d of await prisma.dish.findMany({ where: { deletedAt: null, ...noImage }, select: { id: true, name: true } })) {
    const url = img.dishes[en(d.name)];
    if (url) { await prisma.dish.update({ where: { id: d.id }, data: { image: url } }); n++; }
  }
  const lists = [
    ['restaurant', img.restaurants], ['homeKitchen', img.homeKitchens], ['shop', img.shops], ['product', img.products],
  ] as const;
  for (const [model, map] of lists) {
    const delegate = prisma[model] as unknown as {
      findMany(a: unknown): Promise<{ id: string; name: unknown }[]>; update(a: unknown): Promise<unknown>;
    };
    for (const r of await delegate.findMany({ where: { deletedAt: null, images: { isEmpty: true } }, select: { id: true, name: true } })) {
      const urls = map[en(r.name)];
      if (urls?.length) { await delegate.update({ where: { id: r.id }, data: { images: urls } }); n++; }
    }
  }
  // Demo hotels: photos of the place they are in (cover + attractions), never of another real hotel.
  for (const h of await prisma.hotel.findMany({ where: { deletedAt: null, images: { isEmpty: true } }, select: { id: true, destinationId: true } })) {
    const nearby = await prisma.attraction.findMany({ where: { destinationId: h.destinationId, deletedAt: null, image: { not: null } }, select: { image: true }, take: 2, orderBy: { createdAt: 'asc' } });
    const urls = [covers.get(h.destinationId), ...nearby.map((x) => x.image)].filter((u): u is string => !!u);
    if (urls.length) { await prisma.hotel.update({ where: { id: h.id }, data: { images: [...new Set(urls)] } }); n++; }
  }
  // Rooms: generic bedroom photos, rotated so neighbouring rooms differ.
  const pool = img.roomPool;
  const rooms = await prisma.room.findMany({ where: { deletedAt: null, images: { isEmpty: true } }, select: { id: true }, orderBy: { createdAt: 'asc' } });
  for (const [i, r] of rooms.entries()) {
    if (!pool.length) break;
    await prisma.room.update({ where: { id: r.id }, data: { images: [pool[i % pool.length]!, pool[(i + 1) % pool.length]!] } });
    n++;
  }
  console.log(`images filled: ${n}`);
}

/** Demo travel stories (forum kind STORY) for the home page. Runs once. */
async function seedStories() {
  if ((await prisma.forumTopic.count({ where: { kind: 'STORY' } })) > 0) return;
  const by = Object.fromEntries((await prisma.user.findMany({ where: { email: { in: ['tourist@tourplan.bd', 'arif@tourplan.bd', 'sadia@tourplan.bd'] } }, select: { id: true, email: true } })).map((u) => [u.email, u.id]));
  const dest = Object.fromEntries((await prisma.destination.findMany({ select: { id: true, slug: true } })).map((x) => [x.slug, x.id]));
  const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000);
  const stories = [
    { email: 'sadia@tourplan.bd', slug: 'sundarbans', ago: 3, title: 'Three days on a boat in the Sundarbans', body: 'We left Khulna at night and woke up inside the mangroves. Spotted deer at Kotka every morning, heard a tiger call once near Kochikhali, and ate fresh crab curry on deck.\n\nTip: book a launch with a forest guide and carry a power bank, there is no charging after the first day.' },
    { email: 'arif@tourplan.bd', slug: 'bandarban', ago: 9, title: 'Nilgiri sunrise above the clouds', body: 'Took the chander gari from Bandarban town at 4 am. By the time we reached Nilgiri the valley was a sea of clouds and the sun came up behind Chimbuk.\n\nWear a jacket even in March, it is cold up there before eight.' },
    { email: 'tourist@tourplan.bd', slug: 'kuakata', ago: 16, title: 'Sunrise and sunset on the same beach at Kuakata', body: 'Kuakata is one of the few beaches where you can watch both. We rented a motorbike to Gangamati for sunrise, spent the afternoon at the Rakhine market, and watched sunset from Lebur Char.\n\nThe night bus from Dhaka now crosses the Padma Bridge, so it takes about seven hours.' },
  ];
  for (const st of stories) {
    if (!by[st.email]) continue;
    await prisma.forumTopic.create({ data: { userId: by[st.email]!, kind: 'STORY', title: st.title, body: st.body, destinationId: dest[st.slug] ?? null, createdAt: daysAgo(st.ago), lastPostAt: daysAgo(st.ago) } });
  }
  console.log(`stories: ${stories.length}`);
}

/** A few demo forum topics so the community page has something to read. Runs once. */
async function seedForum() {
  if ((await prisma.forumTopic.count()) > 0) return;
  const tourist = await prisma.user.findUniqueOrThrow({ where: { email: 'tourist@tourplan.bd' } });
  const arif = await upsertUser('arif@tourplan.bd', 'Arif Hossain', 'TOURIST', 'Tourist@123', '01711000007');
  const sadia = await upsertUser('sadia@tourplan.bd', 'Sadia Islam', 'TOURIST', 'Tourist@123', '01711000008');
  const dest = Object.fromEntries((await prisma.destination.findMany({ select: { id: true, slug: true } })).map((x) => [x.slug, x.id]));
  const day = (n: number) => {
    const t = new Date();
    return new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate() + n));
  };
  const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000);

  type Seed = {
    by: string; kind: 'QUESTION' | 'TRIP'; title: string; body: string; slug?: string;
    start?: number; end?: number; spots?: number; budget?: number; pinned?: boolean;
    replies?: [string, string][]; members?: string[]; ago: number;
  };
  const topics: Seed[] = [
    { by: tourist.id, kind: 'TRIP', slug: 'sajek-valley', title: 'Sajek trip from Dhaka, 3 days, looking for 4 more', body: 'Planning a budget trip to Sajek by night bus. We will share a jeep from Khagrachari and stay in a cottage at Ruilui. Students and working people welcome.', start: 12, end: 14, spots: 4, budget: 6500, members: [arif.id], replies: [[arif.id, 'Count me in. Can we also see Alutila cave on the way back?'], [tourist.id, 'Yes, it is on the route. Added to the plan.']], ago: 2 },
    { by: sadia.id, kind: 'TRIP', slug: 'sreemangal', title: 'Weekend in Sreemangal tea gardens', body: 'Friday morning train from Dhaka, back Saturday night. Lawachara forest walk, seven-layer tea and Madhabpur lake. Sharing a resort room.', start: 5, end: 6, spots: 3, budget: 4500, replies: [[tourist.id, 'Which resort are you thinking of?']], ago: 5 },
    { by: arif.id, kind: 'QUESTION', slug: 'coxs-bazar', title: 'Best time to visit Saint Martin\'s Island?', body: 'Ships run only in winter, right? Which month is calm and not too crowded? Is one night on the island enough?', replies: [[sadia.id, 'November to February. Go on a weekday, weekends are packed.'], [tourist.id, 'One night is enough for the island; add Chera Dwip by van in the morning.']], ago: 8, pinned: true },
    { by: tourist.id, kind: 'QUESTION', slug: 'sylhet', title: 'Ratargul swamp forest in dry season?', body: 'Is it worth going in March, or is there no water then? Any other place near Sylhet city you would suggest instead?', replies: [[arif.id, 'Water is low after January. Go to Jaflong or Bholaganj Sada Pathor instead.']], ago: 20 },
    { by: sadia.id, kind: 'QUESTION', title: 'Safe for a solo female traveller in Bandarban?', body: 'I want to go to Nilgiri and Boga Lake alone. Is it safe, and do I need a guide or permission?', ago: 30 },
  ];

  for (const t of topics) {
    const created = await prisma.forumTopic.create({
      data: {
        userId: t.by, kind: t.kind, title: t.title, body: t.body,
        destinationId: t.slug ? dest[t.slug] ?? null : null,
        startDate: t.start != null ? day(t.start) : null, endDate: t.end != null ? day(t.end) : null,
        spots: t.spots ?? null, budgetPerPerson: t.budget ?? null, isPinned: !!t.pinned,
        createdAt: hoursAgo(t.ago), lastPostAt: hoursAgo(t.ago - (t.replies?.length ?? 0) * 0.5),
        replyCount: t.replies?.length ?? 0, memberCount: t.members?.length ?? 0,
      },
    });
    for (const [i, [userId, body]] of (t.replies ?? []).entries()) {
      await prisma.forumReply.create({ data: { topicId: created.id, userId, body, createdAt: hoursAgo(t.ago - (i + 1) * 0.5) } });
    }
    for (const userId of t.members ?? []) await prisma.forumMember.create({ data: { topicId: created.id, userId } });
  }
  console.log(`forum: ${topics.length} topics`);
}

/**
 * Keeps the demo usable on later days: rolls today's menu and home dishes forward
 * and tops up bus trips so the next 10 days always have departures. Safe to rerun.
 */
async function refreshDemo() {
  const today = todayDhaka();
  const DAY = 86_400_000;

  const menu = await prisma.menuItem.updateMany({ where: { deletedAt: null, todayDate: { not: null, lt: today } }, data: { todayDate: today, todayPortions: 40 } });

  let dishes = 0;
  for (const kitchen of await prisma.homeKitchen.findMany({ where: { deletedAt: null }, select: { id: true } })) {
    if (await prisma.dish.count({ where: { kitchenId: kitchen.id, date: today, deletedAt: null } })) continue;
    const last = await prisma.dish.findFirst({ where: { kitchenId: kitchen.id, deletedAt: null }, orderBy: { date: 'desc' }, select: { date: true } });
    if (!last) continue;
    const rows = await prisma.dish.findMany({ where: { kitchenId: kitchen.id, date: last.date, deletedAt: null } });
    await prisma.dish.createMany({ data: rows.map(({ ownerId, kitchenId, name, mealType, price, image, maxPortions }) => ({ ownerId, kitchenId, name: name as Prisma.InputJsonValue, mealType, price, image, maxPortions, date: today })) });
    dishes += rows.length;
  }

  let trips = 0;
  const horizon = new Date(today.getTime() + 10 * DAY);
  for (const bus of await prisma.bus.findMany({ where: { deletedAt: null }, select: { id: true } })) {
    const latest = await prisma.busTrip.findFirst({ where: { busId: bus.id, deletedAt: null }, orderBy: { departureAt: 'desc' }, select: { departureAt: true } });
    if (!latest || latest.departureAt >= horizon) continue;
    const template = await prisma.busTrip.findMany({ where: { busId: bus.id, deletedAt: null, departureAt: { gt: new Date(latest.departureAt.getTime() - 2 * DAY) } } });
    // the template covers the bus's last two days, so shifting it by whole 2-day steps tiles the calendar
    const data = [];
    for (let shift = 2; ; shift += 2) {
      const batch = template.map((t) => ({ ...t, departureAt: new Date(t.departureAt.getTime() + shift * DAY), arrivalAt: new Date(t.arrivalAt.getTime() + shift * DAY) }));
      if (batch.every((t) => t.departureAt >= horizon)) break;
      for (const { ownerId, busId, fromDistrictId, toDistrictId, departureAt, arrivalAt, fare, boardingPoint, droppingPoint } of batch) {
        if (departureAt > new Date() && departureAt < horizon) data.push({ ownerId, busId, fromDistrictId, toDistrictId, departureAt, arrivalAt, fare, boardingPoint, droppingPoint });
      }
    }
    if (data.length) trips += (await prisma.busTrip.createMany({ data })).count;
  }
  console.log(`demo refreshed: menu ${menu.count}, dishes ${dishes}, trips ${trips}`);
}

const km = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) => {
  const r = (x: number) => (x * Math.PI) / 180;
  const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
};

/**
 * Travel guide for all of Bangladesh (prisma/data/guide.ts). Adds missing destinations,
 * sights and foods, two demo stays where a place has none, and buses from Dhaka so the
 * planner works everywhere. Never overwrites what an admin has edited. Safe to rerun.
 */
async function seedGuide(hotelierId: string, busOwnerId: string, d: Record<string, string>) {
  let places = 0, sights = 0, foods = 0, hotels = 0;
  for (const g of GUIDE) {
    const districtId = d[g.district];
    if (!districtId) throw new Error(`Unknown district ${g.district} for ${g.slug}`);
    let dest = await prisma.destination.findUnique({ where: { slug: g.slug } });
    if (!dest) {
      dest = await prisma.destination.create({
        data: { slug: g.slug, districtId, name: L(...g.name), summary: L(...g.summary), description: L(...g.description), bestTime: L(...g.bestTime), lat: g.lat, lng: g.lng, avgBudgetPerDay: g.budget, isFeatured: g.featured ?? false, coverImage: g.cover, gallery: g.cover ? [g.cover] : [] },
      });
      places++;
    } else if (!dest.coverImage && g.cover) {
      await prisma.destination.update({ where: { id: dest.id }, data: { coverImage: g.cover, gallery: dest.gallery.length ? dest.gallery : [g.cover] } });
    }

    const haveSights = new Set((await prisma.attraction.findMany({ where: { destinationId: dest.id }, select: { name: true } })).map((a) => (a.name as { en: string }).en.toLowerCase()));
    for (const [name, desc, type, entryFee, lat, lng] of g.sights) {
      if (haveSights.has(name[0].toLowerCase())) continue;
      await prisma.attraction.create({ data: { destinationId: dest.id, name: L(...name), description: L(...desc), type, entryFee, lat, lng } });
      sights++;
    }
    const haveFoods = new Set((await prisma.famousFood.findMany({ where: { destinationId: dest.id }, select: { name: true } })).map((f) => (f.name as { en: string }).en.toLowerCase()));
    for (const [name, desc, priceRange, spots] of g.foods) {
      if (haveFoods.has(name[0].toLowerCase())) continue;
      await prisma.famousFood.create({ data: { destinationId: dest.id, name: L(...name), description: L(...desc), priceRange, spots: spots.map(([n, address]) => ({ name: n, address })) } });
      foods++;
    }

    if (!(await prisma.hotel.count({ where: { destinationId: dest.id } }))) {
      const budget = Math.max(1200, Math.round((g.budget * 0.4) / 100) * 100);
      const better = Math.round((g.budget * 1.1) / 100) * 100;
      const stays = [
        { en: `${g.name[0]} Guest House`, bn: `${g.name[1]} গেস্ট হাউস`, star: 2, amen: ['Wi-Fi', 'Hot water', 'Parking'], rooms: [['Double Room', 'ডাবল রুম', 'DOUBLE', 2, budget, 8], ['Family Room', 'ফ্যামিলি রুম', 'FAMILY', 4, Math.round((budget * 1.7) / 100) * 100, 3]] as const },
        { en: `${g.name[0]} Comfort Resort`, bn: `${g.name[1]} কমফোর্ট রিসোর্ট`, star: 3, amen: ['Wi-Fi', 'Breakfast', 'AC', 'Restaurant'], rooms: [['Deluxe Room', 'ডিলাক্স রুম', 'DELUXE', 2, better, 6], ['Suite', 'স্যুট', 'SUITE', 3, Math.round((better * 1.6) / 100) * 100, 2]] as const },
      ];
      for (const [i, h] of stays.entries()) {
        await prisma.hotel.create({
          data: {
            ownerId: hotelierId, destinationId: dest.id, name: L(h.en, h.bn), slug: `${g.slug}-${i ? 'comfort-resort' : 'guest-house'}`,
            address: g.name[0], lat: g.lat + (i ? 0.004 : -0.003), lng: g.lng + (i ? -0.004 : 0.003), starRating: h.star, amenities: h.amen, images: [], status: 'APPROVED', phone: '01711000002',
            description: L(`A ${h.star} star stay near the main sights of ${g.name[0]}.`, `${g.name[1]}-এর প্রধান দর্শনীয় স্থানের কাছে ${h.star} তারকা মানের থাকার জায়গা।`),
            rooms: { create: h.rooms.map(([en, bn, type, capacity, pricePerNight, totalUnits]) => ({ ownerId: hotelierId, title: L(en, bn), type, capacity, pricePerNight, totalUnits, bedCount: capacity > 2 ? 2 : 1, amenities: h.amen.slice(0, 3) })) },
          },
        });
        hotels++;
      }
    }
  }

  // ---------- buses from Dhaka (and Chattogram to Dhaka) to every guide district not served yet
  const coords = Object.fromEntries((await prisma.district.findMany({ select: { slug: true, lat: true, lng: true } })).map((x) => [x.slug, x]));
  const pairs: [string, string][] = [['chattogram', 'dhaka'], ['dhaka', 'chattogram']];
  for (const g of GUIDE) if (g.district !== 'dhaka') pairs.push(['dhaka', g.district], [g.district, 'dhaka']);
  const missing: [string, string][] = [];
  for (const [from, to] of pairs) {
    if (missing.some(([a, b]) => a === from && b === to)) continue;
    if (!(await prisma.busTrip.count({ where: { fromDistrictId: d[from]!, toDistrictId: d[to]!, deletedAt: null } }))) missing.push([from, to]);
  }
  let trips = 0;
  if (missing.length) {
    const operator = await prisma.busOperator.upsert({
      where: { slug: 'nodi-express' }, update: {},
      create: { ownerId: busOwnerId, name: 'Nodi Express', slug: 'nodi-express', counterAddress: 'Gabtoli, Dhaka', phone: '01711000007', status: 'APPROVED' },
    });
    const today = todayDhaka();
    for (const [busNumber, type] of [['DHA-15-2201', 'AC'], ['DHA-15-2202', 'NON_AC']] as const) {
      const bus = (await prisma.bus.findFirst({ where: { busNumber } })) ?? (await prisma.bus.create({ data: { ownerId: busOwnerId, operatorId: operator.id, busNumber, type, rows: 10, seatsPerRow: 4 } }));
      const data = [];
      for (let day = 0; day < 10; day++) {
        for (const [from, to] of missing) {
          const road = km(coords[from]!, coords[to]!) * 1.35;
          const minutes = Math.max(90, Math.round((road / 42) * 60 / 15) * 15);
          const hour = [8, 22][(day + (type === 'AC' ? 0 : 1)) % 2]!;
          const departureAt = new Date(`${new Date(today.getTime() + day * 86_400_000).toISOString().slice(0, 10)}T${String(hour).padStart(2, '0')}:${type === 'AC' ? '00' : '30'}:00+06:00`);
          if (departureAt <= new Date()) continue;
          const fare = Math.max(300, Math.round((road * 2.2 * (type === 'AC' ? 1.6 : 1)) / 10) * 10);
          const name = (s: string) => DISTRICTS.find((x) => x[0] === s)![1];
          data.push({ ownerId: busOwnerId, busId: bus.id, fromDistrictId: d[from]!, toDistrictId: d[to]!, departureAt, arrivalAt: new Date(departureAt.getTime() + minutes * 60_000), fare, boardingPoint: `${name(from)} Bus Terminal`, droppingPoint: `${name(to)} Bus Terminal` });
        }
      }
      trips += (await prisma.busTrip.createMany({ data })).count;
    }
  }
  console.log(`guide: ${places} new places, ${sights} sights, ${foods} foods, ${hotels} stays, ${missing.length} new bus routes (${trips} trips)`);
}

/** Shops are seeded on their own so older databases get them too. */
async function seedShops(ownerId: string) {
  if (await prisma.shop.count()) return;
  const cox = await prisma.destination.findUnique({ where: { slug: 'coxs-bazar' } });
  if (!cox) return;
  const shops = [
    {
      slug: 'burmese-market-crafts', name: L('Burmese Market Crafts', 'বার্মিজ মার্কেট ক্রাফটস'), category: 'Handicraft',
      description: L('Rakhine handloom, wooden crafts and shell souvenirs from the Burmese Market.', 'বার্মিজ মার্কেটের রাখাইন তাঁত, কাঠের কারুকাজ আর ঝিনুকের স্যুভেনির।'),
      address: 'Burmese Market, Cox\'s Bazar', lat: 21.4419, lng: 91.9763,
      products: [
        ['Rakhine handloom shawl', 'রাখাইন তাঁতের শাল', 'Clothing', 1200, 15],
        ['Shell wind chime', 'ঝিনুকের উইন্ড চাইম', 'Souvenir', 350, 40],
        ['Wooden boat model', 'কাঠের নৌকার মডেল', 'Souvenir', 650, 12],
        ['Burmese pickle (tamarind)', 'বার্মিজ আচার (তেঁতুল)', 'Food', 180, 60],
      ],
    },
    {
      slug: 'kolatoli-dry-fish-house', name: L('Kolatoli Dry Fish House', 'কলাতলী শুঁটকি ঘর'), category: 'Dry fish',
      description: L('Clean, vacuum packed dry fish from Nazirartek, ready to carry home on the bus.', 'নাজিরারটেকের পরিষ্কার, ভ্যাকুয়াম প্যাক শুঁটকি, বাসে বাড়ি নেওয়ার উপযোগী।'),
      address: 'Kolatoli Road, Cox\'s Bazar', lat: 21.4185, lng: 92.0102,
      products: [
        ['Loitta shutki 500 g', 'লইট্টা শুঁটকি ৫০০ গ্রাম', 'Dry fish', 450, 30],
        ['Chhuri shutki 500 g', 'ছুরি শুঁটকি ৫০০ গ্রাম', 'Dry fish', 600, 25],
        ['Dried shrimp 250 g', 'চিংড়ি শুঁটকি ২৫০ গ্রাম', 'Dry fish', 520, 20],
        ['Shutki bhorta mix', 'শুঁটকি ভর্তা মিক্স', 'Food', 220, 0],
      ],
    },
  ] as const;
  for (const s of shops) {
    await prisma.shop.create({
      data: {
        ownerId, destinationId: cox.id, slug: s.slug, name: s.name, description: s.description, category: s.category, address: s.address, lat: s.lat, lng: s.lng,
        phone: '01711000006', status: 'APPROVED', avgRating: 4.5, images: s.slug.includes('dry') ? [IMG.shutki] : [],
        products: { create: s.products.map(([en, bn, category, price, stock]) => ({ ownerId, name: L(en, bn), description: L(en, bn), category, price, stock, images: en.includes('shutki') || en.includes('shrimp') ? [IMG.shutki] : [] })) },
      },
    });
  }
  console.log('shops seeded');
}

async function seedContent(owners: { hotelier: string; chef: string; cook: string; busOwner: string }, d: Record<string, string>) {
  const { hotelier, chef, cook, busOwner } = { hotelier: { id: owners.hotelier }, chef: { id: owners.chef }, cook: { id: owners.cook }, busOwner: { id: owners.busOwner } };

  // ---------- destinations
  const dest = async (data: Parameters<typeof prisma.destination.create>[0]['data']) => prisma.destination.create({ data });
  const cox = await dest({
    slug: 'coxs-bazar', districtId: d['coxs-bazar']!, name: L("Cox's Bazar", 'কক্সবাজার'), isFeatured: true, lat: 21.4272, lng: 92.0058, avgBudgetPerDay: 4500,
    coverImage: IMG.coxBeach, gallery: [IMG.coxBeach, IMG.coxBeach2, IMG.seaView],
    summary: L('The longest natural sea beach in the world, 120 km of sand along the Bay of Bengal.', 'বঙ্গোপসাগরের তীরে ১২০ কিমি দীর্ঘ পৃথিবীর দীর্ঘতম প্রাকৃতিক সমুদ্রসৈকত।'),
    description: L(
      "Cox's Bazar is Bangladesh's favourite seaside town. Walk Laboni and Sugandha beach at sunset, ride the Marine Drive to Himchari and Inani, eat fresh seafood in Kolatoli, and visit the Buddhist temples of Ramu.",
      'কক্সবাজার বাংলাদেশের সবচেয়ে জনপ্রিয় সমুদ্রশহর। সূর্যাস্তে লাবণী ও সুগন্ধা সৈকতে হাঁটুন, মেরিন ড্রাইভ ধরে হিমছড়ি ও ইনানী যান, কলাতলীতে তাজা সামুদ্রিক খাবার খান এবং রামুর বৌদ্ধ বিহার ঘুরে দেখুন।',
    ),
    bestTime: L('November to March', 'নভেম্বর থেকে মার্চ'),
  });
  const stMartin = await dest({
    slug: 'saint-martins-island', districtId: d['coxs-bazar']!, name: L("Saint Martin's Island", 'সেন্টমার্টিন দ্বীপ'), isFeatured: true, lat: 20.6237, lng: 92.3234, avgBudgetPerDay: 5000,
    summary: L('The only coral island of Bangladesh, with clear blue water and coconut trees.', 'বাংলাদেশের একমাত্র প্রবাল দ্বীপ, স্বচ্ছ নীল পানি আর নারকেল গাছে ঘেরা।'),
    description: L('Reached by ship from Teknaf. Check the current government travel rules before you plan, since visits are limited in some months.', 'টেকনাফ থেকে জাহাজে যেতে হয়। ভ্রমণের আগে সরকারের সর্বশেষ নিয়ম দেখে নিন, কারণ কিছু মাসে ভ্রমণ সীমিত থাকে।'),
    bestTime: L('December to February', 'ডিসেম্বর থেকে ফেব্রুয়ারি'),
  });
  const bandarban = await dest({
    slug: 'bandarban', districtId: d['bandarban']!, name: L('Bandarban', 'বান্দরবান'), isFeatured: true, lat: 22.1953, lng: 92.2184, avgBudgetPerDay: 3800,
    summary: L('Green hills, clouds you can touch, waterfalls and indigenous villages.', 'সবুজ পাহাড়, হাতের কাছে মেঘ, ঝর্ণা আর আদিবাসী গ্রাম।'),
    description: L('Visit Nilgiri and Nilachol for the views, Boga Lake for the trek and the golden temple near town.', 'দৃশ্যের জন্য নীলগিরি ও নীলাচল, ট্রেকিংয়ের জন্য বগা লেক এবং শহরের কাছে স্বর্ণমন্দির ঘুরে আসুন।'),
    bestTime: L('October to February', 'অক্টোবর থেকে ফেব্রুয়ারি'),
  });
  const sreemangal = await dest({
    slug: 'sreemangal', districtId: d['moulvibazar']!, name: L('Sreemangal', 'শ্রীমঙ্গল'), isFeatured: true, lat: 24.3065, lng: 91.7296, avgBudgetPerDay: 3200,
    summary: L('The tea capital of Bangladesh, with rolling tea gardens and rain forest.', 'বাংলাদেশের চায়ের রাজধানী, ঢেউখেলানো চা বাগান আর রেইন ফরেস্ট।'),
    description: L('Walk the tea estates, try seven layer tea and explore Lawachara National Park.', 'চা বাগানে হাঁটুন, সাত রঙের চা খান এবং লাউয়াছড়া জাতীয় উদ্যান ঘুরে দেখুন।'),
    bestTime: L('June to October for green gardens', 'সবুজ বাগানের জন্য জুন থেকে অক্টোবর'),
  });
  const sylhet = await dest({
    slug: 'sylhet', districtId: d['sylhet']!, name: L('Sylhet', 'সিলেট'), lat: 24.8949, lng: 91.8687, avgBudgetPerDay: 3500,
    summary: L('Clear rivers, swamp forest and stone fields near the hills of Meghalaya.', 'স্বচ্ছ নদী, জলাবন আর মেঘালয়ের পাহাড়ের পাদদেশে পাথরের রাজ্য।'),
    description: L('Ratargul swamp forest, Jaflong and Bholaganj are the most visited spots.', 'রাতারগুল জলাবন, জাফলং ও ভোলাগঞ্জ সবচেয়ে জনপ্রিয় জায়গা।'),
    bestTime: L('June to October', 'জুন থেকে অক্টোবর'),
  });
  const sundarbans = await dest({
    slug: 'sundarbans', districtId: d['khulna']!, name: L('Sundarbans', 'সুন্দরবন'), lat: 22.0, lng: 89.5, avgBudgetPerDay: 6000,
    summary: L('The largest mangrove forest on earth and home of the Royal Bengal tiger.', 'পৃথিবীর সবচেয়ে বড় ম্যানগ্রোভ বন এবং রয়েল বেঙ্গল টাইগারের আবাস।'),
    description: L('Book a guided boat tour from Khulna or Mongla. Trips usually last two to three days.', 'খুলনা বা মংলা থেকে গাইডসহ নৌকা ভ্রমণ বুক করুন। সাধারণত দুই থেকে তিন দিনের ট্রিপ হয়।'),
    bestTime: L('November to February', 'নভেম্বর থেকে ফেব্রুয়ারি'),
  });
  await dest({
    slug: 'rangamati', districtId: d['rangamati']!, name: L('Rangamati', 'রাঙ্গামাটি'), lat: 22.6533, lng: 92.1789, avgBudgetPerDay: 3300,
    summary: L('A town on Kaptai Lake with hanging bridges and boat rides.', 'কাপ্তাই হ্রদের তীরে ঝুলন্ত সেতু আর নৌকা ভ্রমণের শহর।'),
    description: L('Take a boat to Shuvolong waterfall and walk the hanging bridge.', 'নৌকায় শুভলং ঝর্ণা যান এবং ঝুলন্ত সেতুতে হাঁটুন।'),
    bestTime: L('July to November', 'জুলাই থেকে নভেম্বর'),
  });
  await dest({
    slug: 'kuakata', districtId: d['patuakhali']!, name: L('Kuakata', 'কুয়াকাটা'), lat: 21.8167, lng: 90.1214, avgBudgetPerDay: 3000,
    summary: L('A beach where you can watch both sunrise and sunset over the sea.', 'যে সৈকতে সমুদ্রের উপর সূর্যোদয় ও সূর্যাস্ত দুটোই দেখা যায়।'),
    description: L('Visit the Rakhine village, the Buddhist temple and the fishing market.', 'রাখাইন পল্লী, বৌদ্ধ মন্দির ও মাছের বাজার ঘুরে দেখুন।'),
    bestTime: L('October to March', 'অক্টোবর থেকে মার্চ'),
  });

  // ---------- attractions
  const attractions: [string, [string, string], [string, string], string, number, number, number, string?][] = [
    [cox.id, ['Laboni Beach', 'লাবণী সৈকত'], ['The main beach closest to town, busy at sunset.', 'শহরের সবচেয়ে কাছের প্রধান সৈকত, সূর্যাস্তে জমজমাট।'], 'BEACH', 0, 21.4393, 91.9767, IMG.coxBeach],
    [cox.id, ['Sugandha Beach', 'সুগন্ধা সৈকত'], ['Wide beach with beach chairs, horse rides and street food.', 'চেয়ার, ঘোড়ায় চড়া আর স্ট্রিট ফুডে ভরা প্রশস্ত সৈকত।'], 'BEACH', 0, 21.4257, 91.9804, IMG.coxBeach2],
    [cox.id, ['Himchari National Park', 'হিমছড়ি জাতীয় উদ্যান'], ['Hills beside the sea with a small waterfall and a viewpoint.', 'সমুদ্রের পাশে পাহাড়, ছোট ঝর্ণা আর ভিউপয়েন্ট।'], 'HILL', 30, 21.3544, 92.0234],
    [cox.id, ['Inani Beach', 'ইনানী সৈকত'], ['Rocky coral beach 30 km south on the Marine Drive.', 'মেরিন ড্রাইভ ধরে ৩০ কিমি দক্ষিণে পাথুরে প্রবাল সৈকত।'], 'BEACH', 0, 21.2316, 92.0466, IMG.seaView],
    [cox.id, ['Marine Drive', 'মেরিন ড্রাইভ'], ['80 km coastal road between the hills and the sea to Teknaf.', 'পাহাড় আর সমুদ্রের মাঝ দিয়ে টেকনাফ পর্যন্ত ৮০ কিমি উপকূলীয় সড়ক।'], 'VIEWPOINT', 0, 21.31, 92.03],
    [cox.id, ['Ramu Buddhist Temples', 'রামু বৌদ্ধ বিহার'], ['Old monasteries and a large reclining Buddha statue.', 'প্রাচীন বিহার আর বিশাল শায়িত বুদ্ধমূর্তি।'], 'RELIGIOUS', 0, 21.4167, 92.1, '08:00-18:00'],
    [cox.id, ['Burmese Market', 'বার্মিজ মার্কেট'], ['Shops run by Rakhine families selling handmade goods and pickles.', 'রাখাইন পরিবারের হাতে তৈরি পণ্য ও আচারের দোকান।'], 'MARKET', 0, 21.4447, 91.9731],
    [cox.id, ['Moheshkhali Island', 'মহেশখালী দ্বীপ'], ['Hill island with the Adinath temple, reached by speed boat.', 'আদিনাথ মন্দিরসহ পাহাড়ি দ্বীপ, স্পিডবোটে যেতে হয়।'], 'ISLAND', 0, 21.5333, 91.9667],
    [stMartin.id, ['Chera Dwip', 'ছেঁড়া দ্বীপ'], ['Small coral tip at the south end of the island.', 'দ্বীপের দক্ষিণ প্রান্তে ছোট প্রবাল অংশ।'], 'ISLAND', 0, 20.5936, 92.3311],
    [bandarban.id, ['Nilgiri', 'নীলগিরি'], ['Hilltop resort area above the clouds.', 'মেঘের উপরে পাহাড়চূড়া।'], 'HILL', 100, 21.9, 92.35],
    [bandarban.id, ['Nilachol', 'নীলাচল'], ['Viewpoint close to town with sunset over the hills.', 'শহরের কাছে ভিউপয়েন্ট, পাহাড়ের উপর সূর্যাস্ত।'], 'VIEWPOINT', 50, 22.17, 92.21],
    [bandarban.id, ['Boga Lake', 'বগা লেক'], ['A natural lake on a hilltop, reached by trek.', 'পাহাড়চূড়ায় প্রাকৃতিক হ্রদ, ট্রেক করে যেতে হয়।'], 'HILL', 0, 21.98, 92.47],
    [sreemangal.id, ['Lawachara National Park', 'লাউয়াছড়া জাতীয় উদ্যান'], ['Rain forest with hoolock gibbons.', 'উল্লুক বানরসহ রেইন ফরেস্ট।'], 'PARK', 50, 24.32, 91.78],
    [sylhet.id, ['Ratargul Swamp Forest', 'রাতারগুল জলাবন'], ['A freshwater swamp forest explored by boat.', 'নৌকায় ঘুরে দেখার মিঠাপানির জলাবন।'], 'PARK', 0, 25.0, 91.9],
    [sundarbans.id, ['Karamjal', 'করমজল'], ['Wildlife centre with deer and crocodiles.', 'হরিণ ও কুমিরসহ বন্যপ্রাণী কেন্দ্র।'], 'PARK', 150, 22.42, 89.59],
  ];
  for (const [destinationId, name, desc, type, entryFee, lat, lng, extra] of attractions) {
    const isImg = typeof extra === 'string' && extra.startsWith('http');
    await prisma.attraction.create({
      data: { destinationId, name: L(...name), description: L(...desc), type, entryFee, lat, lng, image: isImg ? extra : undefined, openHours: !isImg && extra ? extra : undefined },
    });
  }

  // ---------- famous foods
  const foods: [string, [string, string], [string, string], string, string | undefined, { name: string; address: string }[]][] = [
    [cox.id, ['Rupchanda fry', 'রূপচাঁদা ফ্রাই'], ['Whole pomfret fried crisp, the signature dish of the coast.', 'আস্ত রূপচাঁদা মচমচে ভাজা, উপকূলের সবচেয়ে বিখ্যাত খাবার।'], '350–900 BDT', undefined, [{ name: 'Seafood stalls', address: 'Sugandha Point' }, { name: 'Restaurants of Kolatoli Road', address: 'Kolatoli' }]],
    [cox.id, ['Loitta fry', 'লইট্যা ফ্রাই'], ['Bombay duck fish fried in a spicy batter.', 'মসলাদার ব্যাটারে ভাজা লইট্যা মাছ।'], '150–300 BDT', undefined, [{ name: 'Beach food court', address: 'Laboni Point' }]],
    [cox.id, ['Shutki bhorta', 'শুঁটকি ভর্তা'], ['Mashed dried fish with chilli and onion, eaten with rice.', 'মরিচ আর পেঁয়াজ দিয়ে মাখানো শুঁটকি, ভাতের সাথে খাওয়া হয়।'], '80–200 BDT', IMG.shutki, [{ name: 'Dried fish market', address: 'Nazirartek' }, { name: 'Local hotels', address: 'Bazar Ghata' }]],
    [cox.id, ['Crab and prawn curry', 'কাঁকড়া ও চিংড়ি ভুনা'], ['Fresh crab or tiger prawn cooked in a thick spicy gravy.', 'তাজা কাঁকড়া বা বাগদা চিংড়ি ঘন ঝাল ঝোলে রান্না।'], '400–1200 BDT', undefined, [{ name: 'Seafood restaurants', address: 'Kolatoli' }]],
    [cox.id, ['Rakhine food', 'রাখাইন খাবার'], ['Noodle soups, rice cakes and pickles from Rakhine families.', 'রাখাইন পরিবারের নুডল স্যুপ, পিঠা আর আচার।'], '100–350 BDT', undefined, [{ name: 'Burmese Market area', address: 'Tekpara' }]],
    [cox.id, ['Coconut water', 'ডাবের পানি'], ['Cold green coconuts sold all along the beach.', 'সৈকত জুড়ে বিক্রি হওয়া ঠান্ডা সবুজ ডাব।'], '60–120 BDT', undefined, [{ name: 'Beach vendors', address: 'Every beach point' }]],
    [bandarban.id, ['Bamboo chicken', 'ব্যাম্বু চিকেন'], ['Chicken cooked inside a bamboo pipe over fire.', 'বাঁশের ভেতরে আগুনে রান্না করা মুরগি।'], '300–600 BDT', undefined, [{ name: 'Hill restaurants', address: 'Bandarban town' }]],
    [sreemangal.id, ['Seven layer tea', 'সাত রঙের চা'], ['Tea poured in seven coloured layers.', 'সাতটি রঙের স্তরে ঢালা চা।'], '70–150 BDT', undefined, [{ name: 'Tea cabins', address: 'Ramnagar, Sreemangal' }]],
    [sylhet.id, ['Shatkora beef', 'সাতকরা গরুর মাংস'], ['Beef curry with the bitter citrus shatkora.', 'টক সাতকরা দিয়ে রান্না গরুর মাংস।'], '250–450 BDT', IMG.bhuri, [{ name: 'Local restaurants', address: 'Zindabazar' }]],
    [sundarbans.id, ['Hilsa curry', 'ইলিশ মাছের ঝোল'], ['River hilsa cooked with mustard or vegetables.', 'সরিষা বা সবজি দিয়ে রান্না নদীর ইলিশ।'], '300–700 BDT', IMG.hilsaCurry, [{ name: 'Boat kitchens', address: 'Tour boats from Khulna' }]],
  ];
  for (const [destinationId, name, desc, priceRange, image, spots] of foods) {
    await prisma.famousFood.create({ data: { destinationId, name: L(...name), description: L(...desc), priceRange, image, spots } });
  }

  // ---------- hotels
  const hotels: { name: [string, string]; dest: string; addr: string; lat: number; lng: number; star: number; rating: number; amen: string[]; img?: string[]; rooms: [string, string, string, number, number, number][] }[] = [
    { name: ['Sea Breeze Residency', 'সী ব্রিজ রেসিডেন্সি'], dest: cox.id, addr: 'Kolatoli Road, Cox\'s Bazar', lat: 21.4205, lng: 91.9822, star: 4, rating: 4.6, amen: ['Wi-Fi', 'Sea view', 'Breakfast', 'Pool', 'Parking', 'AC'], img: [IMG.seaView], rooms: [['Deluxe Sea View', 'ডিলাক্স সী ভিউ', 'DELUXE', 2, 7200, 6], ['Family Suite', 'ফ্যামিলি স্যুট', 'FAMILY', 4, 11500, 3], ['Standard Double', 'স্ট্যান্ডার্ড ডাবল', 'DOUBLE', 2, 4800, 10]] },
    { name: ['Laboni Palm Resort', 'লাবণী পাম রিসোর্ট'], dest: cox.id, addr: 'Laboni Point, Cox\'s Bazar', lat: 21.4371, lng: 91.979, star: 3, rating: 4.2, amen: ['Wi-Fi', 'Breakfast', 'AC', 'Beach access'], rooms: [['Twin Room', 'টুইন রুম', 'TWIN', 2, 3500, 8], ['Family Room', 'ফ্যামিলি রুম', 'FAMILY', 4, 5900, 4]] },
    { name: ['Inani Wave Hotel', 'ইনানী ওয়েভ হোটেল'], dest: cox.id, addr: 'Marine Drive, Inani', lat: 21.2351, lng: 92.0449, star: 4, rating: 4.4, amen: ['Sea view', 'Restaurant', 'Pool', 'AC', 'Parking'], rooms: [['Ocean Deluxe', 'ওশান ডিলাক্স', 'DELUXE', 2, 8400, 5], ['Suite', 'স্যুট', 'SUITE', 3, 13900, 2]] },
    { name: ['Kolatoli Comfort Inn', 'কলাতলী কমফোর্ট ইন'], dest: cox.id, addr: 'Hotel Motel Zone, Kolatoli', lat: 21.4189, lng: 91.9836, star: 2, rating: 3.9, amen: ['Wi-Fi', 'AC'], rooms: [['Budget Double', 'বাজেট ডাবল', 'DOUBLE', 2, 1800, 12], ['Single', 'সিঙ্গেল', 'SINGLE', 1, 1200, 6]] },
    { name: ['Nilachol Hill Cottage', 'নীলাচল হিল কটেজ'], dest: bandarban.id, addr: 'Nilachol Road, Bandarban', lat: 22.17, lng: 92.21, star: 3, rating: 4.3, amen: ['Hill view', 'Breakfast', 'Bonfire'], rooms: [['Hill View Cottage', 'হিল ভিউ কটেজ', 'DOUBLE', 2, 3900, 6]] },
    { name: ['Tea Valley Resort', 'টি ভ্যালি রিসোর্ট'], dest: sreemangal.id, addr: 'Radhanagar, Sreemangal', lat: 24.29, lng: 91.74, star: 4, rating: 4.5, amen: ['Garden', 'Pool', 'Breakfast', 'Wi-Fi'], rooms: [['Garden Villa', 'গার্ডেন ভিলা', 'DELUXE', 3, 6900, 5]] },
  ];
  for (const h of hotels) {
    const slug = h.name[0].toLowerCase().replace(/[^a-z0-9]+/g, '-');
    await prisma.hotel.create({
      data: {
        ownerId: hotelier.id, destinationId: h.dest, name: L(...h.name), slug, address: h.addr, lat: h.lat, lng: h.lng, starRating: h.star, avgRating: h.rating,
        amenities: h.amen, images: h.img ?? [], status: 'APPROVED', phone: '01711000002',
        description: L(`${h.name[0]} is a ${h.star} star stay with ${h.amen.slice(0, 3).join(', ').toLowerCase()}.`, `${h.name[1]} একটি ${h.star} তারকা মানের থাকার জায়গা।`),
        rooms: { create: h.rooms.map(([en, bn, type, capacity, pricePerNight, totalUnits]) => ({ ownerId: hotelier.id, title: L(en, bn), type, capacity, pricePerNight, totalUnits, bedCount: capacity > 2 ? 2 : 1, amenities: h.amen.slice(0, 3) })) },
      },
    });
  }

  // ---------- restaurants & menu
  const today = todayDhaka();
  const restaurants: { name: [string, string]; slug: string; addr: string; lat: number; lng: number; cuisine: string[]; rating: number; img?: string[]; menu: [string, string, string, number, boolean, string?][] }[] = [
    { name: ['Bay Bites Seafood', 'বে বাইটস সীফুড'], slug: 'bay-bites-seafood', addr: 'Sugandha Point, Cox\'s Bazar', lat: 21.4262, lng: 91.981, cuisine: ['Seafood', 'Bangladeshi'], rating: 4.5, img: [IMG.hilsaVapa],
      menu: [['Rupchanda fry', 'রূপচাঁদা ফ্রাই', 'Seafood', 650, true], ['Loitta fry', 'লইট্যা ফ্রাই', 'Seafood', 220, true], ['Prawn malai curry', 'চিংড়ি মালাইকারি', 'Seafood', 780, true], ['Plain rice', 'সাদা ভাত', 'Sides', 60, true], ['Shutki bhorta', 'শুঁটকি ভর্তা', 'Sides', 120, false, IMG.shutki]] },
    { name: ['Kolatoli Kitchen', 'কলাতলী কিচেন'], slug: 'kolatoli-kitchen', addr: 'Kolatoli Circle, Cox\'s Bazar', lat: 21.4201, lng: 91.9845, cuisine: ['Bangladeshi', 'Breakfast'], rating: 4.2, img: [IMG.breakfast],
      menu: [['Paratha and egg', 'পরোটা ও ডিম', 'Breakfast', 90, true, IMG.breakfast], ['Luchi and dal', 'লুচি ও ডাল', 'Breakfast', 80, true, IMG.puri], ['Chicken bhuna', 'মুরগি ভুনা', 'Main', 260, true], ['Beef bhuna', 'গরুর মাংস ভুনা', 'Main', 320, false, IMG.bhuri]] },
    { name: ['Rakhine Flavours', 'রাখাইন ফ্লেভারস'], slug: 'rakhine-flavours', addr: 'Tekpara, near Burmese Market', lat: 21.4452, lng: 91.9725, cuisine: ['Rakhine', 'Noodles'], rating: 4.4,
      menu: [['Mohinga noodle soup', 'মহিঙ্গা নুডল স্যুপ', 'Main', 180, true], ['Rice cake pitha', 'চালের পিঠা', 'Snacks', 70, true], ['Mango pickle', 'আমের আচার', 'Sides', 150, false]] },
  ];
  for (const r of restaurants) {
    await prisma.restaurant.create({
      data: {
        ownerId: chef.id, destinationId: cox.id, name: L(...r.name), slug: r.slug, address: r.addr, lat: r.lat, lng: r.lng, cuisine: r.cuisine, avgRating: r.rating, images: r.img ?? [], status: 'APPROVED', phone: '01711000003',
        description: L(`${r.cuisine.join(' and ')} cooked fresh every day.`, 'প্রতিদিন তাজা রান্না।'),
        menuItems: { create: r.menu.map(([en, bn, category, price, onToday, image]) => ({ ownerId: chef.id, name: L(en, bn), category, price, image, todayDate: onToday ? today : null, todayPortions: onToday ? 40 : null })) },
      },
    });
  }

  // ---------- home kitchens & dishes
  const kitchens: { name: [string, string]; slug: string; story: [string, string]; addr: string; lat: number; lng: number; owner: string; dishes: [string, string, string, number, number, string?][] }[] = [
    { name: ["Ayesha's Home Kitchen", 'আয়েশার ঘরের রান্না'], slug: 'ayeshas-home-kitchen', owner: cook.id, addr: 'Jhautala, Cox\'s Bazar', lat: 21.4405, lng: 91.9853,
      story: ['Home cooked coastal meals from a family kitchen five minutes from the beach.', 'সৈকত থেকে পাঁচ মিনিট দূরের পারিবারিক রান্নাঘর থেকে ঘরোয়া উপকূলীয় খাবার।'],
      dishes: [['Hilsa curry with rice', 'ইলিশ মাছের ঝোল ও ভাত', 'LUNCH', 320, 15, IMG.hilsaCurry], ['Vegetable khichuri', 'সবজি খিচুড়ি', 'DINNER', 180, 20], ['Chitoi pitha', 'চিতই পিঠা', 'BREAKFAST', 90, 25]] },
    { name: ["Rahima Khala's Ranna Ghor", 'রহিমা খালার রান্নাঘর'], slug: 'rahima-khalas-ranna-ghor', owner: cook.id, addr: 'Bazar Ghata, Cox\'s Bazar', lat: 21.4475, lng: 91.9771,
      story: ['Traditional Chattogram style beef and dried fish dishes.', 'চট্টগ্রামের ঐতিহ্যবাহী গরুর মাংস আর শুঁটকির রান্না।'],
      dishes: [['Mezban beef with rice', 'মেজবানি গরুর মাংস ও ভাত', 'LUNCH', 350, 12, IMG.bhuri], ['Shutki bhuna', 'শুঁটকি ভুনা', 'DINNER', 220, 10, IMG.shutki]] },
  ];
  for (const k of kitchens) {
    await prisma.homeKitchen.create({
      data: {
        ownerId: k.owner, destinationId: cox.id, name: L(...k.name), slug: k.slug, story: L(...k.story), address: k.addr, lat: k.lat, lng: k.lng, status: 'APPROVED', avgRating: 4.7, phone: '01711000004',
        dishes: { create: k.dishes.map(([en, bn, mealType, price, maxPortions, image]) => ({ ownerId: k.owner, name: L(en, bn), mealType, price, maxPortions, image, date: today })) },
      },
    });
  }

  // ---------- buses and trips for the next 10 days
  const operators = [
    { name: 'Sagor Express', slug: 'sagor-express', counter: 'Kalabagan, Dhaka', buses: [['DHA-11-4521', 'AC'], ['DHA-11-4522', 'NON_AC']] },
    { name: 'Pahar Travels', slug: 'pahar-travels', counter: 'Fakirapool, Dhaka', buses: [['DHA-14-8810', 'AC'], ['DHA-14-8811', 'SLEEPER']] },
  ];
  const routes: [string, string, number, number, string, string][] = [
    ['dhaka', 'coxs-bazar', 600, 1300, 'Kalabagan Counter', 'Kolatoli Bus Stand'],
    ['coxs-bazar', 'dhaka', 600, 1300, 'Kolatoli Bus Stand', 'Kalabagan Counter'],
    ['chattogram', 'coxs-bazar', 240, 650, 'Dampara Counter', 'Kolatoli Bus Stand'],
    ['coxs-bazar', 'chattogram', 240, 650, 'Kolatoli Bus Stand', 'Dampara Counter'],
    ['dhaka', 'bandarban', 540, 1100, 'Fakirapool Counter', 'Bandarban Bus Stand'],
    ['bandarban', 'dhaka', 540, 1100, 'Bandarban Bus Stand', 'Fakirapool Counter'],
    ['dhaka', 'sylhet', 360, 850, 'Fakirapool Counter', 'Kadamtali Bus Stand'],
    ['sylhet', 'dhaka', 360, 850, 'Kadamtali Bus Stand', 'Fakirapool Counter'],
  ];
  const departHours = [7, 22];
  for (const op of operators) {
    const operator = await prisma.busOperator.create({ data: { ownerId: busOwner.id, name: op.name, slug: op.slug, counterAddress: op.counter, phone: '01711000005', status: 'APPROVED' } });
    for (const [busNumber, type] of op.buses) {
      const bus = await prisma.bus.create({ data: { ownerId: busOwner.id, operatorId: operator.id, busNumber: busNumber!, type: type!, rows: type === 'SLEEPER' ? 8 : 10, seatsPerRow: type === 'SLEEPER' ? 3 : 4 } });
      const trips = [];
      for (let day = 0; day < 10; day++) {
        for (const [from, to, minutes, baseFare, boarding, dropping] of routes) {
          const hour = departHours[(day + (type === 'AC' ? 0 : 1)) % 2]!;
          const departureAt = new Date(`${new Date(today.getTime() + day * 86_400_000).toISOString().slice(0, 10)}T${String(hour).padStart(2, '0')}:${type === 'AC' ? '00' : '30'}:00+06:00`);
          if (departureAt <= new Date()) continue;
          const fare = Math.round(baseFare * (type === 'AC' ? 1.6 : type === 'SLEEPER' ? 2.1 : 1));
          trips.push({ ownerId: busOwner.id, busId: bus.id, fromDistrictId: d[from]!, toDistrictId: d[to]!, departureAt, arrivalAt: new Date(departureAt.getTime() + minutes * 60_000), fare, boardingPoint: boarding, droppingPoint: dropping });
        }
      }
      await prisma.busTrip.createMany({ data: trips });
    }
  }

  // ---------- knowledge docs for the assistant
  await prisma.knowledgeDoc.createMany({
    data: [
      { title: "Cox's Bazar travel tips", tags: ['coxs-bazar', 'tips'], content: "Best season is November to March. Swim only where lifeguards are on duty and never when the red flag is up. Tides change quickly near Inani and Himchari. Most hotels are in Kolatoli and Sugandha area. A CNG or tom tom ride inside town usually costs 50 to 150 BDT. Marine Drive is best by hired jeep or CNG for a half day trip to Himchari and Inani." },
      { title: 'Getting to Cox\'s Bazar', tags: ['coxs-bazar', 'transport'], content: "From Dhaka the bus takes about 10 hours and usually leaves at night. AC coaches cost more but are more comfortable. From Chattogram it takes about 4 hours. Book the return bus early during holidays and winter weekends because seats sell out." },
      { title: 'Budget guide', tags: ['budget'], content: "A budget trip to Cox's Bazar for two people for three days: bus about 2,600 to 4,200 BDT return per person, hotel 1,800 to 7,000 BDT per night, food 1,200 to 2,500 BDT per day for two, local transport 500 to 1,500 BDT per day." },
    ],
  });

  console.log('demo content seeded');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

/** Interest tags for the home page ("Trips by interest"). Only fills empty tags, so admin edits stay. */
const DESTINATION_TAGS: Record<string, string[]> = {
  'coxs-bazar': ['beach'], 'saint-martins-island': ['beach', 'island'], bandarban: ['hill', 'trek'], rangamati: ['hill', 'lake'],
  'sajek-valley': ['hill'], khagrachari: ['hill', 'trek'], chattogram: ['city', 'beach'], sitakunda: ['hill', 'trek', 'waterfall'],
  cumilla: ['heritage'], 'nijhum-dwip': ['island', 'wildlife'], chandpur: ['river'], 'old-dhaka': ['heritage', 'city'],
  sonargaon: ['heritage'], 'nikli-haor': ['river', 'lake'], bhawal: ['forest', 'wildlife'], sylhet: ['tea', 'city'],
  jaflong: ['river', 'hill'], sreemangal: ['tea', 'forest', 'wildlife'], 'tanguar-haor': ['river', 'lake', 'wildlife'], sundarbans: ['forest', 'wildlife', 'river'],
  bagerhat: ['heritage'], kushtia: ['heritage', 'river'], kuakata: ['beach'], barishal: ['river'],
  rajshahi: ['heritage', 'river', 'city'], mahasthangarh: ['heritage'], paharpur: ['heritage'], dinajpur: ['heritage'],
  rangpur: ['heritage', 'city'], tetulia: ['tea', 'hill'], mymensingh: ['river', 'city'], birishiri: ['lake', 'hill'],
};

async function tagDestinations() {
  let n = 0;
  for (const [slug, tags] of Object.entries(DESTINATION_TAGS)) {
    n += (await prisma.destination.updateMany({ where: { slug, tags: { isEmpty: true } }, data: { tags } })).count;
  }
  console.log(`tagged ${n} destinations`);
}
