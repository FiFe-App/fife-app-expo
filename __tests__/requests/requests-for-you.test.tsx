import { fireEvent, screen, waitFor } from "@testing-library/react-native";

import { FOR_ME_HINT } from "@/components/requests/ForMeInfo";
import RequestsForYou from "@/components/requests/RequestsForYou";
import { login, setInterests } from "@/redux/reducers/userReducer";
import { __resetRouter, router } from "@/test-utils/mocks/expo-router";
import { __resetSupabase, __setTableRows, supabase } from "@/test-utils/mocks/supabase";
import { makeRequest } from "@/test-utils/fixtures/requests";
import { createTestStore, renderWithProviders } from "@/test-utils/renderWithProviders";

jest.mock("expo-router", () => require("@/test-utils/mocks/expo-router"));
jest.mock("@/lib/supabase/supabase", () => require("@/test-utils/mocks/supabase"));

const signedIn = () => {
  const store = createTestStore();
  store.dispatch(login("me-uid"));
  return store;
};

beforeEach(() => {
  __resetRouter();
  __resetSupabase();
});

describe("RequestsForYou (community screen strip)", () => {
  it("loads the for_me slice and lists the requests", async () => {
    supabase.rpc.mockResolvedValue({
      data: [makeRequest({ id: 1, title: "Kertészt keresek" }), makeRequest({ id: 2, title: "Fúrógép kell" })],
      error: null,
    });
    await renderWithProviders(<RequestsForYou />, { store: signedIn() });

    await waitFor(() => expect(screen.getByText("Kertészt keresek")).toBeTruthy());
    expect(screen.getByText("Fúrógép kell")).toBeTruthy();
    expect(supabase.rpc).toHaveBeenCalledWith(
      "requests_feed",
      expect.objectContaining({ p_scope: "for_me", p_take: 6 }),
    );
  });

  it("tells the user the list is picked by their interests and bizniszek", async () => {
    supabase.rpc.mockResolvedValue({ data: [], error: null });
    await renderWithProviders(<RequestsForYou />, { store: signedIn() });

    await waitFor(() => expect(screen.getByText(FOR_ME_HINT)).toBeTruthy());
    await fireEvent.press(screen.getByTestId("requests-for-me-hint"));

    expect(router.push).toHaveBeenCalledWith("/user/edit?tab=adatok");
  });

  it("asks for interests or a biznisz when there is nothing to match against", async () => {
    supabase.rpc.mockResolvedValue({ data: [], error: null });
    __setTableRows("buziness", { data: null, error: null, count: 0 });
    await renderWithProviders(<RequestsForYou />, { store: signedIn() });

    await waitFor(() => expect(screen.getByText("Nem tudjuk, mi illik hozzád.")).toBeTruthy());
    await fireEvent.press(screen.getByText("Érdeklődési körök"));
    expect(router.push).toHaveBeenCalledWith("/user/edit?tab=adatok");
    await fireEvent.press(screen.getByText("Új biznisz"));
    expect(router.push).toHaveBeenCalledWith("/biznisz/new");
  });

  it("says nothing fits right now when the user has interests, and invites them to ask", async () => {
    supabase.rpc.mockResolvedValue({ data: [], error: null });
    const store = signedIn();
    store.dispatch(setInterests(["kertészet"]));
    await renderWithProviders(<RequestsForYou />, { store });

    await waitFor(() =>
      expect(screen.getByText("Most nincs hozzád illő kérés a környékeden.")).toBeTruthy(),
    );
    await fireEvent.press(screen.getByText("Kérj te valamit"));

    expect(store.getState().requests.composer).toEqual({ open: true, initialTitle: "" });
  });

  it("opens the Kérések tab of the search from Mind, on the for-you slice", async () => {
    supabase.rpc.mockResolvedValue({ data: [], error: null });
    await renderWithProviders(<RequestsForYou />, { store: signedIn() });

    await fireEvent.press(screen.getByTestId("requests-all"));

    expect(router.push).toHaveBeenCalledWith({
      pathname: "/search",
      params: { mode: "kerelem", scope: "for_me" },
    });
  });

  it("shows the error and not the empty state when the load fails", async () => {
    supabase.rpc.mockResolvedValue({ data: null, error: { message: "boom" } });
    await renderWithProviders(<RequestsForYou />, { store: signedIn() });

    await waitFor(() =>
      expect(screen.getByText("Sajnos hiba történt, próbáld meg később")).toBeTruthy(),
    );
    expect(screen.queryByTestId("requests-for-me-empty")).toBeNull();
  });

  it("renders nothing for a signed-out visitor", async () => {
    await renderWithProviders(<RequestsForYou />, { store: createTestStore() });

    expect(screen.queryByTestId("requests-for-you")).toBeNull();
    expect(supabase.rpc).not.toHaveBeenCalled();
  });
});
