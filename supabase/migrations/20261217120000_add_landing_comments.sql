-- Guestbook on the landing page ("Hagyj üzenetet!"), back from the old Firebase
-- app (components/tools/Comments.jsx there).
--
-- Visitors are logged out, so they post as the anon role. 20261002120000 made
-- "anon never writes through the API" a rule, and it stays one: the table is
-- read-only for anon and authenticated, and the only way in is
-- post_landing_comment(), a SECURITY DEFINER function that checks the input
-- and keeps a cooldown per client address.
--
-- id is text so the old comments can be imported with their Firebase push keys
-- as ids (scripts/import-landing-comments.mjs): importing twice is a no-op.
-- New comments get a uuid.
--
-- To take a comment down, set hidden = true in the dashboard.

CREATE TABLE IF NOT EXISTS public.landing_comments (
  id          text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  author      text NOT NULL CHECK (char_length(author) BETWEEN 1 AND 40),
  text        text NOT NULL CHECK (char_length(text) BETWEEN 1 AND 1000),
  created_at  timestamptz NOT NULL DEFAULT now(),
  hidden      boolean NOT NULL DEFAULT false,
  -- sha256 of the poster's address, only for the cooldown. Never readable
  -- through the API (see the column grant below). NULL on imported rows.
  client_hash text
);

CREATE INDEX IF NOT EXISTS landing_comments_created_at_idx
  ON public.landing_comments (created_at DESC);
CREATE INDEX IF NOT EXISTS landing_comments_client_hash_idx
  ON public.landing_comments (client_hash, created_at DESC)
  WHERE client_hash IS NOT NULL;

ALTER TABLE public.landing_comments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Visible landing comments are public" ON public.landing_comments;
CREATE POLICY "Visible landing comments are public"
  ON public.landing_comments AS PERMISSIVE FOR SELECT TO anon, authenticated
  USING (NOT hidden);

-- Read only, and only the columns the page shows.
REVOKE ALL ON public.landing_comments FROM anon, authenticated;
GRANT SELECT (id, author, text, created_at) ON public.landing_comments TO anon, authenticated;

-------------------------------------------------------------------
-- Posting
-------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.post_landing_comment(p_author text, p_text text)
RETURNS TABLE (id text, author text, text text, created_at timestamptz)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_author  text := btrim(coalesce(p_author, ''));
  v_text    text := btrim(coalesce(p_text, ''));
  v_headers json := coalesce(nullif(current_setting('request.headers', true), ''), '{}')::json;
  v_client  text;
  v_hash    text;
BEGIN
  IF char_length(v_author) NOT BETWEEN 1 AND 40 THEN
    RAISE EXCEPTION 'A név 1 és 40 karakter között legyen.' USING ERRCODE = '22023';
  END IF;
  IF char_length(v_text) NOT BETWEEN 1 AND 1000 THEN
    RAISE EXCEPTION 'Az üzenet 1 és 1000 karakter között legyen.' USING ERRCODE = '22023';
  END IF;

  -- The client's address as the API gateway passes it on.
  v_client := coalesce(
    nullif(v_headers->>'cf-connecting-ip', ''),
    nullif(btrim(split_part(v_headers->>'x-forwarded-for', ',', 1)), ''),
    nullif(v_headers->>'x-real-ip', '')
  );

  IF v_client IS NOT NULL THEN
    v_hash := encode(sha256(convert_to(v_client, 'UTF8')), 'hex');
    IF EXISTS (
      SELECT 1 FROM public.landing_comments c
      WHERE c.client_hash = v_hash AND c.created_at > now() - interval '1 minute'
    ) OR (
      SELECT count(*) FROM public.landing_comments c
      WHERE c.client_hash = v_hash AND c.created_at > now() - interval '1 hour'
    ) >= 5 THEN
      RAISE EXCEPTION 'Túl sok üzenet, próbáld újra kicsit később.' USING ERRCODE = 'P0001';
    END IF;
  END IF;

  -- Whatever the addresses, never more than 30 new comments in 10 minutes.
  IF (
    SELECT count(*) FROM public.landing_comments c
    WHERE c.client_hash IS NOT NULL AND c.created_at > now() - interval '10 minutes'
  ) >= 30 THEN
    RAISE EXCEPTION 'Túl sok üzenet, próbáld újra kicsit később.' USING ERRCODE = 'P0001';
  END IF;

  RETURN QUERY
  INSERT INTO public.landing_comments AS c (author, text, client_hash)
  VALUES (v_author, v_text, coalesce(v_hash, 'unknown'))
  RETURNING c.id, c.author, c.text, c.created_at;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.post_landing_comment(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.post_landing_comment(text, text) TO anon, authenticated;
