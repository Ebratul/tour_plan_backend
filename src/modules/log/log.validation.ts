import { z } from 'zod';

const level = z.enum(['DEBUG', 'INFO', 'WARN', 'ERROR']);

export const LogValidation = {
  list: z.object({
    query: z.object({
      page: z.coerce.number().int().min(1).optional(),
      limit: z.coerce.number().int().min(1).max(200).optional(),
      level: level.optional(),
      source: z.string().optional(),
      searchTerm: z.string().optional(),
      statusCode: z.coerce.number().int().optional(),
      from: z.string().optional(),
      to: z.string().optional(),
    }),
  }),
  external: z.object({
    body: z.object({
      level: level.default('ERROR'),
      message: z.string().min(1).max(2000),
      source: z.string().max(40).optional(),
      path: z.string().max(500).optional(),
      stack: z.string().max(8000).optional(),
      context: z.record(z.string(), z.unknown()).optional(),
    }),
  }),
  clear: z.object({ query: z.object({ olderThanDays: z.coerce.number().int().min(0).optional() }) }),
};
