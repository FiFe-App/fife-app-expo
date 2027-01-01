import { isRequestDraftWorthKeeping, sanitizeRequestDraft } from "@/hooks/useRequestDraft";

describe("isRequestDraftWorthKeeping", () => {
  const EMPTY = { title: "  ", description: "", tags: [], circle: null };

  it("ignores a form nobody has touched", () => {
    expect(isRequestDraftWorthKeeping(EMPTY)).toBe(false);
  });

  it("keeps anything the user put in", () => {
    expect(isRequestDraftWorthKeeping({ ...EMPTY, tags: ["kert"] })).toBe(true);
    expect(isRequestDraftWorthKeeping({ ...EMPTY, description: "x" })).toBe(true);
  });
});

describe("sanitizeRequestDraft", () => {
  it("drops what does not make sense instead of handing it to the form", () => {
    expect(sanitizeRequestDraft(null)).toBeUndefined();
    expect(
      sanitizeRequestDraft({
        title: 5,
        tags: ["kert", 3],
        circle: { location: { latitude: "x", longitude: 19 } },
      }),
    ).toEqual({
      title: "",
      description: "",
      tags: ["kert"],
      circle: null,
      savedAt: new Date(0).toISOString(),
    });
  });
});
