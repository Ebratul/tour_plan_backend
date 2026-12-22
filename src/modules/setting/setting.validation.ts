import { z } from 'zod';

export const SettingValidation = {
  update: z.object({
    body: z.object({ values: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])) }),
  }),
};
