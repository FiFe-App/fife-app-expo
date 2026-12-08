/**
 * The category of a biznisz, and its icon as a setting of its own: picking a
 * category brings that category's default icon, which the author can swap for
 * another from a list — and a later change of category keeps the swapped one.
 */
import { fireEvent, screen, waitFor } from "@testing-library/react-native";

jest.mock("expo-router", () => require("@/test-utils/mocks/expo-router"));
jest.mock("@/components/MapSelector/MapSelector", () => {
  const { View } = require("react-native");
  return { __esModule: true, default: View };
});
jest.mock("@/components/mapView/FiFeMap", () => {
  const { View } = require("react-native");
  return { __esModule: true, default: View };
});
jest.mock("@/components/mapView/mapView", () => {
  const { View } = require("react-native");
  return { __esModule: true, Marker: View };
});
jest.mock("@/components/buziness/BuzinessMediaUpload", () => {
  const { View } = require("react-native");
  return { __esModule: true, default: View };
});
jest.mock("@/components/buziness/ContactEditScreen", () => {
  const { View } = require("react-native");
  return { __esModule: true, default: View };
});
jest.mock("@/hooks/useMyLocation", () => ({
  useMyLocation: () => ({ myLocation: null }),
}));
jest.mock("@/hooks/useNotificationPrefs", () => ({
  DEFAULT_NOTIFICATION_PREFS: {},
  useNotificationPrefs: () => ({
    prefs: { aiEnhance: false },
    hydrated: true,
    setPref: jest.fn(),
  }),
}));

import BuzinessEditScreen from "@/components/buziness/BuzinessEditScreen";
import { login } from "@/redux/reducers/userReducer";
import { __resetRouter } from "@/test-utils/mocks/expo-router";
import { __resetSupabase, __setTableRows } from "@/test-utils/mocks/supabase";
import {
  createTestStore,
  renderWithProviders,
} from "@/test-utils/renderWithProviders";

const glyphs: Record<string, number> = require("@expo/vector-icons/build/vendor/react-native-vector-icons/glyphmaps/MaterialCommunityIcons.json");

/** The icon name the editor's big preview is drawing right now, read back from its glyph. */
const previewIcon = () => {
  // Icons are hidden from accessibility, which the default queries respect.
  const preview = screen.getByTestId("buziness-icon-preview", { includeHiddenElements: true });
  const glyph = [preview.props.children].flat().join("");
  return Object.keys(glyphs).find((name) => String.fromCodePoint(glyphs[name]) === glyph);
};

const renderEditor = async () => {
  const store = createTestStore();
  store.dispatch(login("me"));
  await renderWithProviders(<BuzinessEditScreen />, { store });
};

beforeEach(() => {
  __resetRouter();
  __resetSupabase();
  __setTableRows("buziness", { data: [], error: null });
  __setTableRows("contacts", { data: [], error: null });
});

describe("biznisz editor / category and icon", () => {
  it("cannot change the icon before a category is picked", async () => {
    await renderEditor();

    expect(
      screen.getByTestId("buziness-icon-change").props.accessibilityState?.disabled,
    ).toBe(true);
  });

  it("gives the category's default icon when a category is picked", async () => {
    await renderEditor();

    await fireEvent.press(screen.getByTestId("category-kert"));

    await waitFor(() => expect(previewIcon()).toBe("sprout"));
  });

  it("lets the author pick another icon from the list, and go back to the default", async () => {
    await renderEditor();
    await fireEvent.press(screen.getByTestId("category-kert"));

    await fireEvent.press(screen.getByTestId("buziness-icon-change"));
    await fireEvent.press(await screen.findByTestId("icon-option-tree", { includeHiddenElements: true }));
    await waitFor(() => expect(previewIcon()).toBe("tree"));

    await fireEvent.press(screen.getByTestId("buziness-icon-reset"));
    await waitFor(() => expect(previewIcon()).toBe("sprout"));
  });

  it("follows a new category while the icon is still the default", async () => {
    await renderEditor();
    await fireEvent.press(screen.getByTestId("category-kert"));
    await fireEvent.press(screen.getByTestId("category-allatok"));

    await waitFor(() => expect(previewIcon()).toBe("paw"));
  });

  it("keeps an icon the author picked when the category changes", async () => {
    await renderEditor();
    await fireEvent.press(screen.getByTestId("category-kert"));
    await fireEvent.press(screen.getByTestId("buziness-icon-change"));
    await fireEvent.press(await screen.findByTestId("icon-option-tree", { includeHiddenElements: true }));

    await fireEvent.press(screen.getByTestId("category-allatok"));

    await waitFor(() => expect(previewIcon()).toBe("tree"));
  });
});
