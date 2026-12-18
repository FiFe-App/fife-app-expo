jest.mock("@/lib/supabase/supabase", () => ({
  supabase: {
    storage: {
      from: () => ({
        getPublicUrl: (path: string) => ({ data: { publicUrl: `https://cdn.test/${path}` } }),
      }),
    },
  },
}));

import getLinkForContact from "@/lib/functions/getLinkForContact";
import getImagesUrlFromSupabase from "@/lib/functions/getImagesUrlFromSupabase";

const contact = (type: string, data: string) =>
  ({ type, data, author: "u1", id: 1, title: null, public: true, created_at: "" }) as any;

describe("getLinkForContact", () => {
  it.each([
    ["site.hu", "https://site.hu"],
    ["https://site.hu/x", "https://site.hu/x"],
    ["HTTP://site.hu", "https://site.hu"],
    ["  site.hu ", "https://site.hu"],
  ])("WEB %s", (data, expected) => {
    expect(getLinkForContact(contact("WEB", data))).toBe(expected);
  });

  it.each([
    ["@handle", "https://instagram.com/handle"],
    ["https://www.instagram.com/handle", "https://instagram.com/handle"],
    ["handle", "https://instagram.com/handle"],
  ])("INSTAGRAM %s", (data, expected) => {
    expect(getLinkForContact(contact("INSTAGRAM", data))).toBe(expected);
  });

  it("FACEBOOK full url", () => {
    expect(getLinkForContact(contact("FACEBOOK", "https://m.facebook.com/page"))).toBe("https://facebook.com/page");
  });

  it("TEL keeps only digits and +", () => {
    expect(getLinkForContact(contact("TEL", "+36 30 123-4567"))).toBe("tel:+36301234567");
  });
});

describe("getImagesUrlFromSupabase", () => {
  it("skips malformed entries instead of throwing", () => {
    const result = getImagesUrlFromSupabase([
      JSON.stringify({ path: "a/1.jpg" }),
      "{not json",
      JSON.stringify({ nope: true }),
      "null",
    ]);
    expect(result).toHaveLength(1);
    expect(result[0].url).toBe("https://cdn.test/a/1.jpg");
    expect(result[0].status).toBe("uploaded");
  });
});
