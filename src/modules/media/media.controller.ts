import { catchAsync } from '../../utils/catchAsync';
import { sendResponse } from '../../utils/sendResponse';
import { MediaService } from './media.service';

export const MediaController = {
  upload: catchAsync(async (req, res) =>
    sendResponse(res, { statusCode: 201, message: 'Files uploaded', data: await MediaService.fromFiles(req.files as Express.Multer.File[]) }),
  ),
  remove: catchAsync(async (req, res) => sendResponse(res, { message: 'File deleted', data: await MediaService.remove(String(req.params.name)) })),
};
