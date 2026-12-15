import { fireEvent, screen } from "@testing-library/react-native";

import RequestComposerPrompt from "@/components/requests/RequestComposerPrompt";
import { setRequestDraft } from "@/redux/reducers/appReducer";
import { login } from "@/redux/reducers/userReducer";
import { createTestStore, renderWithProviders } from "@/test-utils/renderWithProviders";

jest.mock("expo-router", () => require("@/test-utils/mocks/expo-router"));
jest.mock("@/lib/supabase/supabase", () => require("@/test-utils/mocks/supabase"));

describe("RequestComposerPrompt", () => {
  it("opens the new-request modal when tapped", async () => {
    const store = createTestStore();
    store.dispatch(login("me-uid"));
    await renderWithProviders(<RequestComposerPrompt />, { store });

    await fireEvent.press(screen.getByTestId("request-composer-prompt"));

    expect(store.getState().requests.composer).toEqual({ open: true, initialTitle: "" });
  });

  it("shows the unsent request it would open", async () => {
    const store = createTestStore();
    store.dispatch(login("me-uid"));
    store.dispatch(
      setRequestDraft({ title: "Fűnyírót kölcsönkérnék", description: "", tags: [], circle: null, savedAt: "" }),
    );
    await renderWithProviders(<RequestComposerPrompt />, { store });

    expect(screen.getByText("Piszkozat: Fűnyírót kölcsönkérnék")).toBeTruthy();
    expect(screen.getByLabelText("Félbehagyott kérés folytatása")).toBeTruthy();
  });

  it("is not shown to a signed-out visitor", async () => {
    await renderWithProviders(<RequestComposerPrompt />, { store: createTestStore() });

    expect(screen.queryByTestId("request-composer-prompt")).toBeNull();
  });
});
