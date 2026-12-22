import { catchAsync } from '../../utils/catchAsync';
import { crudController } from '../../utils/crudController';
import { sendResponse } from '../../utils/sendResponse';
import { NotificationService } from './notification.service';

export const NotificationController = {
  ...crudController(NotificationService, 'Notification'),
  listMy: catchAsync(async (req, res) => {
    const { data, meta, unread } = await NotificationService.listMy(req.query, req.user!);
    res.status(200).json({ success: true, message: 'Notifications retrieved', data, meta: { ...meta, unread } });
  }),
  markRead: catchAsync(async (req, res) => sendResponse(res, { message: 'Marked as read', data: await NotificationService.markRead(String(req.params.id), req.user!) })),
  markAllRead: catchAsync(async (req, res) => sendResponse(res, { message: 'All marked as read', data: await NotificationService.markAllRead(req.user!) })),
  broadcast: catchAsync(async (req, res) => sendResponse(res, { statusCode: 201, message: 'Notification sent', data: await NotificationService.broadcast(req.body) })),
};
