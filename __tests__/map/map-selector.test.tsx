/**
 * The place picker (MapSelector): the same buttons as the search map, and a locate button that
 * goes to where the device is and puts the point there, rather than back to the place the profile
 * already had.
 */
import { fireEvent, screen, waitFor } from "@testing-library/react-native";

jest.mock("expo-router", () => require("@/test-utils/mocks/expo-router"));
jest.mock("expo-location", () => ({
  getForegroundPermissionsAsync: jest.fn(async () => ({ granted: true })),
  requestForegroundPermissionsAsync: jest.fn(async () => ({ granted: true })),
  getCurrentPositionAsync: jest.fn(async () => ({ coords: { latitude: 47.6, longitude: 19.2 } })),
}));
jest.mock("@/components/mapView/FiFeMap", () => {
  const React = require("react");
  const { View } = require("react-native");
  const FiFeMap = React.forwardRef(({ children }: { children?: React.ReactNode }, ref: unknown) => {
    React.useImperativeHandle(ref, () => ({ animateToRegion: jest.fn(), getCamera: jest.fn(async () => ({})) }));
    return <View>{children}</View>;
  });
  FiFeMap.displayName = "FiFeMap";
  return FiFeMap;
});
jest.mock("@/components/mapView/mapView", () => ({ Marker: () => null, Circle: () => null }));

import * as Location from "expo-location";

import MapSelector from "@/components/MapSelector/MapSelector";
import { login, setLocation } from "@/redux/reducers/userReducer";
import { createTestStore, renderWithProviders } from "@/test-utils/renderWithProviders";

const withProfilePlace = () => {
  const store = createTestStore();
  store.dispatch(login("me"));
  store.dispatch(setLocation({ latitude: 47.5, longitude: 19.05, radius: 20 }));
  return store;
};

describe("MapSelector", () => {
  it("has the search map's buttons", async () => {
    await renderWithProviders(<MapSelector setData={jest.fn()} setOpen={jest.fn()} markerOnly searchEnabled={false} />, {
      store: withProfilePlace(),
    });

    expect(screen.getByTestId("map-locate")).toBeTruthy();
    expect(screen.getByTestId("map-zoom-in")).toBeTruthy();
    expect(screen.getByTestId("map-zoom-out")).toBeTruthy();
  });

  it("puts the point where the device is, not where the profile's place was", async () => {
    const setData = jest.fn();
    await renderWithProviders(<MapSelector setData={setData} setOpen={jest.fn()} markerOnly searchEnabled={false} />, {
      store: withProfilePlace(),
    });

    await fireEvent.press(screen.getByTestId("map-locate"));
    await waitFor(() => expect(Location.getCurrentPositionAsync).toHaveBeenCalled());
    await fireEvent.press(screen.getByText("Kiválasztás"));

    expect(setData).toHaveBeenCalledWith(
      expect.objectContaining({ location: { latitude: 47.6, longitude: 19.2 } }),
    );
  });

  it("falls back to the profile's place when the device may not tell", async () => {
    (Location.requestForegroundPermissionsAsync as jest.Mock).mockResolvedValueOnce({ granted: false });
    const setData = jest.fn();
    await renderWithProviders(<MapSelector setData={setData} setOpen={jest.fn()} markerOnly searchEnabled={false} />, {
      store: withProfilePlace(),
    });

    await fireEvent.press(screen.getByTestId("map-locate"));
    await fireEvent.press(screen.getByText("Kiválasztás"));

    await waitFor(() =>
      expect(setData).toHaveBeenCalledWith(
        expect.objectContaining({ location: { latitude: 47.5, longitude: 19.05 } }),
      ),
    );
  });
});
