import { MediaDataType } from "@/redux/store.type";
import { supabase } from "../supabase/supabase";
import getMediaKind from "./getMediaKind";

// One malformed entry in a biznisz's `images` column must not take the whole
// screen down for everyone who opens it: skip entries that do not parse or
// carry no storage path.
const parseEntry = (raw: string) => {
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed.path === "string" ? parsed : null;
  } catch {
    return null;
  }
};

const getImagesUrlFromSupabase = (images: string[]) => {
  return images
    ?.map(parseEntry)
    .filter((parsed) => parsed !== null)
    .map((parsed) => {
      const mediaData: MediaDataType = {
        ...parsed,
        mediaType: getMediaKind(parsed),
        url: supabase.storage.from("buzinessImages").getPublicUrl(parsed.path)
          .data.publicUrl,
        status: "uploaded",
      };
      return mediaData;
    });
};

export default getImagesUrlFromSupabase;
