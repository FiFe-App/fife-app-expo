import { describeError, NO_INTERNET_MESSAGE } from "@/lib/networkError";

describe("describeError", () => {
  it.each([
    "fetch failed: java.net.UnknownHostException: Unable to resolve host \"example.supabase.co\": No address associated with hostname",
    "Network request failed",
    "TypeError: Failed to fetch",
    "Load failed",
    "NetworkError when attempting to fetch resource.",
  ])("says there is no internet for %s", (message) => {
    expect(describeError({ message })).toBe(NO_INTERNET_MESSAGE);
  });

  it("keeps the message of an error the server answered with", () => {
    expect(describeError({ message: "Signup is disabled" })).toBe("Signup is disabled");
  });
});
