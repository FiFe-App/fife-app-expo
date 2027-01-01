import { BuzinessSearchItemInterface } from "@/redux/store.type";

/**
 * What a biznisz card needs, and nothing more. A plain `*` also pulls the
 * `embedding` vector and its source text: hundreds of numbers per listing
 * that the app never reads.
 */
export const BUZINESS_LIST_SELECT =
  "id, title, description, author, created_at, location, radius, images, ingyen, public, defaultContact, profiles ( full_name ), buzinessRecommendations ( count )" as const;

type BuzinessListRow = {
  id: number;
  title: string;
  description: string;
  author: string;
  radius: number | null;
  location: unknown;
  profiles: { full_name: string | null } | null;
  buzinessRecommendations: { count: number }[];
};

/** Turns a row of {@link BUZINESS_LIST_SELECT} into what `BuzinessItem` shows. */
export const toBuzinessListItem = (row: BuzinessListRow): BuzinessSearchItemInterface =>
  ({
    ...row,
    radius: row.radius ?? 0,
    location: row.location as string | undefined,
    authorName: row.profiles?.full_name || "???",
    recommendations: row.buzinessRecommendations?.[0]?.count ?? 0,
    relevance: 0,
  }) as unknown as BuzinessSearchItemInterface;
