/** What the map shows: its span in degrees and its size on screen. */
export interface MapViewport {
  latitudeDelta: number;
  longitudeDelta: number;
  width: number;
  height: number;
}

export interface PinPoint {
  id: string;
  latitude: number;
  longitude: number;
}

/**
 * The viewport to spread the pins by: its span rounded up to a power of two. The pins then move
 * only when the zoom crosses a step, not on every little zoom: a marker that is moved while the
 * map animates can leave its old picture behind (react-native-maps). Rounded up, so the spread
 * is never tighter than the real zoom needs: the pins are at most twice as far apart, never on
 * top of one another.
 */
export function snapViewport(viewport: MapViewport): MapViewport {
  if (!(viewport.latitudeDelta > 0)) return viewport;
  const latitudeDelta = 2 ** Math.ceil(Math.log2(viewport.latitudeDelta));
  return {
    ...viewport,
    latitudeDelta,
    longitudeDelta: viewport.longitudeDelta * (latitudeDelta / viewport.latitudeDelta),
  };
}

/** A guess for before the map has reported itself: a city district on a phone screen. */
const DEFAULT_VIEWPORT: MapViewport = { latitudeDelta: 0.05, longitudeDelta: 0.05, width: 400, height: 700 };

/** The most pins a group is spread into a ring by: a bigger one is drawn as one cluster. */
export const MAX_RING = 6;

/** A group too big for a ring: one bubble with its count, at the group's centre. */
export interface PinCluster {
  /** Stable while the group stays the same: its first member (by id) and its size. */
  id: string;
  latitude: number;
  longitude: number;
  memberIds: string[];
  /** Where its members really are: a span of zero means they share one point (one cell). */
  bounds: { minLatitude: number; maxLatitude: number; minLongitude: number; maxLongitude: number };
}

export interface PinLayout {
  /** Where each pin that is drawn on its own goes (members of a cluster are not in it). */
  positions: Map<string, { latitude: number; longitude: number }>;
  clusters: PinCluster[];
}

/**
 * Lays the pins out so none covers another.
 *
 * Profiles are stored as the centre of a ~500 m cell (lib/location/maskLocation.ts), so the
 * fifék of one neighbourhood share one point exactly, and at a city-wide zoom nearby cells
 * overlap too. Grouping is done in screen pixels, from the viewport: two pins whose centres are
 * closer than `minGapPx` are one group. A small group's pins go round its centre on a ring wide
 * enough for them not to touch; a group of more than `maxRing` would make a ring as big as the
 * map, so it is one cluster instead. Deterministic (ordered by id), so the pins do not reshuffle
 * between renders, only when the zoom changes.
 */
export function layoutPins(
  points: PinPoint[],
  viewport: MapViewport | null,
  pinPx = 44,
  maxRing = MAX_RING,
): PinLayout {
  const vp = viewport && viewport.width > 0 && viewport.height > 0 ? viewport : DEFAULT_VIEWPORT;
  const degPerPxY = vp.latitudeDelta / vp.height;
  const degPerPxX = vp.longitudeDelta / vp.width;
  const minGapPx = pinPx + 4;

  const sorted = [...points].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const groups: { x: number; y: number; members: PinPoint[] }[] = [];
  for (const point of sorted) {
    const x = point.longitude / degPerPxX;
    const y = -point.latitude / degPerPxY;
    const group = groups.find((g) => Math.hypot(g.x - x, g.y - y) < minGapPx);
    if (group) {
      group.members.push(point);
      // The centre follows the members, so a group does not drift towards its first pin.
      const n = group.members.length;
      group.x += (x - group.x) / n;
      group.y += (y - group.y) / n;
    } else {
      groups.push({ x, y, members: [point] });
    }
  }

  const positions = new Map<string, { latitude: number; longitude: number }>();
  const clusters: PinCluster[] = [];
  for (const group of groups) {
    const n = group.members.length;
    if (n === 1) {
      const [only] = group.members;
      positions.set(only.id, { latitude: only.latitude, longitude: only.longitude });
      continue;
    }
    if (n > maxRing) {
      const latitudes = group.members.map((m) => m.latitude);
      const longitudes = group.members.map((m) => m.longitude);
      clusters.push({
        id: `cluster:${group.members[0].id}:${n}`,
        latitude: -group.y * degPerPxY,
        longitude: group.x * degPerPxX,
        memberIds: group.members.map((m) => m.id),
        bounds: {
          minLatitude: Math.min(...latitudes),
          maxLatitude: Math.max(...latitudes),
          minLongitude: Math.min(...longitudes),
          maxLongitude: Math.max(...longitudes),
        },
      });
      continue;
    }
    // Neighbours on the ring are 2·R·sin(π/n) apart: R is chosen for that to clear a pin.
    const radiusPx = Math.max(pinPx * 0.65, (minGapPx / 2) / Math.sin(Math.PI / n));
    group.members.forEach((member, i) => {
      const angle = -Math.PI / 2 + (2 * Math.PI * i) / n;
      const x = group.x + radiusPx * Math.cos(angle);
      const y = group.y + radiusPx * Math.sin(angle);
      positions.set(member.id, { latitude: -y * degPerPxY, longitude: x * degPerPxX });
    });
  }
  return { positions, clusters };
}

/** Every pin spread on a ring, however many share a spot (no clusters). */
export function spreadPins(
  points: PinPoint[],
  viewport: MapViewport | null,
  pinPx = 44,
): Map<string, { latitude: number; longitude: number }> {
  return layoutPins(points, viewport, pinPx, Infinity).positions;
}
