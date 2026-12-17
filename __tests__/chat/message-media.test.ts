import { isGiphyUrl } from "@/lib/chat/giphy";
import { getMessageImagePaths } from "@/lib/chat/messageImages";
import getMessagePreview from "@/lib/functions/getMessagePreview";

describe("getMessageImagePaths", () => {
  it("prefers the images list", () => {
    expect(getMessageImagePaths({ image: "u/a.jpg", images: ["u/a.jpg", "u/b.jpg"] })).toEqual([
      "u/a.jpg",
      "u/b.jpg",
    ]);
  });

  it("falls back to the single image of older messages", () => {
    expect(getMessageImagePaths({ image: "u/a.jpg", images: null })).toEqual(["u/a.jpg"]);
  });

  it("is empty for text messages", () => {
    expect(getMessageImagePaths({})).toEqual([]);
  });
});

describe("getMessagePreview for media", () => {
  const base = { author: "u1", text: "" };

  it("counts several pictures", () => {
    expect(getMessagePreview({ ...base, image: "u1/a", images: ["u1/a", "u1/b", "u1/c"] })).toBe(
      "📷 3 kép",
    );
  });

  it("names a single picture", () => {
    expect(getMessagePreview({ ...base, image: "u1/a" })).toBe("📷 Kép");
  });

  it("names a GIF", () => {
    expect(getMessagePreview({ ...base, gif: "https://media.giphy.com/media/x/200.gif" })).toBe(
      "GIF",
    );
  });

  it("keeps the text when there is some", () => {
    expect(getMessagePreview({ ...base, text: "Nézd!", images: ["u1/a", "u1/b"] })).toBe("Nézd!");
  });
});

describe("isGiphyUrl", () => {
  it("accepts GIPHY media URLs", () => {
    expect(
      isGiphyUrl("https://media2.giphy.com/media/v1.Y2lk/abc/200.gif?cid=1&ep=v1&rid=200.gif&ct=g"),
    ).toBe(true);
  });

  it("rejects other hosts", () => {
    expect(isGiphyUrl("https://evil.example.com/media.giphy.com/a.gif")).toBe(false);
    expect(isGiphyUrl("http://media.giphy.com/a.gif")).toBe(false);
  });
});
