import fs from 'node:fs/promises';
import path from 'node:path';
import { env } from '../../config/env';
import { AppError } from '../../utils/AppError';
import type { UploadedMedia } from './media.interface';

export const MediaService = {
  fromFiles(files: Express.Multer.File[] | undefined): UploadedMedia[] {
    if (!files?.length) throw new AppError(400, 'Choose at least one file', 'NO_FILE');
    return files.map((f) => ({ url: `${env.PUBLIC_URL}/uploads/${f.filename}`, type: f.mimetype.startsWith('video/') ? 'video' : 'image', name: f.filename, size: f.size }));
  },
  async remove(name: string) {
    await fs.rm(path.resolve(process.cwd(), 'uploads', path.basename(name)), { force: true });
    return { name };
  },
};
