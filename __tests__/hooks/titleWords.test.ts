import { stemPrefix, titleWords } from "@/hooks/useTitleTagSuggestions";

describe("titleWords", () => {
  it("keeps the words that say what the help is about", () => {
    expect(titleWords("Kellene valaki, aki lefesti a kerítést?")).toEqual(["lefesti", "kerítést"]);
  });

  it("drops short words and repeats of the same stem", () => {
    expect(titleWords("Kert és kertész a kertembe")).toEqual(["kert"]);
  });
});

describe("stemPrefix", () => {
  it("looks a short word up by four letters, a long one by five", () => {
    expect(stemPrefix("festőt")).toBe("fest");
    expect(stemPrefix("villanyszerelőt")).toBe("villa");
  });
});
