import type { LogLevel } from '@prisma/client';

export interface LogQuery {
  page?: number;
  limit?: number;
  level?: LogLevel;
  source?: string;
  searchTerm?: string;
  statusCode?: number;
  from?: string;
  to?: string;
}

export interface ExternalLog {
  level: LogLevel;
  message: string;
  source?: string;
  path?: string;
  stack?: string;
  context?: Record<string, unknown>;
}
