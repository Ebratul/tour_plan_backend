import multer from 'multer';
import path from 'node:path';
import crypto from 'node:crypto';
import { AppError } from '../utils/AppError';

/** Allowed types and the only extensions files are saved with (never the user's own name). */
const EXT: Record<string, string> = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/avif': '.avif', 'video/mp4': '.mp4', 'video/webm': '.webm' };
export const IMAGE_MAX_BYTES = 5 * 1024 * 1024;

const storage = multer.diskStorage({
  destination: path.resolve(process.cwd(), 'uploads'),
  filename: (_req, file, cb) => cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${EXT[file.mimetype] ?? '.bin'}`),
});

export const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024, files: 10 },
  fileFilter: (_req, file, cb) => {
    if (!EXT[file.mimetype]) return cb(new AppError(400, 'Only JPG, PNG, WEBP, AVIF images or MP4/WEBM videos are allowed', 'INVALID_FILE'));
    cb(null, true);
  },
});
