import InfoLayer from "@/components/InfoLayer";
import { SplashAnimation } from "@/components/SplashAnimation";
import BottomNavigation from "@/components/navigation/BottomNavigation";
import NewRequestModal from "@/components/requests/NewRequestModal";
import { persistor, store } from "@/redux/store";
import { Stack, usePathname, useRootNavigationState, useRouter, useSegments, type NativeStackHeaderProps } from "expo-router";
import {
  dismissNotificationsFor,
  markOpenedFromNotification,
  navigationFor,
  setCurrentPath,
} from "@/lib/notifications/notificationRouting";
import * as Notifications from "expo-notifications";
import React, { useEffect } from "react";
import { useFonts } from "expo-font";
import { View, StatusBar, useColorScheme, Platform, AppState } from "react-native";
import { PaperProvider } from "react-native-paper";
import { Provider, useSelector, useDispatch } from "react-redux";
import { PersistGate } from "redux-persist/integration/react";
import { ThemedView } from "@/components/ThemedView";
import { getTheme } from "@/assets/theme";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { NavigationBar } from "expo-navigation-bar";
import { KeyboardProvider } from "react-native-keyboard-controller";
import Piazzolla from "@/assets/fonts/Piazzolla.ttf";
import PiazzollaRegular from "@/assets/fonts/Piazzolla-Regular.ttf";
import PiazzollaLight from "@/assets/fonts/Piazzolla-Light.ttf";
import PiazzollaMedium from "@/assets/fonts/Piazzolla-Medium.ttf";
import PiazzollaExtraBold from "@/assets/fonts/Piazzolla-ExtraBold.ttf";
import RedHatText from "@/assets/fonts/RedHatText.ttf";
import RedHatTextRegular from "@/assets/fonts/RedHatText-Regular.ttf";
import RedHatTextLight from "@/assets/fonts/RedHatText-Light.ttf";
import RedHatTextMedium from "@/assets/fonts/RedHatText-Medium.ttf";
import RedHatTextBold from "@/assets/fonts/RedHatText-Bold.ttf";
import { MyAppbar } from "@/components/MyAppBar";
import FakeSearchInput from "@/components/FakeSearchInput";
import { RootState } from "@/redux/store";
import { SearchMode } from "@/redux/store.type";
import { setLocation, logout, setNotificationPrefs, setMessagingEnabled } from "@/redux/reducers/userReducer";
import { fetchMessagingEnabled } from "@/lib/chat/messagingContact";
import { clearEmotionLogs } from "@/redux/reducers/emotionLogsReducer";
import { clearChatReadState, clearDrafts, setUnreadCounts } from "@/redux/reducers/chatReducer";
import { fetchUnreadCounts } from "@/lib/chat/fetchUnreadCounts";
import { supabase } from "@/lib/supabase/supabase";
import { registerForPushNotificationsAsync } from "@/lib/notifications/registerForPushNotifications";
import { useDailyEmotionReminder } from "@/hooks/useDailyEmotionReminder";
import { useLastRoute } from "@/hooks/useLastRoute";
import { setStatusBarColor } from "@/redux/reducers/infoReducer";
import { useEmotionLog } from "@/hooks/useEmotionLog";
import { useUserSettings } from "@/hooks/useUserSettings";
import { useAppVersionGate } from "@/hooks/useAppVersionGate";
import UpdateRequiredScreen from "@/components/version/UpdateRequiredScreen";
import UpdateAvailableCard from "@/components/version/UpdateAvailableCard";
import InAppMessageDialog from "@/components/InAppMessageDialog";
import { emotionAvailable } from "@/constants/emotionTiming";
import { initAnalytics, screenNameFromSegments, trackEvent } from "@/lib/analytics";
import { MODE_HOME, modeForPath } from "@/lib/mode/appMode";
import { useAppLock } from "@/hooks/useAppLock";
import AppLockScreen from "@/components/AppLockScreen";

initAnalytics();

// Resets on hard reload (new JS execution), survives React remounts within the same page load
let splashAlreadyShown = false;

function HomeHeader({ mode = "biznisz" }: { mode?: SearchMode }) {
  return (
    <MyAppbar
      center={<FakeSearchInput mode={mode} />}
      style={{ elevation: 0, shadowOpacity: 0, borderBottomWidth: 0 }}
    />
  );
}

/** The notification taps already acted on in this run (see handleResponse in RootContent). */
const handledNotificationResponses = new Set<string>();

function RootContent() {
  const pathname = usePathname();
  const segments = useSegments();
  const dispatch = useDispatch();
  const deviceColorScheme = useColorScheme(); // Auto-detect device theme
  const userThemePreference = useSelector((state: RootState) => state.user.themePreference);
  const { uid, messagingEnabled } = useSelector((state: RootState) => state.user);
  const lastReadAt = useSelector((state: RootState) => state.chat.lastReadAt);
  const searchView = useSelector((state: RootState) => state.search.view);
  const { statusBarColor, bottomBarColor } = useSelector((state: RootState) => state.info);
  const insets = useSafeAreaInsets();
  const hasInitialized = React.useRef(false);

  // Anonymous screen views, by route pattern ("/user/[uid]"), never the
  // concrete path, which would carry ids.
  const screenName = screenNameFromSegments(segments);
  useEffect(() => {
    trackEvent("screen_view", { screen: screenName, signedIn: !!uid });
  }, [screenName]); // eslint-disable-line react-hooks/exhaustive-deps

  // On first load only, mark as initialized
  useEffect(() => {
    if (!hasInitialized.current) {
      hasInitialized.current = true;
    }
  }, []);

  const { syncPendingLogs, loadFromServer } = useEmotionLog();
  useDailyEmotionReminder();
  // Android kills a backgrounded app for its memory; this is what makes the
  // cold start that follows land where the user left off.
  useLastRoute();
  const { loadFromServer: loadSettings } = useUserSettings();
  const versionGate = useAppVersionGate();
  // The app-zár guards Én mód — the private side with the journal — for a
  // signed-in user. Mi (chat, search, the community) is what people open in
  // public, so it never asks; signed out there is nothing private at all.
  const appLockEnabled = useSelector((state: RootState) => state.app.appLockEnabled);
  const appLock = useAppLock(!!appLockEnabled && !!uid, modeForPath(pathname) === "en");

  // Manage Supabase token auto-refresh and offline sync on foreground
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        supabase.auth.startAutoRefresh();
        if (uid && emotionAvailable) syncPendingLogs();
      } else {
        supabase.auth.stopAutoRefresh();
      }
    });
    return () => sub.remove();
  }, [uid, syncPendingLogs]);

  // Keep Redux auth state in sync with Supabase session
  useEffect(() => {
    // On startup: if Redux's uid doesn't match the actual Supabase session
    // (missing, or belonging to a different account left over from a prior
    // login on this device), clear Redux so we don't show the wrong user.
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (uid && (!session || session.user.id !== uid)) {
        dispatch(logout());
        dispatch(clearEmotionLogs());
        dispatch(clearDrafts());
        dispatch(clearChatReadState());
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") {
        // Refresh token expired or explicit sign-out — clear Redux to match
        dispatch(logout());
        dispatch(clearEmotionLogs());
        dispatch(clearDrafts());
        dispatch(clearChatReadState());
      } else if (uid && session && session.user.id !== uid) {
        // Session belongs to a different account than Redux thinks — resync
        dispatch(logout());
        dispatch(clearEmotionLogs());
        dispatch(clearDrafts());
        dispatch(clearChatReadState());
      }
    });
    return () => subscription.unsubscribe();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid]);

  // Fetch user location from Supabase on mount
  useEffect(() => {
    if (!uid) return;
    supabase.rpc("get_my_profile_location").then(({ data: loc }) => {
      const myLoc = loc?.[0];
      if (!myLoc?.location_wkt) return;
      const match = myLoc.location_wkt.match(/POINT\(([\d.-]+) ([\d.-]+)\)/);
      if (match) {
        dispatch(setLocation({
          latitude: parseFloat(match[2]),
          longitude: parseFloat(match[1]),
          radius: myLoc.location_radius_m ?? 0,
        }));
      }
    });
  }, [uid, dispatch]);

  // `messagingEnabled` is persisted, so a stale value decides whether the chat
  // link shows long before any screen re-checks it. Refresh it on every start.
  useEffect(() => {
    if (!uid) return;
    fetchMessagingEnabled(uid).then((enabled) => {
      if (enabled !== null) dispatch(setMessagingEnabled(enabled));
    });
  }, [uid, dispatch]);

  // Bottom nav shows the unread badge on every tab, not just once the user
  // opens Üzenetek — so it has to be loaded here rather than left to that
  // screen's own focus effect.
  useEffect(() => {
    if (!uid || !messagingEnabled) return;
    fetchUnreadCounts(uid, lastReadAt).then((counts) => {
      if (counts) dispatch(setUnreadCounts(counts));
    });
  }, [uid, messagingEnabled, lastReadAt, dispatch]);

  // Pull the user's settings row on login: mantra, Lusta Lista, theme, saved
  // biznisz and previous searches. Runs on web too. The notification columns of
  // the same row are hydrated by the effect below instead, through the RPC.
  useEffect(() => {
    if (!uid) return;
    loadSettings();
  }, [uid, loadSettings]);

  // Hydrate notification prefs on login, then reconcile the things that
  // live outside the database: the Expo push token (which can be
  // invalidated by a reinstall) and the scheduled local reminder.
  // The prefs themselves are only ever changed through
  // useNotificationPrefs — this effect never writes them.
  useEffect(() => {
    if (!uid) return;
    supabase.rpc("get_my_notification_prefs").then(async ({ data }) => {
      const prefs = data?.[0];
      if (!prefs) return;
      dispatch(setNotificationPrefs({
        notifyPush: prefs.notify_push ?? false,
        notifyEmail: prefs.notify_email ?? true,
        newsletter: prefs.newsletter ?? false,
        emotionDailyPrompt: prefs.emotion_daily_prompt ?? false,
        aiEnhance: prefs.ai_enhance ?? false,
        pushAskedAt: prefs.push_asked_at ?? null,
        emotionPromptAskedAt: prefs.emotion_prompt_asked_at ?? null,
        newsletterAskedAt: prefs.newsletter_asked_at ?? null,
        aiAskedAt: prefs.ai_asked_at ?? null,
      }));
      if (Platform.OS === "web") return;
      if (prefs.notify_push) {
        // Isolated: getting a push token talks to FCM and fails on its own —
        // no network, credentials the build doesn't have. Letting that reject
        // here used to take the daily reminder below down with it, silently,
        // since nothing catches this chain.
        try {
          const token = await registerForPushNotificationsAsync();
          if (token) await supabase.rpc("update_my_push_token", { token });
        } catch (err) {
          console.warn("Push token registration failed:", err);
        }
      }
      // The daily reminder is not armed from here: useDailyEmotionReminder
      // owns the device's schedule and follows the preference this dispatch
      // just hydrated — and keeps following it on every foreground, which is
      // what survives an app update wiping the schedule.
    });
  }, [uid, dispatch]);

  const router = useRouter();
  // Navigating before the root navigator has mounted throws, and a cold start
  // from a notification asks for exactly that: the tap is known before the
  // router is. The page waits here until it can be opened.
  const routerReady = !!useRootNavigationState()?.key;
  const routerReadyRef = React.useRef(false);
  const pendingNotificationUrl = React.useRef<string | null>(null);
  const pathnameRef = React.useRef(pathname);

  const openNotificationUrl = React.useCallback(
    (url: string) => {
      try {
        const how = navigationFor(pathnameRef.current, url);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        if (how === "push") router.push(url as any);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        else if (how === "replace") router.replace(url as any);
      } catch (error) {
        console.warn("Could not open the notification's page:", error);
      }
    },
    [router],
  );

  useEffect(() => {
    const handleResponse = (response: Notifications.NotificationResponse) => {
      // Only a tap on the notification itself opens its page, not a dismissal.
      if (response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
      // A tap that opens the app arrives twice (the listener and the "last response" below), and
      // the last response stays readable for the rest of the run: each one is acted on once, or
      // the evening reminder's "/me" was opened again on top of the home screen.
      const key = `${response.notification.request.identifier}:${response.actionIdentifier}`;
      if (handledNotificationResponses.has(key)) return;
      handledNotificationResponses.add(key);
      try {
        Notifications.clearLastNotificationResponse();
      } catch {
        // Older native module: the identifier check above is enough.
      }
      const data = response.notification.request.content.data as Record<string, unknown> | undefined;
      const url = data?.url;
      if (typeof url === "string" && url.startsWith("/")) {
        // Before anything else: the cold-start restore (useLastRoute) must not
        // carry the user off to last session's screen after this.
        markOpenedFromNotification();
        if (routerReadyRef.current) openNotificationUrl(url);
        else pendingNotificationUrl.current = url;
      }
    };

    if (Platform.OS !== "web") {
      const subscription = Notifications.addNotificationResponseReceivedListener(handleResponse);
      Notifications.getLastNotificationResponseAsync().then((response) => {
        if (response) handleResponse(response);
      }).catch(() => {});
      return () => subscription.remove();
    }
    return undefined;
  }, [openNotificationUrl]);

  // A tap that came in before the router was up is opened as soon as it is.
  useEffect(() => {
    routerReadyRef.current = routerReady;
    const url = pendingNotificationUrl.current;
    if (!routerReady || !url) return;
    pendingNotificationUrl.current = null;
    openNotificationUrl(url);
  }, [routerReady, openNotificationUrl]);

  // The foreground handler needs to know which chat is open, and opening a chat
  // clears that conversation's notifications from the tray.
  useEffect(() => {
    pathnameRef.current = pathname;
    setCurrentPath(pathname);
    if (Platform.OS !== "web") dismissNotificationsFor(pathname);
  }, [pathname]);

  // Load and sync emotion logs on login
  useEffect(() => {
    if (!uid || !emotionAvailable) return;
    loadFromServer();
    syncPendingLogs();
  }, [uid]);

  // Determine if dark mode should be active based on preference
  const isDarkMode =
    userThemePreference === "dark" ||
    (userThemePreference === "auto" && deviceColorScheme === "dark");
  // Én (private) and Mi (community) each get their own palette, so the user
  // can always tell which side of the app they are on.
  // Signed out (login, registration, a shared biznisz page) the app keeps its
  // original look — the login wall is not part of either side.
  const appMode = uid ? modeForPath(pathname) : "en";
  const theme = getTheme(isDarkMode, appMode);

  useEffect(() => {
    if (pathname.includes("csatlakozom") || pathname=="/")
      dispatch(setStatusBarColor(theme.colors.background));
    else
      dispatch(setStatusBarColor(theme.colors.surface));
  }, [isDarkMode, theme.colors.background, theme.colors.surface, bottomBarColor, dispatch, pathname]);

  // On web the app lives in a scroller inside <body>. Mobile browsers show the
  // page's own background wherever their bars collapse or float while scrolling,
  // so paint it in the app's colour rather than +html.tsx's OS-based default,
  // which would flash black at the bottom for a dark-mode phone on a light app.
  const pageBackground = statusBarColor || theme.colors.background;
  useEffect(() => {
    if (Platform.OS !== "web" || typeof document === "undefined") return;
    document.documentElement.style.backgroundColor = pageBackground;
    document.body.style.backgroundColor = pageBackground;
  }, [pageBackground]);

  // A blocked build never reaches the router: an old client talking to a
  // backend it no longer matches is exactly what the gate exists to stop.
  if (versionGate.blocked) {
    return (
      <PaperProvider theme={theme}>
        <StatusBar barStyle={isDarkMode ? "light-content" : "dark-content"} />
        <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }}>
          <UpdateRequiredScreen
            status={versionGate.status}
            currentVersion={versionGate.currentVersion}
            checking={versionGate.checking}
            onRetry={versionGate.recheck}
          />
        </SafeAreaView>
      </PaperProvider>
    );
  }

  // Every tab of the bottom bar leads somewhere only members can open, so a
  // signed-out visitor on a shared biznisz page gets none of it.
  const showBottomNav =
    !!uid && pathname !== "/" && !pathname.includes("projekt") &&
    !pathname.includes("login") &&
    !pathname.includes("password") &&
    !pathname.includes("user/deleted-account") &&
    !pathname.includes("csatlakozom") &&
    !pathname.includes("meghivo") &&
    !pathname.includes("leiratkozas") &&
    pathname !== "/biznisz/new" &&
    !pathname.startsWith("/biznisz/edit");

  return (
    <PaperProvider theme={theme}>
      <StatusBar
        barStyle={isDarkMode ? "light-content" : "dark-content"}
      />
      {/* The bottom bar pads itself by the bottom inset so its own background
          fills the home indicator / gesture area; without it the screen does. */}
      <SafeAreaView
        edges={showBottomNav ? ["top", "left", "right"] : ["top", "left", "right", "bottom"]}
        style={{ flex: 1, backgroundColor: statusBarColor || theme.colors.surface }}
      >
        <ThemedView type="card" style={{ width: "100%", flex: 1, alignContent: "center", backgroundColor: theme.colors.background }}>
          <View style={pathname == "/" ? { flex: 1 } : { maxWidth: 600, width: "100%", flex: 1, alignSelf: "center" }}>
            <InfoLayer />
            <NewRequestModal />

            <Stack
              screenOptions={{
                header: (props: NativeStackHeaderProps) => <MyAppbar title={props.options.title} />,
                // Screens left behind in the stack stop re-rendering until they
                // are shown again. Without it every one of them re-renders when
                // the Én/Mi theme flips, which is most of what makes the
                // switch slow once both sides have been visited.
                freezeOnBlur: true,
              }}
            >
              <Stack.Protected guard={!!uid}>
                <Stack.Screen
                  name="me"
                  options={{ header: () => <HomeHeader /> }}
                />
                <Stack.Screen
                  name="home"
                  options={{ header: () => <HomeHeader /> }}
                />
                <Stack.Screen
                  name="kerelmek/[id]"
                  options={{ title: "Kérés" }}
                />

                <Stack.Screen
                  name="search"
                  // One screen whatever it shows (the chips, queries and filters never route),
                  // so even getting there is a cut, not a slide.
                  options={{ headerShown: true, animation: "none" }}
                />

                <Stack.Screen
                  name="biznisz/new"
                  options={{ title: "Új Biznisz" }}
                />
                <Stack.Screen
                  name="biznisz/edit/[editId]"
                  options={{ title: "Biznisz szerkesztése" }}
                />
                <Stack.Screen
                  name="user/[uid]"
                  options={{ title: "Profil" }}
                />
                <Stack.Screen
                  name="user/edit"
                  options={{ title: "Profilom" }}
                />
                <Stack.Screen
                  name="chats"
                  options={{ title: "Üzeneteid" }}
                />
                <Stack.Screen
                  name="chat/[uid]"
                  options={{ title: "Üzenet" }}
                />
                <Stack.Screen
                  name="chat/beszelgetnek"
                  options={{ title: "Beszélgetnék valakivel" }}
                />
                <Stack.Screen
                  name="group/[id]"
                  options={{ title: "Csoport" }}
                />
                <Stack.Screen
                  name="user/emotion-history"
                  options={{ title: "Napló" }}
                />
                <Stack.Screen
                  name="user/get-help"
                  options={{ title: "Segítség kell?" }}
                />
                <Stack.Screen
                  name="beallitasok"
                  options={{ title: "Beállítások" }}
                />
              </Stack.Protected>
              <Stack.Protected guard={!uid}>

                <Stack.Screen
                  name="login/index"
                  options={{ title: "Bejelentkezés" }}
                />
                <Stack.Screen
                  name="csatlakozom"
                  options={{ headerShown: false, animation: "slide_from_right" }}
                />
                <Stack.Screen
                  name="user/deleted-account"
                  options={{ headerShown: false, title: "Fiók törölve" }}
                />

              </Stack.Protected>
              <Stack.Screen
                name="user/password-reset"
                options={{ title: "Jelszó visszaállítás" }}
              />
              <Stack.Screen
                name="leiratkozas"
                options={{ headerShown: false }}
              />
              {/* Outside both guards on purpose: a biznisz its author marked
                  public can be opened by anyone who has the link, with no
                  account — the page itself asks a visitor to sign in when the
                  biznisz is not public (or does not exist). */}
              <Stack.Screen
                name="biznisz/[id]"
                options={{ title: "Biznisz" }}
              />
              {/* Outside both guards on purpose: an invite link is opened by
                  someone who has no account yet, but a member who taps their
                  own link has to be able to see it too. */}
              <Stack.Screen
                name="meghivo/[uid]"
                options={{ headerShown: false }}
              />
            </Stack>
                        {/* Only inside the app itself — the nudge has no business on the
                public landing page or in the middle of signing up. */}
            {versionGate.updateAvailable && versionGate.status && !!uid &&
              pathname !== "/" && !pathname.includes("csatlakozom") &&
              // It would sit on the map's buttons and card: the search map is no place for it.
              !(pathname === "/search" && searchView === "map") && (
              <UpdateAvailableCard
                status={versionGate.status}
                onDismiss={versionGate.dismissUpdate}
              />
            )}
            {showBottomNav && <BottomNavigation />}
            {!!uid && <InAppMessageDialog />}
          </View>
        </ThemedView>
        <View style={{bottom:0,height:30,width:"100%",backgroundColor:theme.colors.elevation.level1,position:"absolute",zIndex:-1}}/>
        {/* Android's system navigation bar. The app draws edge to edge (Expo SDK 54+), so the bar
            has no colour of its own: what lies under it is its background, and only its buttons
            can be set (setBackgroundColorAsync / setButtonStyleAsync are gone). The buttons follow
            the app's own light/dark choice, not the phone's. */}
        {Platform.OS === "android" && (
          <>
            <NavigationBar style={isDarkMode ? "light" : "dark"} />
            <View
              pointerEvents="none"
              style={{
                position: "absolute",
                bottom: 0,
                width: "100%",
                height: insets.bottom,
                backgroundColor: bottomBarColor || theme.colors.background,
                zIndex: -1,
              }}
            />
          </>
        )}

        {appLock.locked && (
          <AppLockScreen
            onUnlock={appLock.unlock}
            // The lock covers the whole screen, bar included, so it has to
            // offer its own way back to the side that needs no unlocking.
            onLeave={() => router.navigate(MODE_HOME.mi)}
          />
        )}
      </SafeAreaView>
    </PaperProvider>
  );
}

export default function RootLayout() {
  const [splashDone, setSplashDone] = React.useState(splashAlreadyShown);
  // Only the app's own launch screen ("/") gets the splash — a deep link
  // straight into some other route shouldn't get stuck behind it. Captured
  // once so navigating away from "/" afterwards doesn't hide an in-progress
  // splash, and navigating back to "/" later doesn't bring it back.
  const pathname = usePathname();
  const [initialPathname] = React.useState(pathname);
  const colorScheme = useColorScheme();
  const bgColor = colorScheme == "dark" ? "#1e1b16" : colorScheme == "light" ? "#fff5e0" : "transparent";
  const [loaded] = useFonts({
    Piazzolla,
    "Piazzolla-Regular": PiazzollaRegular,
    "Piazzolla-Light": PiazzollaLight,
    "Piazzolla-Medium": PiazzollaMedium,
    "Piazzolla-ExtraBold": PiazzollaExtraBold,
    RedHatText,
    "RedHatText-Regular": RedHatTextRegular,
    "RedHatText-Light": RedHatTextLight,
    "RedHatText-Medium": RedHatTextMedium,
    "RedHatText-Bold": RedHatTextBold,
  });

  if (loaded)
    return (
      <GestureHandlerRootView style={{ flex: 1, backgroundColor: bgColor }}>
        <SafeAreaProvider>
          {/* Tracks the keyboard natively on both platforms, so every
              KeyboardAvoidingView (imported from react-native-keyboard-controller,
              not react-native) and KeyboardAwareModal works the same, edge-to-edge
              Android included. */}
          <KeyboardProvider>
            <Provider store={store}>
              <PersistGate loading={null} persistor={persistor}>
                <RootContent />
                {!splashDone && initialPathname === "/" && (
                  <SplashAnimation onFinished={() => {
                    splashAlreadyShown = true;
                    setSplashDone(true);
                  }} />
                )}
              </PersistGate>
            </Provider>
          </KeyboardProvider>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    );
}
