import { catchAsync } from '../../utils/catchAsync';
import { sendResponse } from '../../utils/sendResponse';
import { SettingService } from './setting.service';

export const SettingController = {
  list: catchAsync(async (_req, res) => sendResponse(res, { message: 'Settings retrieved', data: SettingService.listAll() })),
  publicValues: catchAsync(async (_req, res) => sendResponse(res, { message: 'Settings retrieved', data: SettingService.publicValues() })),
  update: catchAsync(async (req, res) => {
    const data = await SettingService.update(req.body.values);
    sendResponse(res, { message: 'Settings saved', data });
  }),
};
