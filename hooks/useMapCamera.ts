import { useCallback, useRef } from "react";

import type { Camera, Region } from "@/components/mapView/mapView";

/** The smallest a zoom may make the map (degrees of latitude shown): a few dozen metres. */
export const MIN_LATITUDE_DELTA = 0.0003;

/**
 * Moving and zooming a map, shared by the search map and the place picker (MapSelector), so the
 * two have the same buttons doing the same thing. Pass `onRegionChangeComplete` to the map:
 * zoom works on the region it reports.
 */
export function useMapCamera() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const mapRef = useRef<any>(null);
  const regionRef = useRef<Region | null>(null);

  const animateTo = useCallback((region: Region, duration = 400) => {
    regionRef.current = region;
    mapRef.current?.animateToRegion(region, duration);
  }, []);

  // Zoom works on regions, not on the camera: Apple Maps' camera has no `zoom` (it has an
  // altitude), so the camera route silently did nothing on iOS.
  const zoom = useCallback(
    (by: number) => {
      const region = regionRef.current;
      if (region && mapRef.current) {
        const factor = Math.pow(0.5, by);
        animateTo(
          {
            ...region,
            latitudeDelta: Math.max(region.latitudeDelta * factor, MIN_LATITUDE_DELTA),
            longitudeDelta: Math.max(region.longitudeDelta * factor, MIN_LATITUDE_DELTA),
          },
          250,
        );
        return;
      }
      // The map has not reported a region yet: the camera knows its zoom (Google Maps).
      mapRef.current?.getCamera().then((cam: Camera) => {
        if (cam.zoom) cam.zoom += by;
        mapRef.current?.animateCamera(cam);
      });
    },
    [animateTo],
  );

  const onRegionChangeComplete = useCallback((region: Region) => {
    regionRef.current = region;
  }, []);

  return { mapRef, regionRef, animateTo, zoom, onRegionChangeComplete };
}
