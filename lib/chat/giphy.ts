// GIF search for the chat, backed by GIPHY. The key comes from
// EXPO_PUBLIC_GIPHY_API_KEY; without it the picker says GIF search is not set up.

const GIPHY_API = "https://api.giphy.com/v1/gifs";
const PAGE_SIZE = 24;

export interface GifResult {
  id: string;
  title: string;
  /** Small, fast version for the picker grid. */
  previewUrl: string;
  /** The version stored on the message and shown in the chat. */
  url: string;
  width: number;
  height: number;
}

export const getGiphyApiKey = () => process.env.EXPO_PUBLIC_GIPHY_API_KEY || "";

export const isGifSearchAvailable = () => !!getGiphyApiKey();

interface GiphyRendition {
  url?: string;
  webp?: string;
  width?: string;
  height?: string;
}

interface GiphyGif {
  id: string;
  title?: string;
  images?: Record<string, GiphyRendition | undefined>;
}

const toResult = (gif: GiphyGif): GifResult | null => {
  const display = gif.images?.fixed_height ?? gif.images?.downsized;
  const preview = gif.images?.fixed_width_small ?? gif.images?.fixed_width ?? display;
  if (!display?.url) return null;
  return {
    id: gif.id,
    title: gif.title ?? "",
    previewUrl: preview?.webp || preview?.url || display.url,
    url: display.url,
    width: Number(display.width) || 200,
    height: Number(display.height) || 200,
  };
};

/** Trending GIFs when `query` is empty, search results otherwise. */
export const fetchGifs = async (
  query: string,
  offset = 0,
  signal?: AbortSignal,
): Promise<{ gifs: GifResult[]; hasMore: boolean }> => {
  const key = getGiphyApiKey();
  if (!key) return { gifs: [], hasMore: false };

  const params = new URLSearchParams({
    api_key: key,
    limit: String(PAGE_SIZE),
    offset: String(offset),
    rating: "pg-13",
  });
  const trimmed = query.trim();
  if (trimmed) {
    params.set("q", trimmed);
    params.set("lang", "hu");
  }
  const endpoint = trimmed ? "search" : "trending";

  const response = await fetch(`${GIPHY_API}/${endpoint}?${params}`, { signal });
  if (!response.ok) throw new Error(`GIPHY ${response.status}`);
  const json = (await response.json()) as {
    data?: GiphyGif[];
    pagination?: { total_count?: number; count?: number; offset?: number };
  };

  const gifs = (json.data ?? []).map(toResult).filter((g): g is GifResult => !!g);
  const total = json.pagination?.total_count ?? 0;
  const count = json.pagination?.count ?? gifs.length;
  return { gifs, hasMore: offset + count < total };
};

/** Mirrors the database check: only GIPHY's media hosts are allowed. */
export const isGiphyUrl = (url: string) =>
  /^https:\/\/(media[0-9]*|i)\.giphy\.com\/[A-Za-z0-9_./?=&%-]+$/.test(url);
