import type { CookieOptions, Response } from 'express';
import { catchAsync } from '../../utils/catchAsync';
import { sendResponse } from '../../utils/sendResponse';
import { isProd } from '../../config/env';
import { AuthService } from './auth.service';
import type { AuthResult } from './auth.interface';

const COOKIE = 'tp_refresh';
const cookieOptions: CookieOptions = { httpOnly: true, secure: isProd, sameSite: isProd ? 'none' : 'lax', maxAge: 7 * 86_400_000, path: '/api/v1/auth' };

const respond = (res: Response, result: AuthResult, message: string, statusCode = 200) => {
  res.cookie(COOKIE, result.refreshToken, cookieOptions);
  sendResponse(res, { statusCode, message, data: { accessToken: result.accessToken, user: result.user } });
};

export const AuthController = {
  register: catchAsync(async (req, res) => respond(res, await AuthService.register(req.body), 'Account created', 201)),
  login: catchAsync(async (req, res) => respond(res, await AuthService.login(req.body), 'Logged in')),
  refresh: catchAsync(async (req, res) => respond(res, await AuthService.refresh(req.cookies?.[COOKIE]), 'Session refreshed')),
  logout: catchAsync(async (req, res) => {
    await AuthService.logout(req.cookies?.[COOKIE]);
    res.clearCookie(COOKIE, { ...cookieOptions, maxAge: undefined });
    sendResponse(res, { message: 'Logged out' });
  }),
  me: catchAsync(async (req, res) => sendResponse(res, { message: 'Profile retrieved', data: await AuthService.me(req.user!.id) })),
  changePassword: catchAsync(async (req, res) => {
    await AuthService.changePassword(req.user!.id, req.body.oldPassword, req.body.newPassword);
    sendResponse(res, { message: 'Password changed. Please log in again on other devices' });
  }),
};
