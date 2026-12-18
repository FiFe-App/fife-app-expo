import type * as Notifications from "expo-notifications";

import {
  isAboutCurrentScreen,
  navigationFor,
  notificationUrl,
  setCurrentPath,
} from "@/lib/notifications/notificationRouting";

const withUrl = (url: unknown) =>
  ({ request: { identifier: "x", content: { data: { url } } } }) as unknown as Notifications.Notification;

describe("navigationFor", () => {
  it("stays on the page the notification is about", () => {
    expect(navigationFor("/chat/a", "/chat/a")).toBe("stay");
  });

  it("replaces one chat with another rather than stacking two chat screens", () => {
    expect(navigationFor("/chat/a", "/chat/b")).toBe("replace");
    expect(navigationFor("/biznisz/1", "/biznisz/2")).toBe("replace");
  });

  it("pushes from anywhere else, so back returns there", () => {
    expect(navigationFor("/me", "/chat/a")).toBe("push");
    expect(navigationFor("/", "/user/a")).toBe("push");
    expect(navigationFor(null, "/kerelmek/3")).toBe("push");
  });
});

describe("notificationUrl", () => {
  it("only accepts in-app paths", () => {
    expect(notificationUrl(withUrl("/chat/a"))).toBe("/chat/a");
    expect(notificationUrl(withUrl("https://example.com"))).toBeNull();
    expect(notificationUrl(withUrl(undefined))).toBeNull();
  });
});

describe("isAboutCurrentScreen", () => {
  it("is true only for the conversation that is open", () => {
    setCurrentPath("/chat/a");
    expect(isAboutCurrentScreen(withUrl("/chat/a"))).toBe(true);
    expect(isAboutCurrentScreen(withUrl("/chat/b"))).toBe(false);
  });

  it("never hides notifications about other kinds of pages", () => {
    setCurrentPath("/biznisz/1");
    expect(isAboutCurrentScreen(withUrl("/biznisz/1"))).toBe(false);
  });
});
