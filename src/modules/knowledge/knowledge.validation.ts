import { z } from 'zod';
import { crudSchemas } from '../../utils/validation';

export const KnowledgeValidation = crudSchemas({
  title: z.string().trim().min(2).max(200),
  content: z.string().trim().min(10).max(100_000),
  tags: z.array(z.string()).default([]),
  isActive: z.coerce.boolean().default(true),
});
