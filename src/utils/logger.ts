import pino from 'pino';
import { Prisma, type LogLevel } from '@prisma/client';
import { prisma } from '../config/prisma';
import { isProd } from '../config/env';

export const logger = pino({
  level: isProd ? 'info' : 'debug',
  ...(isProd ? {} : { transport: { target: 'pino-pretty', options: { colorize: true } } }),
});

export interface LogEntry {
  level: LogLevel;
  source?: string;
  message: string;
  method?: string;
  path?: string;
  statusCode?: number;
  durationMs?: number;
  userId?: string;
  ip?: string;
  stack?: string;
  context?: Record<string, unknown>;
}

/** Persist a log row for the admin Logs page. Never throws. */
export const logToDb = (entry: LogEntry) => {
  if (process.env.NODE_ENV === 'test') return;
  prisma.log
    .create({
      data: {
        ...entry,
        source: entry.source ?? 'backend',
        message: entry.message.slice(0, 2000),
        stack: entry.stack?.slice(0, 8000),
        context: entry.context ? (entry.context as Prisma.InputJsonValue) : undefined,
      },
    })
    .catch((err: unknown) => logger.error({ err }, 'failed to persist log'));
};
