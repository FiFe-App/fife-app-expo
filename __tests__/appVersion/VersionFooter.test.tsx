import AsyncStorage from "@react-native-async-storage/async-storage";
import { screen, waitFor } from "@testing-library/react-native";

import VersionFooter from "@/components/version/VersionFooter";
import { __resetSupabase, supabase } from "@/test-utils/mocks/supabase";
import { renderWithProviders } from "@/test-utils/renderWithProviders";

jest.mock("expo-constants", () => ({
  __esModule: true,
  default: { expoConfig: { version: "1.0.1" } },
}));

const row = (status: string, latest = "1.2.0") => ({
  data: [
    {
      status,
      min_version: "1.1.0",
      latest_version: latest,
      update_url: "https://play.google.com/store/apps/details?id=com.fife.app",
      message: null,
    },
  ],
  error: null,
});

beforeEach(async () => {
  __resetSupabase();
  await AsyncStorage.clear();
});

// The footer only names the build. Whether it is current is said by the update
// card and the blocking screen (UpdateAvailableCard, UpdateRequiredScreen); the
// status lines that used to sit here were taken out on purpose.
describe("VersionFooter", () => {
  it("names the version this build is running", async () => {
    supabase.rpc.mockResolvedValue(row("ok"));

    await renderWithProviders(<VersionFooter />);

    expect(screen.getByText("FiFe App 1.0.1")).toBeTruthy();
  });

  it("still names it when a newer release exists or the server cannot be reached", async () => {
    supabase.rpc.mockResolvedValue(row("update_available"));
    await renderWithProviders(<VersionFooter />);
    await waitFor(() => expect(supabase.rpc).toHaveBeenCalled());
    expect(screen.getByText("FiFe App 1.0.1")).toBeTruthy();

    supabase.rpc.mockResolvedValue({ data: null, error: { message: "offline" } });
    await renderWithProviders(<VersionFooter />);
    expect(screen.getAllByText("FiFe App 1.0.1").length).toBeGreaterThan(0);
  });
});
