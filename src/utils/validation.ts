import { z } from 'zod';

/** Bilingual text. Bangla falls back to English when empty. */
export const localized = z
  .object({ en: z.string().trim().min(1, 'English text is required'), bn: z.string().trim().optional().default('') })
  .transform((v) => ({ en: v.en, bn: v.bn || v.en }));

export const idParam = z.object({ id: z.string().min(1) });
export const lat = z.coerce.number().min(-90).max(90);
export const lng = z.coerce.number().min(-180).max(180);
export const money = z.coerce.number().int().min(0);
export const urlList = z.array(z.string().min(1)).default([]);
export const dateString = z.string().regex(/^\d{4}-\d{2}-\d{2}/, 'Use YYYY-MM-DD');

export const listQuery = z
  .object({
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
    searchTerm: z.string().optional(),
    sortBy: z.string().optional(),
    sortOrder: z.enum(['asc', 'desc']).optional(),
    scope: z.enum(['public', 'mine', 'admin']).optional(),
  })
  .passthrough();

export const statusBody = (values: readonly [string, ...string[]]) =>
  z.object({ params: idParam, body: z.object({ status: z.enum(values), reason: z.string().optional() }) });

export const listingStatuses = ['PENDING', 'APPROVED', 'REJECTED', 'BLOCKED'] as const;

/** Build create/update/list/status schemas for a module body shape. */
export const crudSchemas = <T extends z.ZodRawShape>(shape: T) => {
  const body = z.object(shape);
  // Updates must not re-apply defaults, so unwrap ZodDefault before making each field optional.
  const updateShape = Object.fromEntries(
    Object.entries(shape).map(([k, s]) => [k, (s instanceof z.ZodDefault ? (s.unwrap() as z.ZodType) : (s as z.ZodType)).optional()]),
  );
  return {
    create: z.object({ body }),
    update: z.object({ params: idParam, body: z.object(updateShape) }),
    list: z.object({ query: listQuery }),
    get: z.object({ params: idParam }),
  };
};
