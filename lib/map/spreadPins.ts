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

/**
 * Moves pins that would cover one another apart, onto a small ring around where they are.
 *
 * Profiles are stored as the centre of a ~500 m cell (lib/location/maskLocation.ts), so the
 * fifék of one neighbourhood share one point exactly, and at a city-wide zoom nearby cells
 * overlap too. Grouping is done in screen pixels, from the viewport: two pins whose centres are
 * closer than `minGapPx` are one group, and a group's pins go round its centre on a ring wide
 * enough for them not to touch. Deterministic (ordered by id), so the pins do not reshuffle
 * between renders, only when the zoom changes.
 */
export function spreadPins(
  points: PinPoint[],
  viewport: MapViewport | null,
  pinPx = 44,
): Map<string, { latitude: number; longitude: number }> {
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

  const result = new Map<string, { latitude: number; longitude: number }>();
  for (const group of groups) {
    const n = group.members.length;
    if (n === 1) {
      const [only] = group.members;
      result.set(only.id, { latitude: only.latitude, longitude: only.longitude });
      continue;
    }
    // Neighbours on the ring are 2·R·sin(π/n) apart: R is chosen for that to clear a pin.
    const radiusPx = Math.max(pinPx * 0.65, (minGapPx / 2) / Math.sin(Math.PI / n));
    group.members.forEach((member, i) => {
      const angle = -Math.PI / 2 + (2 * Math.PI * i) / n;
      const x = group.x + radiusPx * Math.cos(angle);
      const y = group.y + radiusPx * Math.sin(angle);
      result.set(member.id, { latitude: -y * degPerPxY, longitude: x * degPerPxX });
    });
  }
  return result;
}
