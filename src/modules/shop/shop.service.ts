import { prisma } from '../../config/prisma';
import { buildCrud } from '../../utils/crud';
import { uniqueSlug } from '../../utils/slug';
import type { AuthUser } from '../../types/express';

const crud = buildCrud({
  model: 'shop',
  label: 'Shop',
  localizedSearch: ['name'],
  plainSearch: ['address', 'category'],
  filters: ['destinationId', 'status', 'category'],
  sortable: ['createdAt', 'avgRating'],
  hasSlug: true,
  hasStatus: true,
  publicWhere: { status: 'APPROVED' },
  include: { destination: { select: { id: true, name: true, slug: true } } },
});

export const ShopService = {
  ...crud,
  /** Shop detail with its products: the public sees only active ones. */
  getOne: async (idOrSlug: string, user?: AuthUser) => {
    const shop = await crud.getOne(idOrSlug, user);
    const isOwner = user && (user.role === 'ADMIN' || user.id === shop.ownerId);
    const products = await prisma.product.findMany({
      where: { shopId: String(shop.id), deletedAt: null, ...(isOwner ? {} : { isActive: true }) },
      orderBy: [{ category: 'asc' }, { createdAt: 'asc' }],
    });
    return { ...shop, products };
  },
  create: (data: Record<string, unknown>, user?: AuthUser) =>
    crud.create({ ...data, slug: data.slug || uniqueSlug((data.name as { en: string }).en) }, user),
};
