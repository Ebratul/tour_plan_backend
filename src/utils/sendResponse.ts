import type { Response } from 'express';

export interface Meta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export const sendResponse = <T>(
  res: Response,
  payload: { statusCode?: number; message: string; data?: T; meta?: Meta },
) => {
  res.status(payload.statusCode ?? 200).json({
    success: true,
    message: payload.message,
    data: payload.data ?? null,
    ...(payload.meta ? { meta: payload.meta } : {}),
  });
};
