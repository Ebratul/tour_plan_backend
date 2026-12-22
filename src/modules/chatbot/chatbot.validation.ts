import { z } from 'zod';

export const ChatbotValidation = {
  message: z.object({
    body: z.object({
      message: z.string().trim().min(1, 'Type a message').max(8000),
      sessionId: z.string().trim().min(6).max(80),
      locale: z.enum(['en', 'bn']).default('en'),
    }),
  }),
};
