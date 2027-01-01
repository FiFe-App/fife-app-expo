import { act, fireEvent, screen } from "@testing-library/react-native";

jest.mock("expo-router", () => require("@/test-utils/mocks/expo-router"));
jest.mock("@/lib/notifications/registerForPushNotifications", () => ({
  ensureNotificationPermission: jest.fn().mockResolvedValue(true),
  registerForPushNotificationsAsync: jest.fn().mockResolvedValue(null),
}));
jest.mock("@/lib/notifications/scheduleDailyEmotionReminder", () => ({
  scheduleDailyEmotionReminder: jest.fn().mockResolvedValue(undefined),
  cancelDailyEmotionReminder: jest.fn().mockResolvedValue(undefined),
}));
jest.mock("@/lib/crypto/emotionLogEncryption", () => ({
  encryptEmotionLog: jest.fn().mockResolvedValue({ data: "x", nonce: "y" }),
  decryptEmotionLog: jest.fn(),
}));

import EmotionHistoryScreen, { getTodayDateString } from "@/app/user/emotion-history";
import EmotionCheckCard from "@/components/EmotionCheckCard";
import { getCardTarget } from "@/hooks/useEmotionLog";
import { DEFAULT_NOTIFICATION_PREFS } from "@/hooks/useNotificationPrefs";
import emotionLogsSlice, {
  clearEmotionLogs,
  setEmotionDraft,
  upsertLog,
} from "@/redux/reducers/emotionLogsReducer";
import { login, setNotificationPrefs } from "@/redux/reducers/userReducer";
import { __resetRouter } from "@/test-utils/mocks/expo-router";
import { createTestStore, renderWithProviders } from "@/test-utils/renderWithProviders";

const storeForUser = () => {
  const store = createTestStore();
  store.dispatch(login("me"));
  store.dispatch(setNotificationPrefs({ ...DEFAULT_NOTIFICATION_PREFS, emotionDailyPrompt: true }));
  return store;
};
const draftsOf = (store: ReturnType<typeof createTestStore>) => store.getState().emotionLogs.drafts;

// The evening, when the card on Én home asks about today.
beforeEach(() => {
  __resetRouter();
  jest.useFakeTimers({ now: new Date(2027, 0, 10, 20, 0), doNotFake: ["nextTick", "setImmediate"] });
});
afterEach(() => jest.useRealTimers());

describe("the journal draft", () => {
  it("comes back on the home card after the screen is gone, and goes once saved", async () => {
    const store = storeForUser();
    const { targetDate } = getCardTarget(new Date());
    store.dispatch(setEmotionDraft({ log_date: targetDate, draft: { rate: 3, note: "" } }));

    const first = await renderWithProviders(<EmotionCheckCard />, { store });
    await fireEvent.changeText(screen.getByPlaceholderText(/Írd le milyen napod volt/), "Ma sokat");
    await first.unmount();

    await renderWithProviders(<EmotionCheckCard />, { store });
    expect(screen.getByDisplayValue("Ma sokat")).toBeTruthy();

    await act(async () => {
      fireEvent.press(screen.getByText("Mentés"));
    });
    expect(store.getState().emotionLogs.logs).toMatchObject([{ rate: 3, note: "Ma sokat" }]);
    expect(draftsOf(store)).toEqual({});
  });

  it("opens in the calendar's editor with the text, silently, and goes when typed back", async () => {
    const store = storeForUser();
    const today = getTodayDateString();
    store.dispatch(upsertLog({ log_date: today, rate: 2, note: "mentett" }));
    store.dispatch(setEmotionDraft({ log_date: today, draft: { rate: 2, note: "mentett és több" } }));

    await renderWithProviders(<EmotionHistoryScreen />, { store });
    expect(screen.getByDisplayValue("mentett és több")).toBeTruthy();

    expect(screen.queryByText(/piszkozat/i)).toBeNull();

    await fireEvent.changeText(screen.getByDisplayValue("mentett és több"), "mentett");
    expect(draftsOf(store)).toEqual({});
    expect(screen.getByDisplayValue("mentett")).toBeTruthy();
  });

  it("keeps the editor open when the text is emptied", async () => {
    const store = storeForUser();
    store.dispatch(
      setEmotionDraft({ log_date: getTodayDateString(), draft: { rate: null, note: "a" } }),
    );

    await renderWithProviders(<EmotionHistoryScreen />, { store });
    await fireEvent.changeText(screen.getByDisplayValue("a"), "");

    expect(draftsOf(store)).toEqual({});
    expect(screen.queryByText("Ezen a napon nincs bejegyzés.")).toBeNull();
  });

  it("cannot be saved until an emotion is picked", async () => {
    const store = storeForUser();
    const log_date = getTodayDateString();
    store.dispatch(setEmotionDraft({ log_date, draft: { rate: null, note: "a" } }));

    await renderWithProviders(<EmotionHistoryScreen />, { store });
    expect(screen.getByLabelText("Mentés")).toBeDisabled();

    await act(async () => {
      store.dispatch(setEmotionDraft({ log_date, draft: { rate: 2, note: "a" } }));
    });
    expect(screen.getByLabelText("Mentés")).toBeEnabled();
  });

  it("works on state persisted before drafts existed, and is cleared on logout", () => {
    const { reducer } = emotionLogsSlice;
    const draft = { rate: 1, note: "x" };
    const old = reducer({ logs: [] }, upsertLog({ log_date: "2027-01-01", rate: 1 }));
    const withDraft = reducer(old, setEmotionDraft({ log_date: "2027-01-02", draft }));

    expect(withDraft.drafts).toEqual({ "2027-01-02": draft });
    expect(reducer(withDraft, clearEmotionLogs()).drafts).toEqual({});
  });
});
