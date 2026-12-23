import type { LocalizedText } from '../../types/common';
import type { PLACE_KINDS } from './distance.constant';

export type PlaceKind = (typeof PLACE_KINDS)[number];

export interface Place {
  key: string;
  kind: PlaceKind;
  name: LocalizedText;
  /** District the place is in (for districts: the district itself). */
  district: { slug: string; name: LocalizedText };
  lat: number;
  lng: number;
}

export interface BusSummary {
  trips: number;
  minFare: number;
  durationMin: number;
  nextDepartureAt: string | null;
}

export interface DistanceResult {
  from: Place;
  to: Place;
  straightKm: number;
  roadKmApprox: number;
  driveMinApprox: number;
  /** Scheduled buses between the two districts, if any. */
  bus: BusSummary | null;
}
