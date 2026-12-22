import multer from 'multer';
import path from 'node:path';
import crypto from 'node:crypto';
import { AppError } from '../utils/AppError';

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'video/mp4', 'video/webm'];

const storage = multer.diskStorage({
  destination: path.resolve(process.cwd(), 'uploads'),
  filename: (_req, file, cb) => cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${path.extname(file.originalname).toLowerCase()}`),
});

export const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024, files: 10 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED.includes(file.mimetype)) return cb(new AppError(400, 'Only JPG, PNG, WEBP, AVIF images or MP4/WEBM videos are allowed', 'INVALID_FILE'));
    if (file.mimetype.startsWith('image/') && Number(file.size) > 5 * 1024 * 1024) return cb(new AppError(400, 'Images must be under 5 MB', 'INVALID_FILE'));
    cb(null, true);
  },
});
