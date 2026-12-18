/** How many pictures one message can carry (also enforced by the database). */
export const MAX_MESSAGE_IMAGES = 10;

/**
 * Storage paths of every picture of a message. New messages list them in
 * `images`; older ones only have the single `image`.
 */
export const getMessageImagePaths = (message: {
  image?: string | null;
  images?: string[] | null;
}): string[] => {
  if (message.images && message.images.length > 0) return message.images;
  return message.image ? [message.image] : [];
};
