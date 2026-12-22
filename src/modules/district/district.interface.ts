import type { LocalizedText } from '../../types/common';

export interface DistrictInput {
  name: LocalizedText;
  slug: string;
  division: string;
  lat: number;
  lng: number;
}
