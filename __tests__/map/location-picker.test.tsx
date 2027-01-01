/**
 * The app's one place picker (LocationPicker): "Bárhol" clears the place, a picked place shows on
 * a small map, and its pencil opens the map picker.
 */
import { fireEvent, screen } from "@testing-library/react-native";

jest.mock("expo-router", () => require("@/test-utils/mocks/expo-router"));
jest.mock("@/components/mapView/FiFeMap", () => {
  const { View } = require("react-native");
  const FiFeMap = ({ children }: { children?: React.ReactNode }) => (
    <View testID="preview-map">{children}</View>
  );
  return FiFeMap;
});
jest.mock("@/components/mapView/mapView", () => ({ Marker: () => null }));
jest.mock("@/components/MapSelector/MapSelector", () => {
  const { Pressable, Text } = require("react-native");
  // "Kiválasztás" picks a fixed place and closes, as the real one does.
  const MapSelector = ({
    setData,
    setOpen,
  }: {
    setData: (c: unknown) => void;
    setOpen: (o: boolean) => void;
  }) => (
    <Pressable
      testID="map-selector"
      onPress={() => {
        setData({ location: { latitude: 47.6, longitude: 19.1 }, radius: 5 });
        setOpen(false);
      }}
    >
      <Text>Kiválasztás</Text>
    </Pressable>
  );
  return MapSelector;
});

import LocationPicker from "@/components/MapSelector/LocationPicker";
import { renderWithProviders } from "@/test-utils/renderWithProviders";

const PLACE = { location: { latitude: 47.5, longitude: 19.04 }, radius: 5 };

describe("LocationPicker", () => {
  it("shows no map and the hint while Bárhol is on", async () => {
    await renderWithProviders(
      <LocationPicker value={undefined} onChange={jest.fn()} anywhereHint="Nincs helyhez kötve." />,
    );

    expect(screen.getByText("Nincs helyhez kötve.")).toBeTruthy();
    expect(screen.queryByTestId("preview-map")).toBeNull();
  });

  it("shows the picked place on a small map with a pencil", async () => {
    await renderWithProviders(<LocationPicker value={PLACE} onChange={jest.fn()} />);

    expect(screen.getByTestId("preview-map")).toBeTruthy();
    expect(screen.getByTestId("location-picker-edit")).toBeTruthy();
  });

  it("clears the place with Bárhol", async () => {
    const onChange = jest.fn();
    await renderWithProviders(<LocationPicker value={PLACE} onChange={onChange} />);

    await fireEvent.press(screen.getByText("Bárhol"));

    expect(onChange).toHaveBeenCalledWith(undefined);
  });

  it("opens the map picker from the pencil and hands back the new place", async () => {
    const onChange = jest.fn();
    await renderWithProviders(<LocationPicker value={PLACE} onChange={onChange} />);

    expect(screen.queryByTestId("map-selector")).toBeNull();
    await fireEvent.press(screen.getByTestId("location-picker-edit"));
    await fireEvent.press(await screen.findByTestId("map-selector"));

    expect(onChange).toHaveBeenCalledWith({ location: { latitude: 47.6, longitude: 19.1 }, radius: 5 });
  });
});
