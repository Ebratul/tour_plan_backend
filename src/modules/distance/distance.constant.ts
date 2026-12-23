/** Place kinds that can be measured. A place key is `<kind>:<slug or id>`, e.g. `destination:sajek`. */
export const PLACE_KINDS = ['district', 'destination', 'attraction'] as const;

/**
 * Roads in Bangladesh wind around rivers and hills, so road distance is longer than the straight line.
 * 1.35 is a rough average; the API labels the result as approximate.
 */
export const ROAD_FACTOR = 1.35;

/** Rough average road speed (km/h) for the drive-time estimate. */
export const AVG_ROAD_SPEED = 40;
