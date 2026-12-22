import { catchAsync } from '../../utils/catchAsync';
import { crudController } from '../../utils/crudController';
import { sendResponse } from '../../utils/sendResponse';
import { MenuItemService } from './menu-item.service';

export const MenuItemController = {
  ...crudController(MenuItemService, 'Menu item'),
  setToday: catchAsync(async (req, res) =>
    sendResponse(res, { message: "Today's menu updated", data: await MenuItemService.setToday(String(req.params.id), req.body, req.user!) }),
  ),
};
