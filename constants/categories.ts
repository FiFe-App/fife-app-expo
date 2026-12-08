import { CATEGORY_SLUGS, CategorySlug, cleanCategory, cleanIcon } from "@/supabase/functions/_shared/categories";

export { CATEGORY_SLUGS, cleanCategory, cleanIcon };
export type { CategorySlug };

export interface Category {
  slug: CategorySlug;
  name: string;
  /** What a biznisz in this category shows until its author picks another icon. */
  defaultIcon: string;
  /** Offered first in the icon picker for this category; defaultIcon leads. */
  icons: string[];
}

/** In the order they are shown. Icon names are MaterialCommunityIcons. */
export const CATEGORIES: Category[] = [
  {
    slug: "otthon",
    name: "Otthon és felújítás",
    defaultIcon: "hammer-screwdriver",
    icons: ["hammer-screwdriver", "hammer-wrench", "format-paint", "saw-blade", "broom", "lightbulb-on-outline", "water-pump", "sofa-outline"],
  },
  {
    slug: "kert",
    name: "Kert és növények",
    defaultIcon: "sprout",
    icons: ["sprout", "flower", "tree", "shovel", "grass", "leaf"],
  },
  {
    slug: "javitas",
    name: "Javítás és szerviz",
    defaultIcon: "wrench",
    icons: ["wrench", "tools", "bike", "car-wrench", "needle", "washing-machine", "cellphone-cog"],
  },
  {
    slug: "szepseg",
    name: "Szépség és ápolás",
    defaultIcon: "content-cut",
    icons: ["content-cut", "hair-dryer", "lipstick", "spa", "face-woman-shimmer", "mirror"],
  },
  {
    slug: "egeszseg",
    name: "Egészség és mozgás",
    defaultIcon: "yoga",
    icons: ["yoga", "meditation", "run", "dumbbell", "heart-pulse", "swim", "hand-heart"],
  },
  {
    slug: "etel",
    name: "Étel és ital",
    defaultIcon: "silverware-fork-knife",
    icons: ["silverware-fork-knife", "coffee", "cake-variant", "food-apple", "pizza", "chef-hat", "glass-wine"],
  },
  {
    slug: "helyi",
    name: "Helyi termék és kézműves",
    defaultIcon: "basket",
    icons: ["basket", "storefront-outline", "egg", "candle", "bottle-tonic-outline", "barley"],
  },
  {
    slug: "tanulas",
    name: "Tanulás és oktatás",
    defaultIcon: "school",
    icons: ["school", "book-open-variant", "translate", "music", "piano", "calculator", "human-male-board"],
  },
  {
    slug: "kreativ",
    name: "Kreatív és művészet",
    defaultIcon: "palette",
    icons: ["palette", "brush", "draw", "camera", "guitar-acoustic", "image-frame", "movie-open"],
  },
  {
    slug: "digitalis",
    name: "Digitális és IT",
    defaultIcon: "laptop",
    icons: ["laptop", "code-tags", "web", "cellphone", "monitor", "printer"],
  },
  {
    slug: "allatok",
    name: "Állatok",
    defaultIcon: "paw",
    icons: ["paw", "dog", "cat", "horse", "fish", "bird"],
  },
  {
    slug: "csalad",
    name: "Gyerek és család",
    defaultIcon: "human-male-child",
    icons: ["human-male-child", "baby-carriage", "teddy-bear", "human-male-female-child", "toy-brick"],
  },
  {
    slug: "szallitas",
    name: "Szállítás és költöztetés",
    defaultIcon: "truck",
    icons: ["truck", "van-utility", "moped", "car", "package-variant", "dolly"],
  },
  {
    slug: "kozosseg",
    name: "Közösség és programok",
    defaultIcon: "account-group",
    icons: ["account-group", "calendar-star", "party-popper", "handshake", "bullhorn"],
  },
  {
    slug: "egyeb",
    name: "Egyéb",
    defaultIcon: "dots-horizontal",
    icons: ["dots-horizontal", "star", "lightbulb", "help-circle-outline"],
  },
];

/** What a biznisz with neither an icon nor a category shows. */
export const FALLBACK_BUZINESS_ICON = "storefront-outline";

/** Every icon the picker offers: each category's icons, in category order, once each. */
export const BUZINESS_ICONS: string[] = [...new Set(CATEGORIES.flatMap((c) => c.icons))];

export const getCategory = (slug?: string | null): Category | undefined =>
  slug ? CATEGORIES.find((c) => c.slug === slug) : undefined;

/** The icon the author picked, else their category's default, else a generic shop. */
export const buzinessIcon = (b: { icon?: string | null; category?: string | null }): string =>
  b.icon || getCategory(b.category)?.defaultIcon || FALLBACK_BUZINESS_ICON;

/** The picker's order for a category: its own icons first, then all the rest. */
export const iconsForCategory = (slug?: string | null): string[] => {
  const own = getCategory(slug)?.icons ?? [];
  return [...own, ...BUZINESS_ICONS.filter((i) => !own.includes(i))];
};
