import type { LocalizedText } from '../../types/common';

export interface RoomInput {
  hotelId: string;
  title: LocalizedText;
  type: string;
  capacity: number;
  bedCount: number;
  pricePerNight: number;
  totalUnits: number;
  amenities: string[];
  images: string[];
  videos: string[];
}

export interface Availability {
  roomId: string;
  totalUnits: number;
  bookedUnits: number;
  available: number;
}
