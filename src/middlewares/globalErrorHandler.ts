import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';
import { Prisma } from '@prisma/client';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import { AppError } from '../utils/AppError';
import { logger, logToDb } from '../utils/logger';
import { isProd } from '../config/env';

export const notFound: RequestHandler = (req, _res, next) => {
  next(new AppError(404, `Route ${req.method} ${req.originalUrl} not found`, 'NOT_FOUND'));
};

export const globalErrorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  let statusCode = 500;
  let message = 'Something went wrong. Please try again';
  let errorCode = 'INTERNAL_ERROR';
  let errors: { path: string; message: string }[] = [];

  if (err instanceof AppError) {
    ({ statusCode, message, errorCode, errors } = err);
  } else if (err instanceof ZodError) {
    statusCode = 400;
    errorCode = 'VALIDATION_ERROR';
    errors = err.issues.map((i) => ({
      path: i.path.filter((p) => p !== 'body' && p !== 'query' && p !== 'params').join('.'),
      message: i.code === 'invalid_type' && i.message.includes('received undefined') ? 'This field is required' : i.message,
    }));
    message = errors[0] ? `${errors[0].path || 'input'}: ${errors[0].message}` : 'Invalid input';
  } else if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      statusCode = 409;
      errorCode = 'DUPLICATE';
      message = `A record with this ${String((err.meta?.target as string[] | undefined)?.join(', ') ?? 'value')} already exists`;
    } else if (err.code === 'P2025') {
      statusCode = 404;
      errorCode = 'NOT_FOUND';
      message = 'Record not found';
    } else if (err.code === 'P2003') {
      statusCode = 400;
      errorCode = 'INVALID_REFERENCE';
      message = 'A referenced record does not exist';
    }
  } else if (err instanceof jwt.JsonWebTokenError) {
    statusCode = 401;
    errorCode = 'TOKEN_INVALID';
    message = 'Session expired. Please log in again';
  } else if (err instanceof multer.MulterError) {
    statusCode = 400;
    errorCode = 'INVALID_FILE';
    message = err.code === 'LIMIT_FILE_SIZE' ? 'File is too large' : err.message;
  } else if (err instanceof SyntaxError && 'body' in err) {
    statusCode = 400;
    errorCode = 'INVALID_JSON';
    message = 'Request body is not valid JSON';
  }

  if (statusCode >= 500) {
    logger.error({ err }, message);
    logToDb({
      level: 'ERROR',
      message: err instanceof Error ? err.message : String(err),
      method: req.method,
      path: req.originalUrl,
      statusCode,
      userId: req.user?.id,
      ip: req.ip,
      stack: err instanceof Error ? err.stack : undefined,
    });
  }

  res.status(statusCode).json({
    success: false,
    message,
    errorCode,
    errors,
    ...(!isProd && statusCode >= 500 && err instanceof Error ? { stack: err.stack } : {}),
  });
};
