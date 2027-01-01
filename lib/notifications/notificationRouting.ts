import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

/**
 * Shared state between the pieces that decide where a notification leads:
 * the tap handler in app/_layout.tsx, the foreground presentation handler in
 * registerForPushNotifications.ts and the cold-start restore in useLastRoute.
 */

let currentPath: string | null = null;
let openedFromNotification = false;

/** Kept up to date by the root layout on every screen change. */
export function setCurrentPath(path: string) {
  currentPath = path;
}

/**
 * A tap on a notification decides where the app opens, so the "put the user
 * back where they were" restore must not run over it. Set as soon as a tap is
 * seen, before the navigation itself, which waits for the router.
 */
export function markOpenedFromNotification() {
  openedFromNotification = true;
}

export function wasOpenedFromNotification() {
  return openedFromNotification;
}

export function notificationUrl(notification: Notifications.Notification): string | null {
  const data = notification.request.content.data as Record<string, unknown> | undefined;
  const url = data?.url;
  return typeof url === "string" && url.startsWith("/") ? url : null;
}

/** Conversations update live, so a banner for the one on screen is only noise. */
const LIVE_SCREENS = [/^\/chat\/[^/]+$/, /^\/group\/[^/]+$/];

export function isAboutCurrentScreen(notification: Notifications.Notification): boolean {
  const url = notificationUrl(notification);
  return !!url && url === currentPath && LIVE_SCREENS.some((re) => re.test(url));
}

/**
 * Takes a conversation's notifications out of the tray once it is opened:
 * whatever they said is on screen now, and a stack of read messages left
 * behind is what makes notifications from one person pile up.
 */
export async function dismissNotificationsFor(path: string) {
  if (Platform.OS === "web" || !LIVE_SCREENS.some((re) => re.test(path))) return;
  try {
    const presented = await Notifications.getPresentedNotificationsAsync();
    await Promise.all(
      presented
        .filter((n) => notificationUrl(n) === path)
        .map((n) => Notifications.dismissNotificationAsync(n.request.identifier)),
    );
  } catch {
    // Cosmetic: a tray left as it was is no reason to bother anyone.
  }
}

/**
 * How to go to a notification's page from the current one: already there is
 * staying put; another page of the same kind (one chat to another) replaces it,
 * because those screens read their id from the global params and a second copy
 * stacked on the first would make both show the new one; anything else is
 * pushed, so back returns to where the user was.
 */
export function navigationFor(from: string | null, to: string): "stay" | "replace" | "push" {
  if (from === to) return "stay";
  const section = (p: string) => p.split("/")[1] ?? "";
  if (from && section(from) === section(to) && section(to) !== "") return "replace";
  return "push";
}
