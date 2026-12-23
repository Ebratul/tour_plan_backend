import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import { buildCrud } from '../../utils/crud';

const crud = buildCrud({
  model: 'destination',
  label: 'Destination',
  localizedSearch: ['name', 'summary'],
  plainSearch: ['slug'],
  filters: ['districtId', 'isFeatured'],
  sortable: ['createdAt', 'avgBudgetPerDay', 'slug'],
  defaultOrder: [{ isFeatured: 'desc' }, { createdAt: 'asc' }],
  ownerField: null,
  hasSlug: true,
  include: { district: { select: { id: true, name: true, slug: true, division: true } }, _count: { select: { attractions: { where: { deletedAt: null } }, hotels: { where: { status: 'APPROVED', deletedAt: null } } } } },
});

const approved = { status: 'APPROVED' as const, deletedAt: null };

export const DestinationService = {
  ...crud,
  /** Full guide page: attractions, famous foods and nearby listings. */
  async getOne(idOrSlug: string) {
    const destination = await prisma.destination.findFirst({
      where: { deletedAt: null, OR: [{ id: idOrSlug }, { slug: idOrSlug }] },
      include: {
        district: { select: { id: true, name: true, slug: true } },
        attractions: { where: { deletedAt: null }, orderBy: { createdAt: 'asc' } },
        famousFoods: { where: { deletedAt: null }, orderBy: { createdAt: 'asc' } },
        hotels: { where: approved, take: 6, orderBy: { avgRating: 'desc' }, include: { rooms: { where: { deletedAt: null }, select: { pricePerNight: true } } } },
        restaurants: { where: approved, take: 6, orderBy: { avgRating: 'desc' } },
        homeKitchens: { where: approved, take: 6, orderBy: { avgRating: 'desc' } },
      },
    });
    if (!destination) throw new AppError(404, 'Destination not found', 'NOT_FOUND');
    return destination;
  },
};
