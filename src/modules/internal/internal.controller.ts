import { catchAsync } from '../../utils/catchAsync';
import { sendResponse } from '../../utils/sendResponse';
import { LogController } from '../log/log.controller';
import { InternalService } from './internal.service';

export const InternalController = {
  aiConfig: catchAsync(async (_req, res) => sendResponse(res, { message: 'AI config', data: InternalService.aiConfig() })),
  knowledge: catchAsync(async (_req, res) => sendResponse(res, { message: 'Knowledge sources', data: await InternalService.knowledge() })),
  log: LogController.internal,
};
