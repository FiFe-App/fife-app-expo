import { darkMapStyle, mapStyleFor, miDarkMapStyle } from "@/components/MapSelector/mapStyles";

describe("mapStyleFor", () => {
  it("gives a dark map to a dark theme on both sides of the app", () => {
    expect(mapStyleFor("en", true)).toBe(darkMapStyle);
    expect(mapStyleFor("mi", true)).toBe(miDarkMapStyle);
  });

  it("leaves the light Mi map to Google's own style", () => {
    expect(mapStyleFor("mi", false)).toBeUndefined();
  });
});
