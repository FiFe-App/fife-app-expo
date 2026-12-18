import { openBrowserAsync } from "expo-web-browser";
import { Linking } from "react-native";

/**
 * Opens a web page (a legal document, a help page) in the in-app browser, and in the phone's own
 * browser when that cannot be done.
 *
 * openBrowserAsync rejects rather than opening anything when another browser session is still
 * being presented, or on an Android phone without a Custom Tabs browser — and an unhandled
 * rejection in an onPress is a tap that does nothing, with nothing to say why. Resolves to whether
 * the page could be opened at all, so the caller can tell the user when it could not.
 */
export async function openExternalUrl(url: string): Promise<boolean> {
  try {
    await openBrowserAsync(url);
    return true;
  } catch (error) {
    console.warn("In-app browser failed, opening the system browser:", error);
  }
  try {
    await Linking.openURL(url);
    return true;
  } catch (error) {
    console.warn("Could not open", url, error);
    return false;
  }
}
