import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase/supabase";
import type { TagSuggestion } from "./useTagSuggestions";

/** How many keywords the request form offers from its title. */
const MAX_SUGGESTIONS = 6;
/** How many words of the title are looked up (the first ones that say something). */
const MAX_WORDS = 5;

/**
 * Words that ask for help rather than say what the help is about: looking them up would offer
 * the keywords of whatever business happens to start the same way.
 */
const STOPWORDS = new Set([
  "kell", "kellene", "kéne", "kene", "valaki", "valakit", "valakire", "segítség", "segítséget",
  "segíteni", "segítene", "segítsen", "keresek", "keresünk", "szeretnék", "szeretném", "tudna",
  "tudnál", "tudja", "tudok", "lenne", "nekem", "nekünk", "egy", "egyik", "aki", "ami", "amit",
  "mert", "hogy", "vagy", "mint", "most", "holnap", "ma", "itt", "ott", "van", "nincs", "volna",
  "néhány", "pár", "minél", "hamarabb", "sürgős", "sürgősen", "kérlek", "kérem", "köszi",
  "köszönöm", "házhoz", "otthon", "otthonra", "lakásba", "lakásomba", "nálam", "hozzám",
]);

/**
 * The prefix of a word that still matches its other forms: Hungarian adds its endings to the
 * stem ("festőt", "festés" → "fest"; "takarítót", "takarítás" → "taka"), so a short word is
 * looked up by its first four letters, a long one by its first five.
 */
export const stemPrefix = (word: string) => word.slice(0, word.length >= 8 ? 5 : 4);

/** The words of a title worth looking up, in order, without repeats. */
export const titleWords = (title: string) => {
  const seen = new Set<string>();
  return title
    .toLowerCase()
    .split(/[^\p{L}]+/u)
    .filter((w) => w.length >= 4 && !STOPWORDS.has(w))
    // One lookup per stem: "kert", "kertész" and "kertembe" all start with "kert".
    .filter((w) => {
      const stem = w.slice(0, 4);
      if (seen.has(stem)) return false;
      seen.add(stem);
      return true;
    })
    .slice(0, MAX_WORDS);
};

/**
 * The keywords of businesses that go with a request's title, the most used first. A request
 * reaches the businesses whose keywords it shares, so these are the words that make it find
 * someone. Uses the same dictionary as the keyword autocomplete (search_tags counts listings
 * only), one lookup per word of the title, debounced while the user types.
 */
export function useTitleTagSuggestions(title: string, enabled = true) {
  // The suggestions with the words they were looked up for: an answer for other words (an older
  // title) is never shown, so nothing has to be cleared while the user types.
  const [found, setFound] = useState<{ key: string; list: TagSuggestion[] }>({ key: "", list: [] });
  const requestIdRef = useRef(0);
  const wordsKey = enabled ? titleWords(title).join(" ") : "";

  useEffect(() => {
    if (!wordsKey) return;
    const timer = setTimeout(async () => {
      const requestId = ++requestIdRef.current;
      const results = await Promise.all(
        wordsKey.split(" ").map(async (word) => {
          try {
            const { data, error } = await supabase.rpc("search_tags", {
              p_prefix: stemPrefix(word),
              p_limit: 3,
            });
            return error ? [] : ((data as unknown as TagSuggestion[]) ?? []);
          } catch {
            // Offline: no suggestions, the keywords can still be typed by hand.
            return [];
          }
        }),
      );
      if (requestId !== requestIdRef.current) return;
      const byName = new Map<string, TagSuggestion>();
      for (const s of results.flat()) {
        const key = s.name.toLowerCase();
        if (!byName.has(key)) byName.set(key, s);
      }
      setFound({
        key: wordsKey,
        list: [...byName.values()]
          .sort((a, b) => b.usage_count - a.usage_count)
          .slice(0, MAX_SUGGESTIONS),
      });
    }, 400);
    return () => clearTimeout(timer);
  }, [wordsKey]);

  return wordsKey && found.key === wordsKey ? found.list : [];
}
