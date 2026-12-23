import { Router } from 'express';
import { AuthRouter } from '../modules/auth/auth.router';
import { UserRouter } from '../modules/user/user.router';
import { DistrictRouter } from '../modules/district/district.router';
import { DestinationRouter } from '../modules/destination/destination.router';
import { AttractionRouter } from '../modules/attraction/attraction.router';
import { FamousFoodRouter } from '../modules/famous-food/famous-food.router';
import { HotelRouter } from '../modules/hotel/hotel.router';
import { RoomRouter } from '../modules/room/room.router';
import { HotelBookingRouter } from '../modules/hotel-booking/hotel-booking.router';
import { RestaurantRouter } from '../modules/restaurant/restaurant.router';
import { MenuItemRouter } from '../modules/menu-item/menu-item.router';
import { HomeKitchenRouter } from '../modules/home-kitchen/home-kitchen.router';
import { DishRouter } from '../modules/dish/dish.router';
import { FoodOrderRouter } from '../modules/food-order/food-order.router';
import { ShopRouter } from '../modules/shop/shop.router';
import { ProductRouter } from '../modules/product/product.router';
import { ShopOrderRouter } from '../modules/shop-order/shop-order.router';
import { BusOperatorRouter } from '../modules/bus-operator/bus-operator.router';
import { BusRouter } from '../modules/bus/bus.router';
import { BusTripRouter } from '../modules/bus-trip/bus-trip.router';
import { BusTicketRouter } from '../modules/bus-ticket/bus-ticket.router';
import { KnowledgeRouter } from '../modules/knowledge/knowledge.router';
import { SettingRouter } from '../modules/setting/setting.router';
import { LogRouter } from '../modules/log/log.router';
import { AdminRouter } from '../modules/admin/admin.router';
import { MediaRouter } from '../modules/media/media.router';
import { ChatbotRouter } from '../modules/chatbot/chatbot.router';
import { InternalRouter } from '../modules/internal/internal.router';
import { ChatActionRouter } from '../modules/chat-action/chat-action.router';
import { TourPlanRouter } from '../modules/tour-plan/tour-plan.router';
import { TravelMapRouter } from '../modules/travel-map/travel-map.router';
import { DistanceRouter } from '../modules/distance/distance.router';
import { ReviewRouter } from '../modules/review/review.router';
import { ForumTopicRouter } from '../modules/forum-topic/forum-topic.router';
import { ForumReplyRouter } from '../modules/forum-reply/forum-reply.router';
import { PaymentRouter } from '../modules/payment/payment.router';
import { NotificationRouter } from '../modules/notification/notification.router';

const routes: [string, Router][] = [
  ['/auth', AuthRouter],
  ['/users', UserRouter],
  ['/districts', DistrictRouter],
  ['/destinations', DestinationRouter],
  ['/attractions', AttractionRouter],
  ['/famous-foods', FamousFoodRouter],
  ['/hotels', HotelRouter],
  ['/rooms', RoomRouter],
  ['/hotel-bookings', HotelBookingRouter],
  ['/restaurants', RestaurantRouter],
  ['/menu-items', MenuItemRouter],
  ['/home-kitchens', HomeKitchenRouter],
  ['/dishes', DishRouter],
  ['/food-orders', FoodOrderRouter],
  ['/shops', ShopRouter],
  ['/products', ProductRouter],
  ['/shop-orders', ShopOrderRouter],
  ['/bus-operators', BusOperatorRouter],
  ['/buses', BusRouter],
  ['/bus-trips', BusTripRouter],
  ['/bus-tickets', BusTicketRouter],
  ['/tour-plans', TourPlanRouter],
  ['/travel-map', TravelMapRouter],
  ['/distance', DistanceRouter],
  ['/reviews', ReviewRouter],
  ['/forum-topics', ForumTopicRouter],
  ['/forum-replies', ForumReplyRouter],
  ['/payments', PaymentRouter],
  ['/notifications', NotificationRouter],
  ['/knowledge', KnowledgeRouter],
  ['/settings', SettingRouter],
  ['/logs', LogRouter],
  ['/admin', AdminRouter],
  ['/media', MediaRouter],
  ['/chatbot', ChatbotRouter],
  ['/internal', InternalRouter],
  ['/chat-actions', ChatActionRouter],
];

export const apiRouter = Router();
for (const [path, router] of routes) apiRouter.use(path, router);
