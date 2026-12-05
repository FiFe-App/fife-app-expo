// The biznisz categories the server accepts. The same list is the CHECK constraint on
// public.buziness.category (20261205120000_add_buziness_category.sql) and the slugs of
// constants/categories.ts on the client; __tests__/lib/categories.test.ts keeps the
// three in step.
export const CATEGORY_SLUGS = [
  "otthon",
  "kert",
  "javitas",
  "szepseg",
  "egeszseg",
  "etel",
  "helyi",
  "tanulas",
  "kreativ",
  "digitalis",
  "allatok",
  "csalad",
  "szallitas",
  "kozosseg",
  "egyeb",
] as const;

export type CategorySlug = (typeof CATEGORY_SLUGS)[number];

/** The slug if it is one we know, otherwise null (clears the column). */
export const cleanCategory = (value: unknown): CategorySlug | null =>
  typeof value === "string" && (CATEGORY_SLUGS as readonly string[]).includes(value)
    ? (value as CategorySlug)
    : null;

/**
 * An icon is only ever drawn by name from the icon font, so anything shaped like a
 * MaterialCommunityIcons name is safe to store. The picker's list lives on the client
 * and can grow without a server deploy; an unknown name just renders blank there.
 */
export const cleanIcon = (value: unknown): string | null =>
  typeof value === "string" && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(value) && value.length <= 64
    ? value
    : null;
