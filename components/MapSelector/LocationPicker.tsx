import NewMarkerIcon from "@/assets/images/newMarkerIcon";
import { useAppTheme } from "@/assets/theme";
import MapSelector from "@/components/MapSelector/MapSelector";
import containerStyle from "@/components/styles";
import { ThemedView } from "@/components/ThemedView";
import { BorderRadius } from "@/constants/borderRadius";
import { Spacing } from "@/constants/spacing";
import { CircleType } from "@/redux/store.type";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { IconButton, Modal, Portal, SegmentedButtons, Text } from "react-native-paper";
import FiFeMap from "../mapView/FiFeMap";
import { Marker } from "../mapView/mapView";

interface LocationPickerProps {
  /** The picked place; undefined is "Bárhol". */
  value: CircleType | undefined;
  onChange: (circle: CircleType | undefined) => void;
  /** Said under the buttons while "Bárhol" is on, e.g. what having no place means here. */
  anywhereHint?: string;
  /** Height of the small map that shows the picked place. */
  previewHeight?: number;
  testID?: string;
}

const isCircle = (c: unknown): c is CircleType =>
  !!c && typeof c === "object" && "location" in c && "radius" in c;

/**
 * "Bárhol" / "Térképen", the one place picker of the app (new request, biznisz editor, search
 * filters). "Bárhol" clears the place; "Térképen" opens the map picker in a modal of its own.
 * A picked place shows on a small map that only looks: a tap on it, or on its pencil, edits it.
 */
export const LocationPicker = ({
  value,
  onChange,
  anywhereHint,
  previewHeight = 140,
  testID = "location-picker",
}: LocationPickerProps) => {
  const theme = useAppTheme();
  const [mapOpen, setMapOpen] = useState(false);
  const location = value?.location;

  return (
    <View style={{ gap: Spacing.sm }} testID={testID}>
      <SegmentedButtons
        value={!value ? "net" : "map"}
        onValueChange={(v) => {
          if (v === "net") onChange(undefined);
          else setMapOpen(true);
        }}
        buttons={[
          { value: "net", label: "Bárhol", icon: "wifi", testID: `${testID}-anywhere` },
          { value: "map", label: "Térképen", icon: "map-marker", testID: `${testID}-map` },
        ]}
      />

      {location ? (
        <Pressable
          testID={`${testID}-preview`}
          accessibilityRole="button"
          accessibilityLabel="Hely módosítása"
          onPress={() => setMapOpen(true)}
          style={{ borderRadius: BorderRadius.md, overflow: "hidden", height: previewHeight }}
        >
          {/* Only a picture of the place: no panning or zooming, the tap goes to the Pressable. */}
          <View pointerEvents="none" style={{ flex: 1 }}>
            <FiFeMap
              // The camera is only read on mount: a new place gets a new map.
              key={`${location.latitude},${location.longitude}`}
              initialCamera={{ center: location }}
              style={{ width: "100%", height: previewHeight }}
              zoomControlEnabled={false}
              scrollEnabled={false}
              zoomEnabled={false}
              rotateEnabled={false}
              pitchEnabled={false}
              toolbarEnabled={false}
              // Google Maps on the web reads these (FiFeMap passes `options` through there).
              {...({ options: { gestureHandling: "none", keyboardShortcuts: false, clickableIcons: false } } as object)}
            >
              <Marker coordinate={location} anchor={{ x: 0.5, y: 0.5 }}>
                <NewMarkerIcon width={24} height={24} />
              </Marker>
            </FiFeMap>
          </View>
          <IconButton
            testID={`${testID}-edit`}
            icon="pencil"
            mode="contained"
            size={18}
            accessibilityLabel="Hely módosítása"
            onPress={() => setMapOpen(true)}
            containerColor={theme.colors.surface}
            iconColor={theme.colors.primary}
            style={{ position: "absolute", top: Spacing.xs, right: Spacing.xs, margin: 0 }}
          />
        </Pressable>
      ) : anywhereHint ? (
        <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
          {anywhereHint}
        </Text>
      ) : null}

      <Portal>
        <Modal
          visible={mapOpen}
          onDismiss={() => setMapOpen(false)}
          style={{ alignItems: "center" }}
          contentContainerStyle={[{ width: "90%", height: "90%" }]}
          dismissableBackButton
        >
          <ThemedView style={containerStyle.containerStyle}>
            <MapSelector
              data={value}
              setData={(next) => {
                const c = typeof next === "function" ? next(value) : next;
                if (isCircle(c)) onChange(c);
              }}
              setOpen={setMapOpen}
              searchEnabled
              markerOnly
            />
          </ThemedView>
        </Modal>
      </Portal>
    </View>
  );
};

export default LocationPicker;
