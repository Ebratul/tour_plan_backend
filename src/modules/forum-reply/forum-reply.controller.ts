import { crudController } from '../../utils/crudController';
import { ForumReplyService } from './forum-reply.service';

export const ForumReplyController = crudController(ForumReplyService, 'Reply', 'Replies');
