import fs from 'node:fs/promises';
import path from 'node:path';
import { v2 as cloudinary } from 'cloudinary';
import { env } from '../../config/env';
import { AppError } from '../../utils/AppError';
import { logToDb } from '../../utils/logger';
import { IMAGE_MAX_BYTES } from '../../middlewares/upload';
import { SettingService } from '../setting/setting.service';
import type { UploadedMedia } from './media.interface';

const s = (key: string) => String(SettingService.getCached(key, '') ?? '').trim();

/** Cloudinary is used when the admin picks it and fills all three keys; otherwise files stay on the API disk. */
const cloud = () => {
  if (s('storage_provider') !== 'cloudinary') return null;
  const cfg = { cloud_name: s('cloudinary_cloud_name'), api_key: s('cloudinary_api_key'), api_secret: s('cloudinary_api_secret') };
  if (!cfg.cloud_name || !cfg.api_key || !cfg.api_secret) return null;
  cloudinary.config({ ...cfg, secure: true }); // settings can change at runtime: configure on every call
  return { folder: s('cloudinary_folder').replace(/[^\w/-]/g, '') || 'tourplan' };
};

const removeLocal = (files: Express.Multer.File[]) => Promise.all(files.map((f) => fs.rm(f.path, { force: true })));

export const MediaService = {
  storage: () => (cloud() ? 'cloudinary' : 'local'),

  async fromFiles(files: Express.Multer.File[] | undefined): Promise<UploadedMedia[]> {
    if (!files?.length) throw new AppError(400, 'Choose at least one file', 'NO_FILE');
    // multer only knows the size after saving: drop the whole batch if an image is too big
    if (files.some((f) => f.mimetype.startsWith('image/') && f.size > IMAGE_MAX_BYTES)) {
      await removeLocal(files);
      throw new AppError(400, 'Images must be under 5 MB', 'FILE_TOO_LARGE');
    }
    const target = cloud();
    if (!target) {
      return files.map((f) => ({ url: `${env.PUBLIC_URL}/uploads/${f.filename}`, type: f.mimetype.startsWith('video/') ? 'video' : 'image', name: f.filename, size: f.size }));
    }
    try {
      return await Promise.all(
        files.map(async (f) => {
          const video = f.mimetype.startsWith('video/');
          const r = await cloudinary.uploader.upload(f.path, { folder: target.folder, resource_type: video ? 'video' : 'image', use_filename: false, unique_filename: true, overwrite: false });
          return { url: r.secure_url, type: video ? 'video' : 'image', name: r.public_id, size: r.bytes } satisfies UploadedMedia;
        }),
      );
    } catch (err) {
      const message = (err as { message?: string }).message ?? 'upload failed';
      logToDb({ level: 'ERROR', source: 'media', message: `Cloudinary: ${message}` });
      throw new AppError(502, 'The image service did not accept the upload. Try again.', 'UPLOAD_FAILED');
    } finally {
      await removeLocal(files); // Cloudinary holds the copy now (or the upload failed)
    }
  },

  /** Local names are plain file names; Cloudinary names are public ids such as tourplan/abc123. */
  async remove(name: string) {
    if (name.includes('/')) {
      if (!cloud()) throw new AppError(422, 'Cloudinary is not set up', 'STORAGE_UNAVAILABLE');
      for (const resource_type of ['image', 'video'] as const) {
        const r = (await cloudinary.uploader.destroy(name, { resource_type, invalidate: true })) as { result?: string };
        if (r.result === 'ok') break;
      }
      return { name };
    }
    await fs.rm(path.resolve(process.cwd(), 'uploads', path.basename(name)), { force: true });
    return { name };
  },
};
