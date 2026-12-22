import fs from 'node:fs/promises';
import path from 'node:path';
import { env } from '../../config/env';
import { AppError } from '../../utils/AppError';
import type { UploadedMedia } from './media.interface';
import { IMAGE_MAX_BYTES } from '../../middlewares/upload';

export const MediaService = {
  async fromFiles(files: Express.Multer.File[] | undefined): Promise<UploadedMedia[]> {
    if (!files?.length) throw new AppError(400, 'Choose at least one file', 'NO_FILE');
    // multer only knows the size after saving: drop the whole batch if an image is too big
    if (files.some((f) => f.mimetype.startsWith('image/') && f.size > IMAGE_MAX_BYTES)) {
      await Promise.all(files.map((f) => fs.rm(f.path, { force: true })));
      throw new AppError(400, 'Images must be under 5 MB', 'FILE_TOO_LARGE');
    }
    return files.map((f) => ({ url: `${env.PUBLIC_URL}/uploads/${f.filename}`, type: f.mimetype.startsWith('video/') ? 'video' : 'image', name: f.filename, size: f.size }));
  },
  async remove(name: string) {
    await fs.rm(path.resolve(process.cwd(), 'uploads', path.basename(name)), { force: true });
    return { name };
  },
};
