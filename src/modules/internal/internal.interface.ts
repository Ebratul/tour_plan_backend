export interface KnowledgeChunkSource {
  id: string;
  type: 'destination' | 'attraction' | 'food' | 'hotel' | 'restaurant' | 'kitchen' | 'shop' | 'doc';
  title: string;
  text: string;
  href?: string;
}
