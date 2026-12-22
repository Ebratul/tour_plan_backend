import { assertParentOwner, buildCrud } from '../../utils/crud';
import type { AuthUser } from '../../types/express';

const crud = buildCrud({
  model: 'product',
  label: 'Product',
  localizedSearch: ['name'],
  plainSearch: ['category'],
  filters: ['shopId', 'category', 'isActive'],
  sortable: ['createdAt', 'price', 'stock'],
  publicWhere: { isActive: true, shop: { status: 'APPROVED', deletedAt: null } },
  include: { shop: { select: { id: true, name: true, slug: true } } },
});

export const ProductService = {
  ...crud,
  async create(data: Record<string, unknown>, user?: AuthUser) {
    const shop = await assertParentOwner('shop', data.shopId, user, 'Shop');
    return crud.create({ ...data, ownerId: shop.ownerId }, user);
  },
  /** Moving a product to another shop is allowed only into one of the owner's shops. */
  async update(id: string, data: Record<string, unknown>, user?: AuthUser) {
    if (data.shopId !== undefined) {
      const shop = await assertParentOwner('shop', data.shopId, user, 'Shop');
      data = { ...data, ownerId: shop.ownerId };
    }
    return crud.update(id, data, user);
  },
};
