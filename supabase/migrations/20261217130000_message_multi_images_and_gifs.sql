-- Chat messages can carry several images and a GIF.
--
-- `images` keeps the storage paths of every picture of a message (in the
-- `messageImages` bucket, `<author uid>/<file name>`). `image` stays as it was:
-- older app versions only read that one, so new messages still put their first
-- picture there and older clients at least show that.
--
-- `gif` is the URL of a GIF picked from GIPHY. Only GIPHY's own media hosts are
-- accepted, so a message cannot point the recipient's app at any other server.

ALTER TABLE public.messages
  ADD COLUMN images text[],
  ADD COLUMN gif text;

ALTER TABLE public.messages
  ADD CONSTRAINT messages_images_max CHECK (
    images IS NULL OR cardinality(images) BETWEEN 1 AND 10
  ),
  ADD CONSTRAINT messages_gif_giphy CHECK (
    gif IS NULL OR gif ~ '^https://(media[0-9]*|i)\.giphy\.com/[A-Za-z0-9_./?=&%-]+$'
  );

-- Every picture must be the sender's own upload, as for `image`.
CREATE OR REPLACE FUNCTION public.message_images_are_authors(p_images text[], p_author uuid)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT p_images IS NULL OR NOT EXISTS (
    SELECT 1 FROM unnest(p_images) AS path
    WHERE split_part(path, '/', 1) <> p_author::text
  );
$$;

GRANT EXECUTE ON FUNCTION public.message_images_are_authors(text[], uuid) TO authenticated, service_role;

DROP POLICY IF EXISTS "Users can send messages" ON public.messages;
CREATE POLICY "Users can send messages"
  ON public.messages
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = author
    AND NOT public.is_blocked_by("to"::uuid)
    AND (image IS NULL OR split_part(image, '/', 1) = author::text)
    AND public.message_images_are_authors(images, author)
  );

-- The recipient may read a picture once a message to them points at it, through
-- either column.
DROP POLICY IF EXISTS "Chat participants can view message images" ON storage.objects;
CREATE POLICY "Chat participants can view message images"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'messageImages'
  AND (
    (SELECT auth.uid()::text) = (storage.foldername(name))[1]
    OR EXISTS (
      SELECT 1
      FROM public.messages m
      WHERE (m.image = storage.objects.name OR storage.objects.name = ANY (m.images))
        AND m."to" = (SELECT auth.uid())
        AND m.author::text = (storage.foldername(storage.objects.name))[1]
    )
  )
);

-- Group chats take GIFs too (pictures are still 1:1 only).
ALTER TABLE public.group_chat_messages
  ADD COLUMN gif text;

ALTER TABLE public.group_chat_messages
  ADD CONSTRAINT group_chat_messages_gif_giphy CHECK (
    gif IS NULL OR gif ~ '^https://(media[0-9]*|i)\.giphy\.com/[A-Za-z0-9_./?=&%-]+$'
  );
