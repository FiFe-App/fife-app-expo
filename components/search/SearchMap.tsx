import MyLocationIcon from "@/assets/images/myLocationIcon";
import { modeTokens, useAppTheme } from "@/assets/theme";
import { useAppMode } from "@/lib/mode/appMode";
import { useMyLocation } from "@/hooks/useMyLocation";
import { useDeviceLocate } from "@/hooks/useDeviceLocate";
import { useMapCamera } from "@/hooks/useMapCamera";
import { useEffect, useRef, type ReactNode } from "react";
import type { MapViewport } from "@/lib/map/spreadPins";
import type { Region } from "../mapView/mapView";
import { ScrollView, StyleSheet, View } from "react-native";
import { Button } from "react-native-paper";
import FiFeMap from "../mapView/FiFeMap";
import { MapControls, MapOverlay } from "../mapView/MapControls";
import { Marker } from "../mapView/mapView";

/** The area the map shows, as "search around here" hands it on. */
export interface MapArea {
  latitude: number;
  longitude: number;
  /** Metres, roughly from the middle to the edge. */
  radius: number;
}

interface SearchMapProps {
  /** The pins: <Marker>s of whichever tab is open. */
  children?: ReactNode;
  /** A tap on the bare map: the selection ends. */
  onBackgroundPress?: () => void;
  /** The quick list item of the picked pin. With it there is no "search around here". */
  card?: ReactNode;
  onSearchHere?: (area: MapArea) => void;
  searchHereLoading?: boolean;
  /**
   * The picked pin: the map moves so it sits in the top centre, clear of the card below. It moves
   * once per pick (a new `key`), not when the pin's drawn place changes: a fife pin is spread off
   * its neighbours anew after every zoom, and following that flew the map back to the pick after
   * each move the user made, while the re-laid pins were being replaced (which left ghost pins).
   */
  focusOn?: { key: string | number; latitude: number; longitude: number } | null;
  /** What the map shows and how big it is, after each move: pins are spread out by it. */
  onViewportChange?: (viewport: MapViewport) => void;
  /**
   * An area to show whole (a cluster's members): the map zooms in on it. A new `request` number
   * asks again, also for the same area.
   */
  zoomTo?: ZoomRequest | null;
}

export interface ZoomRequest {
  request: number;
  minLatitude: number;
  maxLatitude: number;
  minLongitude: number;
  maxLongitude: number;
}

/** The closest a zoom on an area goes (~330 m tall): cells of a few hundred metres stay apart. */
const ZOOM_TO_MIN_LATITUDE_DELTA = 0.003;

/** Where the picked pin rests: this far down from the top of the map (fraction of its height). */
const FOCUS_FROM_TOP = 0.2;
/** How close the map comes to a picked pin (its height in degrees, ~1.7 km): the area round it. */
const FOCUS_LATITUDE_DELTA = 0.015;

/**
 * THE map of the search screen: one instance for every tab, which only changes its pins. It
 * fills the space, and over it lies one overlay (MapOverlay): the map buttons at the bottom
 * right and, under them, the card of the picked pin or "Keress ezen a környéken".
 */
export const SearchMap = ({
  children,
  onBackgroundPress,
  card,
  onSearchHere,
  searchHereLoading,
  focusOn,
  onViewportChange,
  zoomTo,
}: SearchMapProps) => {
  const theme = useAppTheme();
  // On the Mi side the "search here" button is the butter highlight of the screen.
  const highlight = useAppMode() === "mi" ? modeTokens.mi[theme.dark ? "dark" : "light"] : null;
  const { myLocation } = useMyLocation();
  const { mapRef, regionRef, animateTo, zoom, onRegionChangeComplete } = useMapCamera();
  const { located, locate: findMe } = useDeviceLocate();

  // The viewport is the last region the map settled on, on a map of the size it was laid out at.
  const sizeRef = useRef<{ width: number; height: number } | null>(null);
  const reportViewport = () => {
    const region = regionRef.current;
    const size = sizeRef.current;
    if (!onViewportChange || !region || !size) return;
    onViewportChange({
      latitudeDelta: region.latitudeDelta,
      longitudeDelta: region.longitudeDelta,
      width: size.width,
      height: size.height,
    });
  };

  // A picked pin goes to the top centre of the map, and the map comes close to it (never further
  // out than the user already was): the map's centre is put south of the pin, so the pin lands in
  // the upper part, above the card.
  const focusKey = focusOn?.key ?? null;
  useEffect(() => {
    if (focusKey == null || !focusOn) return;
    const { latitude: focusLatitude, longitude: focusLongitude } = focusOn;
    const region = regionRef.current;
    const currentLatitudeDelta = region?.latitudeDelta ?? 0.02;
    const latitudeDelta = Math.min(currentLatitudeDelta, FOCUS_LATITUDE_DELTA);
    // The width keeps the map's proportions.
    const longitudeDelta = (region?.longitudeDelta ?? 0.02) * (latitudeDelta / currentLatitudeDelta);
    animateTo({
      latitude: focusLatitude - latitudeDelta * (0.5 - FOCUS_FROM_TOP),
      longitude: focusLongitude,
      latitudeDelta,
      longitudeDelta,
    });
    // Only a new pick moves the map (focusOn is read as it is at the pick); animateTo only
    // touches refs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusKey]);

  // A cluster's area, shown whole with a margin, in the map's own proportions.
  const zoomRequest = zoomTo?.request;
  useEffect(() => {
    if (!zoomTo) return;
    const region = regionRef.current;
    const ratio = region ? region.longitudeDelta / region.latitudeDelta : 1;
    const latitudeDelta = Math.max(
      (zoomTo.maxLatitude - zoomTo.minLatitude) * 2.5,
      ((zoomTo.maxLongitude - zoomTo.minLongitude) * 2.5) / ratio,
      ZOOM_TO_MIN_LATITUDE_DELTA,
    );
    animateTo({
      latitude: (zoomTo.minLatitude + zoomTo.maxLatitude) / 2,
      longitude: (zoomTo.minLongitude + zoomTo.maxLongitude) / 2,
      latitudeDelta,
      longitudeDelta: latitudeDelta * ratio,
    });
    // Only a new request zooms; animateTo only touches refs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoomRequest]);

  const locate = async () => {
    const coords = await findMe();
    if (!coords) return;
    animateTo({
      latitude: coords.latitude,
      longitude: coords.longitude,
      latitudeDelta: 0.02,
      longitudeDelta: 0.02,
    });
  };

  return (
    <View
      testID="search-map"
      style={styles.container}
      onLayout={(e) => {
        sizeRef.current = { width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height };
        reportViewport();
      }}
    >
      <FiFeMap
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        onPoiClick={() => {
          // no-op: suppress default POI behavior
        }}
        onPress={onBackgroundPress}
        onRegionChangeComplete={(region: Region) => {
          onRegionChangeComplete(region);
          reportViewport();
        }}
        initialCamera={{
          center: {
            latitude: myLocation?.coords.latitude || 47.4979,
            longitude: myLocation?.coords.longitude || 19.0402,
          },
        }}
        showsPointsOfInterests={false}
        showsUserLocation
      >
        {/* The home place first and lowest: it is the centre of a ~500 m cell, the very point the
            fifék of that cell are at, so on top it would take the taps meant for their pins. */}
        {myLocation && (
          <Marker
            coordinate={myLocation.coords}
            style={{ justifyContent: "center", alignItems: "center" }}
            anchor={{ x: 0.5, y: 0.5 }}
            zIndex={0}
            tappable={false}
          >
            <MyLocationIcon style={{ width: 20, height: 20 }} />
          </Marker>
        )}
        {children}
      </FiFeMap>
      <MapOverlay controls={<MapControls located={located} onLocate={locate} onZoom={zoom} />}>
        {card ? (
          <ScrollView
            testID="map-card"
            style={{ width: "100%", flexGrow: 0 }}
            nestedScrollEnabled
            keyboardShouldPersistTaps="handled"
          >
            {card}
          </ScrollView>
        ) : (
          onSearchHere && (
            <Button
              testID="map-search-here"
              mode="elevated"
              buttonColor={highlight?.highlight}
              textColor={highlight?.onHighlight}
              loading={searchHereLoading}
              onPress={() => {
                const region = regionRef.current;
                if (region) {
                  onSearchHere({
                    latitude: region.latitude,
                    longitude: region.longitude,
                    radius: region.latitudeDelta * 55660,
                  });
                } else if (myLocation) {
                  onSearchHere({
                    latitude: myLocation.coords.latitude,
                    longitude: myLocation.coords.longitude,
                    radius: 1000,
                  });
                }
              }}
            >
              Keress ezen a környéken
            </Button>
          )
        )}
      </MapOverlay>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
});

export default SearchMap;
