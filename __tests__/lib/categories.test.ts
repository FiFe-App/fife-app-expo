/**
 * The category list lives in three places — the client, the edge functions and
 * the CHECK constraint of the database — and the icon names must exist in the
 * icon font, or the picker shows blank buttons.
 */
import fs from "fs";
import path from "path";

import {
  BUZINESS_ICONS,
  CATEGORIES,
  CATEGORY_SLUGS,
  FALLBACK_BUZINESS_ICON,
  buzinessIcon,
  cleanCategory,
  cleanIcon,
  iconsForCategory,
} from "@/constants/categories";

const glyphs: Record<string, number> = require("@expo/vector-icons/build/vendor/react-native-vector-icons/glyphmaps/MaterialCommunityIcons.json");

describe("categories", () => {
  it("are the same on the client and on the server", () => {
    expect(CATEGORIES.map((c) => c.slug)).toEqual([...CATEGORY_SLUGS]);
  });

  it("are the same as the database's CHECK constraint", () => {
    const sql = fs.readFileSync(
      path.join(__dirname, "../../supabase/migrations/20261205120000_add_buziness_category.sql"),
      "utf8",
    );
    const check = sql.match(/category IN \(([^)]*)\)/)?.[1] ?? "";
    const slugs = [...check.matchAll(/'([a-z]+)'/g)].map((m) => m[1]);
    expect(slugs).toEqual([...CATEGORY_SLUGS]);
  });

  it("only name icons the font has", () => {
    const all = [FALLBACK_BUZINESS_ICON, ...BUZINESS_ICONS, ...CATEGORIES.map((c) => c.defaultIcon)];
    expect(all.filter((name) => !(name in glyphs))).toEqual([]);
  });

  it("each lead their icon list with their default icon", () => {
    for (const c of CATEGORIES) expect(c.icons[0]).toBe(c.defaultIcon);
  });
});

describe("buzinessIcon", () => {
  it("prefers the author's own icon", () => {
    expect(buzinessIcon({ category: "kert", icon: "tree" })).toBe("tree");
  });

  it("falls back to the category's default, then to a generic one", () => {
    expect(buzinessIcon({ category: "kert", icon: null })).toBe("sprout");
    expect(buzinessIcon({})).toBe(FALLBACK_BUZINESS_ICON);
  });
});

describe("iconsForCategory", () => {
  it("offers the category's own icons first, then every other one once", () => {
    const icons = iconsForCategory("allatok");
    expect(icons.slice(0, 3)).toEqual(["paw", "dog", "cat"]);
    expect(new Set(icons).size).toBe(icons.length);
    expect(icons.length).toBe(BUZINESS_ICONS.length);
  });
});

describe("cleanCategory / cleanIcon", () => {
  it("let known values through and turn the rest into null", () => {
    expect(cleanCategory("kert")).toBe("kert");
    expect(cleanCategory("nincs-ilyen")).toBeNull();
    expect(cleanCategory(5)).toBeNull();
    expect(cleanIcon("hammer-wrench")).toBe("hammer-wrench");
    expect(cleanIcon("<script>")).toBeNull();
    expect(cleanIcon("a".repeat(65))).toBeNull();
  });
});
