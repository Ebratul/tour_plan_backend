import { catchAsync } from '../../utils/catchAsync';
import { crudController } from '../../utils/crudController';
import { sendResponse } from '../../utils/sendResponse';
import { ForumTopicService } from './forum-topic.service';

export const ForumTopicController = {
  ...crudController(ForumTopicService, 'Topic'),
  top: catchAsync(async (_req, res) => sendResponse(res, { message: 'Top topics retrieved', data: await ForumTopicService.top() })),
  join: catchAsync(async (req, res) =>
    sendResponse(res, { statusCode: 201, message: 'You joined the trip', data: await ForumTopicService.join(String(req.params.id), req.user!) }),
  ),
  leave: catchAsync(async (req, res) => sendResponse(res, { message: 'You left the trip', data: await ForumTopicService.leave(String(req.params.id), req.user!) })),
};
