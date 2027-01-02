-- Three fixes from the security review of the January 2027 release.
--
-- 1. reports: the reporter chose who the report is about, and nothing checked that
--    the reported content was really theirs. Anyone could write an abusive comment,
--    report it in someone else's name, and get that person ghosted or banned. The
--    author and the excerpt now come from the content itself.
-- 2. requests.images: an author could put another user's file path on their own
--    request. When a moderator deleted the request, the other user's file went too.
--    Every path must now be in the author's own folder, as for messages.
-- 3. requests.location: the exact point was readable by every signed-in user. It is
--    now moved to the centre of a ~500 m cell, like the home place of a profile
--    (20261215120000_mask_profile_location.sql).

-------------------------------------------------------------------
-- 1. Who a report is about
-------------------------------------------------------------------
-- The author and text of a reported piece of content; no row when it is gone.
-- The cast sits inside CASE so that a malformed id finds nothing instead of failing.
CREATE OR REPLACE FUNCTION private.reported_content(p_type text, p_id text)
RETURNS TABLE (author uuid, excerpt text)
LANGUAGE sql
STABLE
SET search_path = ''
AS $$
  WITH target AS (
    SELECT CASE WHEN p_id ~ '^[0-9]{1,18}$' THEN p_id::bigint END AS id
  )
  SELECT m.author, m.text::text
  FROM public.messages m, target t WHERE p_type = 'message' AND m.id = t.id
  UNION ALL
  SELECT g.author, g.text::text
  FROM public.group_chat_messages g, target t WHERE p_type = 'group_message' AND g.id = t.id
  UNION ALL
  SELECT b.author, concat_ws(E'\n', split_part(b.title, ' $ ', 1), b.description)
  FROM public.buziness b, target t WHERE p_type = 'biznisz' AND b.id = t.id
  UNION ALL
  SELECT c.author, c.text::text
  FROM public.comments c, target t WHERE p_type = 'comment' AND c.id = t.id
  UNION ALL
  SELECT r.author, concat_ws(E'\n', r.title, nullif(r.description, ''))
  FROM public.requests r, target t WHERE p_type = 'request' AND r.id = t.id;
$$;

REVOKE EXECUTE ON FUNCTION private.reported_content(text, text) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.reports_resolve_target()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_author  uuid;
  v_excerpt text;
BEGIN
  -- For a profile, reported_profile_id is the target itself.
  IF NEW.target_type = 'profile' THEN
    RETURN NEW;
  END IF;

  SELECT c.author, c.excerpt INTO v_author, v_excerpt
  FROM private.reported_content(NEW.target_type, NEW.target_id) c;

  IF FOUND THEN
    NEW.reported_profile_id := v_author;
    NEW.target_excerpt := left(nullif(v_excerpt, ''), 1000);
  ELSE
    -- Deleted in the meantime, or never existed: the report is kept, but it names
    -- nobody, because there is nothing left to check the reporter's word against.
    NEW.reported_profile_id := NULL;
  END IF;
  RETURN NEW;
END;
$$;

ALTER FUNCTION public.reports_resolve_target() OWNER TO postgres;
REVOKE EXECUTE ON FUNCTION public.reports_resolve_target() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS reports_resolve_target ON public.reports;
CREATE TRIGGER reports_resolve_target
  BEFORE INSERT ON public.reports
  FOR EACH ROW EXECUTE FUNCTION public.reports_resolve_target();

-- Reports still waiting for a decision get the real author as well.
UPDATE public.reports r
SET reported_profile_id = fixed.author
FROM (
  SELECT o.id, c.author
  FROM public.reports o
  CROSS JOIN LATERAL private.reported_content(o.target_type, o.target_id) c
  WHERE o.status = 'open' AND o.target_type <> 'profile'
) fixed
WHERE r.id = fixed.id AND r.reported_profile_id IS DISTINCT FROM fixed.author;

-------------------------------------------------------------------
-- 2. A request only points at its author's own pictures
-------------------------------------------------------------------
-- Foreign paths already stored are dropped from the row; the files are not touched.
UPDATE public.requests r
SET images = ARRAY(
  SELECT i.path FROM unnest(r.images) WITH ORDINALITY AS i(path, n)
  WHERE split_part(i.path, '/', 1) = r.author::text
  ORDER BY i.n
)
WHERE NOT public.message_images_are_authors(r.images, r.author);

-- The same check the messages INSERT policy uses. A constraint rather than a policy,
-- so it holds on every way of writing the row.
ALTER TABLE public.requests DROP CONSTRAINT IF EXISTS requests_images_are_authors;
ALTER TABLE public.requests
  ADD CONSTRAINT requests_images_are_authors
  CHECK (public.message_images_are_authors(images, author));

-------------------------------------------------------------------
-- 3. The place of a request is approximate
-------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.mask_request_location()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.location := public.mask_location(NEW.location);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS requests_mask_location ON public.requests;
CREATE TRIGGER requests_mask_location
  BEFORE INSERT OR UPDATE OF location ON public.requests
  FOR EACH ROW EXECUTE FUNCTION public.mask_request_location();

-- Existing requests (the trigger does the masking).
UPDATE public.requests SET location = location WHERE location IS NOT NULL;
