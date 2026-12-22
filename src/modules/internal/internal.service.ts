import { prisma } from '../../config/prisma';
import { SettingService } from '../setting/setting.service';
import type { KnowledgeChunkSource } from './internal.interface';

type L = { en: string; bn: string };
const both = (v: unknown) => {
  const l = v as L | null;
  return l ? (l.bn && l.bn !== l.en ? `${l.en} (${l.bn})` : l.en) : '';
};

export const InternalService = {
  aiConfig: () => SettingService.aiConfig(),

  /** Everything the RAG index should know, flattened to text documents. */
  async knowledge(): Promise<KnowledgeChunkSource[]> {
    const live = { deletedAt: null };
    const approved = { deletedAt: null, status: 'APPROVED' as const };
    const [destinations, attractions, foods, hotels, restaurants, kitchens, docs, shops] = await Promise.all([
      prisma.destination.findMany({ where: live, include: { district: true } }),
      prisma.attraction.findMany({ where: live, include: { destination: true } }),
      prisma.famousFood.findMany({ where: live, include: { destination: true } }),
      prisma.hotel.findMany({ where: approved, include: { destination: true, rooms: { where: live } } }),
      prisma.restaurant.findMany({ where: approved, include: { destination: true, menuItems: { where: live } } }),
      prisma.homeKitchen.findMany({ where: approved, include: { destination: true } }),
      prisma.knowledgeDoc.findMany({ where: { ...live, isActive: true } }),
      prisma.shop.findMany({ where: approved, include: { destination: true, products: { where: { ...live, isActive: true } } } }),
    ]);
    return [
      ...destinations.map((d) => ({
        id: d.id, type: 'destination' as const, title: both(d.name), href: `/destinations/${d.slug}`,
        text: `Destination ${both(d.name)} in ${both(d.district.name)} district. ${both(d.summary)} ${both(d.description)} Best time: ${both(d.bestTime)}. Average budget per day: ${d.avgBudgetPerDay} BDT.`,
      })),
      ...attractions.map((a) => ({
        id: a.id, type: 'attraction' as const, title: both(a.name), href: `/destinations/${a.destination.slug}`,
        text: `Attraction ${both(a.name)} (${a.type}) at ${both(a.destination.name)}. ${both(a.description)} Entry fee: ${a.entryFee} BDT. Open: ${a.openHours ?? 'all day'}.`,
      })),
      ...foods.map((f) => ({
        id: f.id, type: 'food' as const, title: both(f.name), href: `/destinations/${f.destination.slug}`,
        text: `Famous food of ${both(f.destination.name)}: ${both(f.name)}. ${both(f.description)} Price range: ${f.priceRange ?? 'varies'}. Where to eat: ${(f.spots as { name: string; address: string }[]).map((s) => `${s.name}, ${s.address}`).join('; ')}.`,
      })),
      ...hotels.map((h) => ({
        id: h.id, type: 'hotel' as const, title: both(h.name), href: `/hotels/${h.slug}`,
        text: `Hotel ${both(h.name)}, ${h.starRating} star, at ${h.address}, ${both(h.destination.name)}. ${both(h.description)} Amenities: ${h.amenities.join(', ')}. Check-in ${h.checkInTime}, check-out ${h.checkOutTime}. Rooms: ${h.rooms.map((r) => `${both(r.title)} for ${r.capacity} guests at ${r.pricePerNight} BDT/night`).join('; ')}.`,
      })),
      ...restaurants.map((r) => ({
        id: r.id, type: 'restaurant' as const, title: both(r.name), href: `/food/restaurants/${r.slug}`,
        text: `Restaurant ${both(r.name)} at ${r.address}, ${both(r.destination.name)}. Cuisine: ${r.cuisine.join(', ')}. Open ${r.openHours}. ${both(r.description)} Menu: ${r.menuItems.map((m) => `${both(m.name)} ${m.price} BDT`).join('; ')}.`,
      })),
      ...kitchens.map((k) => ({
        id: k.id, type: 'kitchen' as const, title: both(k.name), href: `/food/kitchens/${k.slug}`,
        text: `Homemade food kitchen ${both(k.name)} at ${k.address}, ${both(k.destination.name)}. ${both(k.story)} Delivers within ${k.deliveryRadiusKm} km.`,
      })),
      ...shops.map((s) => ({
        id: s.id, type: 'shop' as const, title: both(s.name), href: `/shops/${s.slug}`,
        text: `Shop ${both(s.name)} (${s.category}) at ${s.address}, ${both(s.destination.name)}. ${both(s.description)} Products: ${s.products.map((p) => `${both(p.name)} ${p.price} BDT${p.stock > 0 ? '' : ' (out of stock)'}`).join('; ')}.`,
      })),
      ...docs.map((d) => ({ id: d.id, type: 'doc' as const, title: d.title, text: `${d.title}\n${d.content}` })),
    ];
  },
};
