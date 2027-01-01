import SearchMap from "@/components/search/SearchMap";
import { createTestStore, renderWithProviders } from "@/test-utils/renderWithProviders";

jest.mock("expo-router", () => require("@/test-utils/mocks/expo-router"));
jest.mock("@/lib/supabase/supabase", () => require("@/test-utils/mocks/supabase"));
jest.mock("@/components/mapView/mapView", () => ({ Marker: () => null }));
const mockAnimateToRegion = jest.fn();
jest.mock("@/components/mapView/FiFeMap", () => {
  const React = require("react");
  const { View } = require("react-native");
  const FiFeMap = React.forwardRef(({ children }: { children?: React.ReactNode }, ref: React.Ref<unknown>) => {
    React.useImperativeHandle(ref, () => ({ animateToRegion: mockAnimateToRegion }));
    return <View>{children}</View>;
  });
  FiFeMap.displayName = "FiFeMap";
  return FiFeMap;
});

beforeEach(() => mockAnimateToRegion.mockClear());

describe("SearchMap focus on a pick", () => {
  it("moves once per pick, not when the picked pin is drawn somewhere else", async () => {
    const store = createTestStore();
    const { rerender } = await renderWithProviders(
      <SearchMap focusOn={{ key: "u1", latitude: 47.5, longitude: 19.05 }} />,
      { store },
    );
    expect(mockAnimateToRegion).toHaveBeenCalledTimes(1);

    // The user zoomed and the pins were spread anew: the pick sits a little elsewhere.
    await rerender(<SearchMap focusOn={{ key: "u1", latitude: 47.5003, longitude: 19.0504 }} />);
    expect(mockAnimateToRegion).toHaveBeenCalledTimes(1);

    // Another pick does move the map.
    await rerender(<SearchMap focusOn={{ key: "u2", latitude: 47.51, longitude: 19.06 }} />);
    expect(mockAnimateToRegion).toHaveBeenCalledTimes(2);
    expect(mockAnimateToRegion.mock.calls[1][0].longitude).toBe(19.06);
  });

  it("does not move when nothing is picked", async () => {
    await renderWithProviders(<SearchMap focusOn={null} />, { store: createTestStore() });
    expect(mockAnimateToRegion).not.toHaveBeenCalled();
  });
});
