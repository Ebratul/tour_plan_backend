export interface ChatInput {
  message: string;
  sessionId: string;
  locale: 'en' | 'bn';
}

export interface ChatCard {
  type: 'hotel' | 'bus' | 'food' | 'destination' | 'kitchen';
  id: string;
  title: string;
  subtitle?: string;
  price?: number;
  image?: string;
  href: string;
}

export interface ChatReply {
  reply: string;
  cards: ChatCard[];
  sessionId: string;
}
