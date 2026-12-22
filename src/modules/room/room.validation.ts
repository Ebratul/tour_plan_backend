import { z } from 'zod';
import { crudSchemas, dateString, idParam, localized, money, urlList } from '../../utils/validation';

export const ROOM_TYPES = ['SINGLE', 'DOUBLE', 'TWIN', 'DELUXE', 'FAMILY', 'SUITE', 'DORM'] as const;

export const RoomValidation = {
  ...crudSchemas({
    hotelId: z.string().min(1),
    title: localized,
    type: z.enum(ROOM_TYPES).default('DOUBLE'),
    capacity: z.coerce.number().int().min(1).max(20),
    bedCount: z.coerce.number().int().min(1).max(10).default(1),
    pricePerNight: money.refine((v) => v > 0, 'Price must be more than 0'),
    totalUnits: z.coerce.number().int().min(1).max(500).default(1),
    amenities: z.array(z.string()).default([]),
    images: urlList,
    videos: urlList,
  }),
  availability: z.object({ params: idParam, query: z.object({ checkIn: dateString, checkOut: dateString }) }),
};
