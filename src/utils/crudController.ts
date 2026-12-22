import { catchAsync } from './catchAsync';
import { sendResponse, type Meta } from './sendResponse';
import type { AuthUser } from '../types/express';

/** Any module service with the standard shape; inputs are validated by Zod before they reach it. */
interface Service {
  list(query: never, user?: AuthUser): Promise<{ data: unknown; meta: Meta }>;
  getOne(id: string, user?: AuthUser): Promise<unknown>;
  create(data: never, user: AuthUser): Promise<unknown>;
  update(id: string, data: never, user?: AuthUser): Promise<unknown>;
  remove(id: string, user?: AuthUser): Promise<unknown>;
  setStatus(id: string, status: string, user?: AuthUser): Promise<unknown>;
}

/** Standard list / get / create / update / delete / status handlers for a module. */
export const crudController = (service: Service, label: string, plural = `${label}s`) => ({
  list: catchAsync(async (req, res) => {
    const { data, meta } = await service.list(req.query as never, req.user);
    sendResponse(res, { message: `${plural} retrieved`, data, meta });
  }),
  getOne: catchAsync(async (req, res) => {
    const data = await service.getOne(String(req.params.id), req.user);
    sendResponse(res, { message: `${label} retrieved`, data });
  }),
  create: catchAsync(async (req, res) => {
    const data = await service.create(req.body as never, req.user!);
    sendResponse(res, { statusCode: 201, message: `${label} created`, data });
  }),
  update: catchAsync(async (req, res) => {
    const data = await service.update(String(req.params.id), req.body as never, req.user);
    sendResponse(res, { message: `${label} updated`, data });
  }),
  remove: catchAsync(async (req, res) => {
    const data = await service.remove(String(req.params.id), req.user);
    sendResponse(res, { message: `${label} deleted`, data });
  }),
  setStatus: catchAsync(async (req, res) => {
    const data = await service.setStatus(String(req.params.id), String(req.body.status), req.user);
    sendResponse(res, { message: `${label} status updated`, data });
  }),
});
