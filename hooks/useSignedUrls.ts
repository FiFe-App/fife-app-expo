import getSignedUrl from "@/lib/functions/getSignedUrl";
import { useEffect, useState } from "react";

/**
 * Signed URLs for objects of a private bucket, in the order of `paths`. An entry
 * stays null while it loads or when the user may not read it.
 */
export const useSignedUrls = (bucket: string, paths: string[]) => {
  const key = `${bucket}:${paths.join("|")}`;
  const [loaded, setLoaded] = useState<{ key: string; urls: (string | null)[] } | null>(null);

  useEffect(() => {
    if (paths.length === 0) return;
    let cancelled = false;
    Promise.all(paths.map((path) => getSignedUrl(bucket, path).catch(() => null))).then(
      (urls) => {
        if (!cancelled) setLoaded({ key, urls });
      },
    );
    return () => {
      cancelled = true;
    };
    // `key` already covers `bucket` and every path.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return loaded?.key === key ? loaded.urls : paths.map(() => null);
};
