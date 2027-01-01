import { layoutPins, snapViewport, spreadPins, type MapViewport } from "@/lib/map/spreadPins";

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

describe("layoutPins", () => {
  const at = (ids: string[], latitude = 47.5, longitude = 19.05) =>
    ids.map((id) => ({ id, latitude, longitude }));

  it("keeps a ring for a few pins of one spot", () => {
    const layout = layoutPins(at(["a", "b", "c", "d", "e", "f"]), VIEWPORT, PIN);
    expect(layout.clusters).toHaveLength(0);
    expect(layout.positions.size).toBe(6);
  });

  it("with a ring of one, as the fife map uses it, makes any two overlapping pins a cluster", () => {
    const layout = layoutPins(at(["a", "b"]), VIEWPORT, PIN, 1);
    expect(layout.positions.size).toBe(0);
    expect(layout.clusters).toHaveLength(1);
    expect(layout.clusters[0].memberIds).toEqual(["a", "b"]);
    const apart = layoutPins(
      [
        { id: "a", latitude: 47.5, longitude: 19.0 },
        { id: "b", latitude: 47.6, longitude: 19.2 },
      ],
      VIEWPORT,
      PIN,
      1,
    );
    expect(apart.clusters).toHaveLength(0);
    expect(apart.positions.get("a")).toEqual({ latitude: 47.5, longitude: 19.0 });
  });

  it("makes one cluster of more pins than a ring holds, on their spot", () => {
    const layout = layoutPins(at(["a", "b", "c", "d", "e", "f", "g"]), VIEWPORT, PIN);
    expect(layout.positions.size).toBe(0);
    expect(layout.clusters).toHaveLength(1);
    const [cluster] = layout.clusters;
    expect(cluster.memberIds).toEqual(["a", "b", "c", "d", "e", "f", "g"]);
    expect(cluster.latitude).toBeCloseTo(47.5, 9);
    expect(cluster.longitude).toBeCloseTo(19.05, 9);
    // One point: zooming would not part them.
    expect(cluster.bounds.maxLatitude - cluster.bounds.minLatitude).toBe(0);
  });

  it("clusters only the crowded spot, and leaves the pins elsewhere alone", () => {
    const layout = layoutPins(
      [...at(["a", "b", "c", "d", "e", "f", "g", "h"]), { id: "z", latitude: 47.51, longitude: 19.06 }],
      VIEWPORT,
      PIN,
    );
    expect(layout.clusters).toHaveLength(1);
    expect(layout.positions.get("z")).toEqual({ latitude: 47.51, longitude: 19.06 });
  });

  it("gives a cluster of nearby spots their real span, for the map to zoom in on", () => {
    const zoomedOut = { ...VIEWPORT, latitudeDelta: 0.5, longitudeDelta: 0.5 };
    const layout = layoutPins(
      [...at(["a", "b", "c", "d"]), ...at(["e", "f", "g", "h"], 47.505, 19.055)],
      zoomedOut,
      PIN,
    );
    expect(layout.clusters).toHaveLength(1);
    expect(layout.clusters[0].bounds).toEqual({
      minLatitude: 47.5,
      maxLatitude: 47.505,
      minLongitude: 19.05,
      maxLongitude: 19.055,
    });
  });
});
