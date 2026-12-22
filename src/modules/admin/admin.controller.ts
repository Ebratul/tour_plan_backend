import { catchAsync } from '../../utils/catchAsync';
import { sendResponse } from '../../utils/sendResponse';
import { AdminService } from './admin.service';

export const AdminController = {
  dashboard: catchAsync(async (_req, res) => sendResponse(res, { message: 'Dashboard', data: await AdminService.dashboard() })),
  auditLogs: catchAsync(async (req, res) => {
    const { data, meta } = await AdminService.auditLogs(req.query);
    sendResponse(res, { message: 'Audit logs retrieved', data, meta });
  }),
};
