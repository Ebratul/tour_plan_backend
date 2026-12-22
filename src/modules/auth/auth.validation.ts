import { z } from 'zod';

export const PUBLIC_ROLES = ['TOURIST', 'HOTEL_MANAGER', 'RESTAURANT_OWNER', 'HOME_COOK', 'BUS_OPERATOR', 'SHOP_OWNER'] as const;

export const AuthValidation = {
  register: z.object({
    body: z.object({
      name: z.string().trim().min(2).max(80),
      email: z.email().transform((e) => e.toLowerCase()),
      phone: z.string().trim().regex(/^\+?\d{10,14}$/, 'Enter a valid phone number').optional(),
      password: z.string().min(8, 'Password must be at least 8 characters').max(72),
      role: z.enum(PUBLIC_ROLES).default('TOURIST'),
    }),
  }),
  login: z.object({
    body: z.object({ email: z.email().transform((e) => e.toLowerCase()), password: z.string().min(1) }),
  }),
  changePassword: z.object({
    body: z.object({ oldPassword: z.string().min(1), newPassword: z.string().min(8).max(72) }),
  }),
};
