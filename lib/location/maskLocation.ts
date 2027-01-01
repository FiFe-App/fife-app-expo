/**
 * The home place of a profile and the place of a request are never stored exactly: they are
 * moved to the centre of a ~500 m grid cell. The server does this to every write
 * (public.mask_location, in supabase/migrations/20261215120000_mask_profile_location.sql); the
 * app does the same before sending, so the exact point does not even leave the phone. Keep the
 * two formulas the same.
 */
export const MASK_CELL_METERS = 500;
const METERS_PER_DEGREE_LATITUDE = 111320;
const LAT_STEP = MASK_CELL_METERS / METERS_PER_DEGREE_LATITUDE;

export interface LatLng {
  latitude: number;
  longitude: number;
}

/** The centre of the ~500 m cell the point is in. Idempotent: a centre stays where it is. */
export function maskLocation({ latitude, longitude }: LatLng): LatLng {
  const latC = Math.floor(latitude / LAT_STEP) * LAT_STEP + LAT_STEP / 2;
  const lngStep = LAT_STEP / Math.max(Math.cos((latC * Math.PI) / 180), 0.01);
  const lngC = Math.floor(longitude / lngStep) * lngStep + lngStep / 2;
  return { latitude: latC, longitude: lngC };
}
