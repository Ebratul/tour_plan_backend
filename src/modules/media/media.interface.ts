export interface UploadedMedia {
  url: string;
  type: 'image' | 'video';
  name: string;
  size: number;
}
