import { z } from 'zod';
import { idParam, listQuery } from '../../utils/validation';

const roles = ['TOURIST', 'HOTEL_MANAGER', 'RESTAURANT_OWNER', 'HOME_COOK', 'BUS_OPERATOR', 'SHOP_OWNER', 'ADMIN'] as const;

const adminBody = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.email().transform((e) => e.toLowerCase()),
  phone: z.string().trim().regex(/^\+?\d{10,14}$/).optional().or(z.literal('').transform(() => undefined)),
  password: z.string().min(8).max(72).optional().or(z.literal('').transform(() => undefined)),
  role: z.enum(roles),
  status: z.enum(['ACTIVE', 'BLOCKED']).optional(),
});

export const UserValidation = {
  updateMe: z.object({
    body: z.object({
      name: z.string().trim().min(2).max(80).optional(),
      phone: z.string().trim().regex(/^\+?\d{10,14}$/).optional(),
      avatarUrl: z.string().optional(),
      preferredLanguage: z.enum(['en', 'bn']).optional(),
    }),
  }),
  list: z.object({ query: listQuery }),
  create: z.object({ body: adminBody }),
  update: z.object({ params: idParam, body: adminBody.partial() }),
  status: z.object({ params: idParam, body: z.object({ status: z.enum(['ACTIVE', 'BLOCKED']), reason: z.string().optional() }) }),
};
