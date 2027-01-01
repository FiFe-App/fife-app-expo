import { maskLocation } from "@/lib/location/maskLocation";

/** Metres between two points (equirectangular, plenty at this scale). */
const metres = (a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }) => {
  const lat = ((a.latitude + b.latitude) / 2) * (Math.PI / 180);
  const dy = (a.latitude - b.latitude) * 111320;
  const dx = (a.longitude - b.longitude) * 111320 * Math.cos(lat);
  return Math.hypot(dx, dy);
};

describe("maskLocation", () => {
  const home = { latitude: 47.497913, longitude: 19.040236 };

  it("moves the point to the centre of its ~500 m cell, never far", () => {
    const masked = maskLocation(home);

    expect(masked).not.toEqual(home);
    // Half the diagonal of a 500 m cell is ~354 m.
    expect(metres(masked, home)).toBeLessThan(360);
  });

  it("is idempotent: a centre stays where it is", () => {
    const masked = maskLocation(home);

    expect(maskLocation(masked).latitude).toBeCloseTo(masked.latitude, 12);
    expect(maskLocation(masked).longitude).toBeCloseTo(masked.longitude, 12);
  });

  it("gives the same place for the houses of one neighbourhood", () => {
    const masked = maskLocation(home);
    const nextDoor = maskLocation({ latitude: masked.latitude + 0.0005, longitude: masked.longitude - 0.0005 });

    expect(nextDoor).toEqual(masked);
  });

  it("follows the server's formula (public.mask_location)", () => {
    // Worked by hand from the SQL: lat_step = 500 / 111320.
    const latStep = 500 / 111320;
    const latC = Math.floor(home.latitude / latStep) * latStep + latStep / 2;
    const lngStep = latStep / Math.cos((latC * Math.PI) / 180);
    const lngC = Math.floor(home.longitude / lngStep) * lngStep + lngStep / 2;

    expect(maskLocation(home)).toEqual({ latitude: latC, longitude: lngC });
  });
});
