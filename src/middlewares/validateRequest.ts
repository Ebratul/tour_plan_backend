import type { RequestHandler } from 'express';
import type { ZodType } from 'zod';

/** Validates { body, query, params } and replaces them with the parsed values. */
export const validateRequest =
  (schema: ZodType): RequestHandler =>
  async (req, _res, next) => {
    try {
      const parsed = (await schema.parseAsync({ body: req.body, query: req.query, params: req.params })) as {
        body?: unknown;
        query?: unknown;
        params?: unknown;
      };
      if (parsed.body !== undefined) req.body = parsed.body;
      if (parsed.query !== undefined) Object.defineProperty(req, 'query', { value: parsed.query, writable: true });
      next();
    } catch (err) {
      next(err);
    }
  };
