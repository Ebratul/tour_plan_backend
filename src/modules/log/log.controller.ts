import { catchAsync } from '../../utils/catchAsync';
import { sendResponse } from '../../utils/sendResponse';
import { LogService } from './log.service';
import type { LogQuery } from './log.interface';

export const LogController = {
  list: catchAsync(async (req, res) => {
    const { data, meta } = await LogService.list(req.query as LogQuery);
    sendResponse(res, { message: 'Logs retrieved', data, meta });
  }),
  stats: catchAsync(async (_req, res) => sendResponse(res, { message: 'Log stats', data: await LogService.stats() })),
  getOne: catchAsync(async (req, res) => sendResponse(res, { message: 'Log retrieved', data: await LogService.getOne(String(req.params.id)) })),
  remove: catchAsync(async (req, res) => sendResponse(res, { message: 'Log deleted', data: await LogService.remove(String(req.params.id)) })),
  clear: catchAsync(async (req, res) => {
    const days = req.query.olderThanDays ? Number(req.query.olderThanDays) : undefined;
    sendResponse(res, { message: 'Logs cleared', data: await LogService.clear(days) });
  }),
  client: catchAsync(async (req, res) => {
    LogService.record(req.body, { source: 'frontend', ip: req.ip, userId: req.user?.id });
    sendResponse(res, { statusCode: 202, message: 'Logged' });
  }),
  internal: catchAsync(async (req, res) => {
    LogService.record(req.body, { source: 'rag_agent', ip: req.ip });
    sendResponse(res, { statusCode: 202, message: 'Logged' });
  }),
};
