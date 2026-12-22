import type { RequestHandler, Router } from 'express';
import type { Role } from '@prisma/client';
import type { ZodType } from 'zod';
import { auth, role } from '../middlewares/auth';
import { validateRequest } from '../middlewares/validateRequest';
import { statusBody } from './validation';

interface Controller {
  list: RequestHandler;
  getOne: RequestHandler;
  create: RequestHandler;
  update: RequestHandler;
  remove: RequestHandler;
  setStatus: RequestHandler;
}

interface Schemas {
  create: ZodType;
  update: ZodType;
  list: ZodType;
  get: ZodType;
}

/**
 * Mounts GET /, GET /:id, POST /, PATCH /:id, DELETE /:id and (optionally) PATCH /:id/status.
 * Listing is public; pass ?scope=mine for the owner's records and ?scope=admin for admins.
 */
export const mountCrud = (
  router: Router,
  controller: Controller,
  schemas: Schemas,
  options: { writeRoles: Role[]; statuses?: readonly [string, ...string[]]; publicRead?: boolean },
) => {
  const read = options.publicRead === false ? [auth(), role(...options.writeRoles)] : [auth({ optional: true })];
  router.get('/', ...read, validateRequest(schemas.list), controller.list);
  router.get('/:id', ...read, controller.getOne);
  router.post('/', auth(), role(...options.writeRoles), validateRequest(schemas.create), controller.create);
  router.patch('/:id', auth(), role(...options.writeRoles), validateRequest(schemas.update), controller.update);
  router.delete('/:id', auth(), role(...options.writeRoles), controller.remove);
  if (options.statuses) {
    router.patch('/:id/status', auth(), role('ADMIN'), validateRequest(statusBody(options.statuses)), controller.setStatus);
  }
};
