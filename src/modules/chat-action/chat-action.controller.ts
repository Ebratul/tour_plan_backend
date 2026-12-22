import { catchAsync } from '../../utils/catchAsync';
import { sendResponse } from '../../utils/sendResponse';
import { ChatActionService } from './chat-action.service';

const id = (p: Record<string, string | string[] | undefined>) => String(p.id);

export const ChatActionController = {
  propose: catchAsync(async (req, res) => sendResponse(res, { statusCode: 201, message: 'Waiting for the traveller to confirm', data: await ChatActionService.propose(req.body) })),
  getOne: catchAsync(async (req, res) => sendResponse(res, { message: 'Request', data: await ChatActionService.getOne(id(req.params), req.user!) })),
  confirm: catchAsync(async (req, res) => sendResponse(res, { message: 'Booked', data: await ChatActionService.confirm(id(req.params), req.user!) })),
  cancel: catchAsync(async (req, res) => sendResponse(res, { message: 'Cancelled', data: await ChatActionService.cancel(id(req.params), req.user!) })),
  list: catchAsync(async (req, res) => {
    const { data, meta } = await ChatActionService.list(req.query as Record<string, never>);
    sendResponse(res, { message: 'Assistant requests', data, meta });
  }),
  status: catchAsync(async (req, res) => sendResponse(res, { message: 'Cancelled', data: await ChatActionService.adminCancel(id(req.params), req.user!) })),
  remove: catchAsync(async (req, res) => sendResponse(res, { message: 'Deleted', data: await ChatActionService.remove(id(req.params), req.user!) })),
};
