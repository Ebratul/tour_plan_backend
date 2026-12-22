import { catchAsync } from '../../utils/catchAsync';
import { sendResponse } from '../../utils/sendResponse';
import { UserService } from './user.service';

export const UserController = {
  updateMe: catchAsync(async (req, res) => sendResponse(res, { message: 'Profile updated', data: await UserService.updateMe(req.user!.id, req.body) })),
  list: catchAsync(async (req, res) => {
    const { data, meta } = await UserService.list(req.query);
    sendResponse(res, { message: 'Users retrieved', data, meta });
  }),
  getOne: catchAsync(async (req, res) => sendResponse(res, { message: 'User retrieved', data: await UserService.getOne(String(req.params.id)) })),
  create: catchAsync(async (req, res) => sendResponse(res, { statusCode: 201, message: 'User created', data: await UserService.create(req.body, req.user!) })),
  update: catchAsync(async (req, res) => sendResponse(res, { message: 'User updated', data: await UserService.update(String(req.params.id), req.body, req.user!) })),
  setStatus: catchAsync(async (req, res) => sendResponse(res, { message: 'User status updated', data: await UserService.setStatus(String(req.params.id), req.body.status, req.user!) })),
  remove: catchAsync(async (req, res) => sendResponse(res, { message: 'User deleted', data: await UserService.remove(String(req.params.id), req.user!) })),
};
