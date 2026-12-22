import { Router } from 'express';
import { auth, role } from '../../middlewares/auth';
import { upload } from '../../middlewares/upload';
import { validateRequest } from '../../middlewares/validateRequest';
import { MediaController } from './media.controller';
import { MediaValidation } from './media.validation';

const router = Router();
router.post('/upload', auth(), upload.array('files', 10), MediaController.upload);
router.delete('/:name', auth(), role('ADMIN'), validateRequest(MediaValidation.remove), MediaController.remove);

export const MediaRouter = router;
