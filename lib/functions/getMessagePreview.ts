import { Tables } from "@/database.types";
import { getMessageImagePaths } from "@/lib/chat/messageImages";

/**
 * One-line preview of a message for reply quotes and the chat list. Image-only
 * and GIF messages have no text to show. With `otherUser` given (the 1:1 chat
 * list), my own messages get a "Te: " prefix.
 */
type Profile = Pick<Tables<"profiles">, "id">;
const getMessagePreview = (message: {
  author: string;
  text: string;
  image?: string | null;
  images?: string[] | null;
  gif?: string | null;
  otherUser?: Pick<Profile, "id">;
}) => {
  const imageCount = getMessageImagePaths(message).length;
  const media = message.gif
    ? "GIF"
    : imageCount > 1
      ? `📷 ${imageCount} kép`
      : imageCount === 1
        ? "📷 Kép"
        : "";
  return (
    (message.otherUser && message.author != message.otherUser.id ? "Te: " : "") +
    (message.text || media)
  );
};

export default getMessagePreview;
