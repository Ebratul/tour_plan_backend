import { catchAsync } from '../../utils/catchAsync';
import { sendResponse } from '../../utils/sendResponse';
import { ChatbotService } from './chatbot.service';

export const ChatbotController = {
  message: catchAsync(async (req, res) => sendResponse(res, { message: 'Reply ready', data: await ChatbotService.message(req.body, req.user) })),
  reindex: catchAsync(async (_req, res) => sendResponse(res, { message: 'Knowledge base rebuilt', data: await ChatbotService.reindex() })),
  status: catchAsync(async (_req, res) => sendResponse(res, { message: 'Assistant status', data: await ChatbotService.status() })),
};
