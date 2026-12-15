import { snapViewport, spreadPins, type MapViewport } from "@/lib/map/spreadPins";

const VIEWPORT: MapViewport = { latitudeDelta: 0.02, longitudeDelta: 0.02, width: 400, height: 800 };
const PIN = 44;

/** Distance of two results on screen, in pixels. */
const px = (a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }) =>
  Math.hypot(
    ((a.longitude - b.longitude) / VIEWPORT.longitudeDelta) * VIEWPORT.width,
    ((a.latitude - b.latitude) / VIEWPORT.latitudeDelta) * VIEWPORT.height,
  );

describe("spreadPins", () => {
  it("moves pins on the same point apart, clear of one another", () => {
    const points = ["a", "b", "c", "d", "e"].map((id) => ({ id, latitude: 47.5, longitude: 19.05 }));
    const out = spreadPins(points, VIEWPORT, PIN);

    const placed = points.map((p) => out.get(p.id)!);
    for (let i = 0; i < placed.length; i++)
      for (let j = i + 1; j < placed.length; j++) expect(px(placed[i], placed[j])).toBeGreaterThanOrEqual(PIN);
  });

  it("leaves a pin alone when nothing covers it", () => {
    const out = spreadPins(
      [
        { id: "a", latitude: 47.5, longitude: 19.05 },
        { id: "b", latitude: 47.51, longitude: 19.06 },
      ],
      VIEWPORT,
      PIN,
    );

    expect(out.get("a")).toEqual({ latitude: 47.5, longitude: 19.05 });
    expect(out.get("b")).toEqual({ latitude: 47.51, longitude: 19.06 });
  });

  it("places the same pins the same way whatever order they come in", () => {
    const points = ["c", "a", "b"].map((id) => ({ id, latitude: 47.5, longitude: 19.05 }));
    const once = spreadPins(points, VIEWPORT, PIN);
    const again = spreadPins([...points].reverse(), VIEWPORT, PIN);

    for (const p of points) expect(again.get(p.id)).toEqual(once.get(p.id));
  });

  it("works before the map has reported its size", () => {
    const out = spreadPins(
      [
        { id: "a", latitude: 47.5, longitude: 19.05 },
        { id: "b", latitude: 47.5, longitude: 19.05 },
      ],
      null,
      PIN,
    );

    expect(out.get("a")).not.toEqual(out.get("b"));
  });
});

describe("snapViewport", () => {
  const vp = { latitudeDelta: 0.03, longitudeDelta: 0.06, width: 400, height: 700 };

  it("rounds the span up to a power of two, keeping the map's proportions", () => {
    const snapped = snapViewport(vp);
    expect(snapped.latitudeDelta).toBe(2 ** Math.ceil(Math.log2(0.03)));
    expect(snapped.latitudeDelta).toBeGreaterThanOrEqual(vp.latitudeDelta);
    expect(snapped.latitudeDelta).toBeLessThan(vp.latitudeDelta * 2);
    expect(snapped.longitudeDelta / snapped.latitudeDelta).toBeCloseTo(2, 10);
  });

  it("gives the same viewport for a small zoom, so the pins stay where they are", () => {
    expect(snapViewport({ ...vp, latitudeDelta: 0.031 }).latitudeDelta).toBe(
      snapViewport(vp).latitudeDelta,
    );
  });
});
