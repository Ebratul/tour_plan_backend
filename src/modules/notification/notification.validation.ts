import { z } from 'zod';
import { idParam, listQuery, localized } from '../../utils/validation';

const ROLES = ['TOURIST', 'HOTEL_MANAGER', 'RESTAURANT_OWNER', 'HOME_COOK', 'BUS_OPERATOR', 'SHOP_OWNER', 'ADMIN'] as const;

export const NotificationValidation = {
  list: z.object({ query: listQuery.extend({ unread: z.enum(['true', 'false']).optional() }) }),
  id: z.object({ params: idParam }),
  broadcast: z.object({
    body: z.object({
      audience: z.enum(['ALL', ...ROLES]).default('ALL'),
      title: localized,
      body: localized,
      href: z.string().trim().regex(/^\/[\w\-/?=&%.]*$/, 'Use a site path like /hotels').optional(),
      type: z.string().trim().min(1).max(40).default('ANNOUNCEMENT'),
    }),
  }),
};
