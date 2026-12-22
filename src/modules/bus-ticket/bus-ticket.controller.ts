import { catchAsync } from '../../utils/catchAsync';
import { crudController } from '../../utils/crudController';
import { sendResponse } from '../../utils/sendResponse';
import { BusTicketService } from './bus-ticket.service';

export const BusTicketController = {
  ...crudController(BusTicketService, 'Bus ticket'),
  create: catchAsync(async (req, res) => sendResponse(res, { statusCode: 201, message: 'Ticket booked', data: await BusTicketService.create(req.body, req.user!) })),
  listMy: catchAsync(async (req, res) => {
    const { data, meta } = await BusTicketService.listMy(req.query, req.user!);
    sendResponse(res, { message: 'Tickets retrieved', data, meta });
  }),
  byPnr: catchAsync(async (req, res) => sendResponse(res, { message: 'Ticket retrieved', data: await BusTicketService.byPnr(String(req.params.pnr)) })),
  cancel: catchAsync(async (req, res) => sendResponse(res, { message: 'Ticket cancelled', data: await BusTicketService.cancel(String(req.params.id), req.user!) })),
};
