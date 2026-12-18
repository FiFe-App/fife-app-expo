import { isSafeTarget } from "@/lib/links/safeTarget";

describe("isSafeTarget (in-app message links)", () => {
  it.each(["/projekt", "/user/abc", "https://fifeapp.hu", "http://example.com", "mailto:a@b.hu", "tel:+3612345"])(
    "opens %s",
    (url) => expect(isSafeTarget(url)).toBe(true),
  );

  it.each([
    "javascript:alert(1)",
    " JavaScript:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "//evil.example",
    "intent://x",
    "",
  ])("refuses %s", (url) => expect(isSafeTarget(url)).toBe(false));
});
