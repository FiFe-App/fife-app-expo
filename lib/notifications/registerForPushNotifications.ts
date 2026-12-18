import { Platform } from "react-native";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import Constants from "expo-constants";
import { isAboutCurrentScreen } from "./notificationRouting";

Notifications.setNotificationHandler({
  handleNotification: async (notification) => {
    // A message from the person whose chat is open shows up in the chat itself.
    const onScreen = isAboutCurrentScreen(notification);
    return {
      // shouldShowAlert is deprecated and split in two; together they are what it
      // used to mean — a heads-up banner plus an entry in the notification list.
      shouldShowBanner: !onScreen,
      shouldShowList: !onScreen,
      shouldPlaySound: !onScreen,
      shouldSetBadge: false,
    };
  },
});

/**
 * Whether the OS grant is already in place, without prompting for it.
 *
 * Asking belongs to the moment the user turns a preference on, not to every app
 * start — so anything that only needs to know (scheduling the daily reminder)
 * asks this rather than ensureNotificationPermission.
 */
export async function hasNotificationPermission(): Promise<boolean> {
  if (Platform.OS === "web") return false;
  const { status } = await Notifications.getPermissionsAsync();
  return status === "granted";
}

/**
 * The user was asked and said no. Never asked ("undetermined") is not a no: the question is still
 * to come, so a reminder that cannot arrive yet is not worth warning about.
 */
export async function notificationPermissionDenied(): Promise<boolean> {
  if (Platform.OS === "web") return false;
  const { status } = await Notifications.getPermissionsAsync();
  return status === "denied";
}

/** The system's permission dialog is on screen (asked from ensureNotificationPermission). */
let permissionRequestInFlight = false;
export const isNotificationPermissionRequestInFlight = () => permissionRequestInFlight;

const grantListeners = new Set<() => void>();
/**
 * Called when the user grants the permission through ensureNotificationPermission, so whatever
 * needed it (the evening reminder) can be armed at once rather than on the next app start.
 */
export function onNotificationPermissionGranted(listener: () => void): () => void {
  grantListeners.add(listener);
  return () => grantListeners.delete(listener);
}

/**
 * Ask for the OS notification permission, if it isn't granted already.
 *
 * One grant covers both remote push and locally scheduled notifications
 * (the daily emotion reminder), so this is separate from token
 * registration: the reminder needs the permission but no Expo token.
 */
export async function ensureNotificationPermission(): Promise<boolean> {
  if (Platform.OS === "web") return false;
  if (!Device.isDevice) {
    console.log("Notifications require a physical device");
    return false;
  }

  if (await hasNotificationPermission()) return true;

  permissionRequestInFlight = true;
  try {
    const { status } = await Notifications.requestPermissionsAsync();
    const granted = status === "granted";
    if (granted) grantListeners.forEach((listener) => listener());
    return granted;
  } finally {
    permissionRequestInFlight = false;
  }
}

export async function registerForPushNotificationsAsync(): Promise<string | null> {
  const granted = await ensureNotificationPermission();
  if (!granted) return null;

  const projectId = Constants.expoConfig?.extra?.eas?.projectId;
  const tokenData = await Notifications.getExpoPushTokenAsync({
    projectId,
  });
  return tokenData.data;
}
