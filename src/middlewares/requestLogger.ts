import type { RequestHandler } from 'express';
import { logToDb } from '../utils/logger';
import { SettingService } from '../modules/setting/setting.service';

/** Writes 4xx/5xx responses and successful writes to the Log table. */
export const requestLogger: RequestHandler = (req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const status = res.statusCode;
    if (req.path === '/health' || status >= 500) return; // 5xx logged by error handler with stack
    const isWrite = req.method !== 'GET' && req.method !== 'OPTIONS';
    const logAll = SettingService.getCached<boolean>('log_all_requests', false);
    if (status < 400 && !isWrite && !logAll) return;
    logToDb({
      level: status >= 400 ? 'WARN' : 'INFO',
      message: `${req.method} ${req.originalUrl.split('?')[0]} ${status}`,
      method: req.method,
      path: req.originalUrl.slice(0, 500),
      statusCode: status,
      durationMs: Date.now() - start,
      userId: req.user?.id,
      ip: req.ip,
    });
  });
  next();
};
