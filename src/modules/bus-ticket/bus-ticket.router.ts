import { Router } from 'express';
import { auth, role } from '../../middlewares/auth';
import { validateRequest } from '../../middlewares/validateRequest';
import { BusTicketController } from './bus-ticket.controller';
import { BusTicketValidation } from './bus-ticket.validation';

const router = Router();
router.post('/', auth(), validateRequest(BusTicketValidation.create), BusTicketController.create);
router.get('/my', auth(), validateRequest(BusTicketValidation.list), BusTicketController.listMy);
router.get('/pnr/:pnr', BusTicketController.byPnr);
router.get('/', auth(), role('BUS_OPERATOR'), validateRequest(BusTicketValidation.list), BusTicketController.list);
router.get('/:id', auth(), BusTicketController.getOne);
router.patch('/:id/cancel', auth(), BusTicketController.cancel);
router.delete('/:id', auth(), role('ADMIN'), BusTicketController.remove);

export const BusTicketRouter = router;
