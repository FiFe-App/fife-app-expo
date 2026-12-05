-- Kategória és ikon a bizniszekhez.
--
-- A címkék (public.tags) szabadon gépelt, finom kulcsszavak; böngészni nem lehet velük.
-- A kategória egy kicsi, fix lista fölöttük, amire szűrni lehet. A listát a
-- supabase/functions/_shared/categories.ts és a constants/categories.ts is tartalmazza;
-- a CHECK az utolsó védvonal egy régi vagy kézzel írt kliens ellen.
--
-- Az ikon külön oszlop, mert külön beállítás: kategória választásakor a kliens a
-- kategória alapértelmezett ikonját tölti be, de a szerző másikat választhat. NULL
-- ikonnál a kliens a kategória alapértelmezettjét rajzolja. Az ikonnévre csak
-- alakkorlát van: a választható lista a kliensen él és szerver deploy nélkül bővülhet.

ALTER TABLE public.buziness
  ADD COLUMN IF NOT EXISTS category text,
  ADD COLUMN IF NOT EXISTS icon text;

ALTER TABLE public.buziness
  DROP CONSTRAINT IF EXISTS buziness_category_check,
  ADD CONSTRAINT buziness_category_check CHECK (
    category IS NULL OR category IN (
      'otthon', 'kert', 'javitas', 'szepseg', 'egeszseg', 'etel', 'helyi', 'tanulas',
      'kreativ', 'digitalis', 'allatok', 'csalad', 'szallitas', 'kozosseg', 'egyeb'
    )
  ),
  DROP CONSTRAINT IF EXISTS buziness_icon_check,
  ADD CONSTRAINT buziness_icon_check CHECK (
    icon IS NULL OR (char_length(icon) <= 64 AND icon ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
  );

CREATE INDEX IF NOT EXISTS buziness_category_idx ON public.buziness (category);

-------------------------------------------------------------------
-- hybrid_buziness_search: + filter_category, + category/icon a kimenetben.
-- Minden más szó szerint a 20260829120000_search_includes_locationless.sql-ből.
-- A visszatérési típus változik, ezért DROP + CREATE.
-------------------------------------------------------------------
SET search_path = public, extensions;

DROP FUNCTION IF EXISTS public.hybrid_buziness_search(
  text, extensions.vector, double precision, double precision, double precision,
  integer, integer, double precision, double precision, double precision,
  double precision, double precision, double precision, boolean, boolean
);

CREATE OR REPLACE FUNCTION public.hybrid_buziness_search(
  query_text text,
  query_embedding extensions.vector,
  lat double precision,
  long double precision,
  max_distance double precision DEFAULT 0,
  skip integer DEFAULT 0,
  take integer DEFAULT 20,
  match_threshold double precision DEFAULT 0.3,
  fts_weight double precision DEFAULT 0.5,
  semantic_weight double precision DEFAULT 1.0,
  score_sort double precision DEFAULT 1.0,
  distance_sort double precision DEFAULT 0.0,
  recommendation_sort double precision DEFAULT 0.3,
  filter_ingyen boolean DEFAULT false,
  filter_bad_boy boolean DEFAULT false,
  filter_category text DEFAULT NULL
)
RETURNS TABLE(
  id bigint,
  title text,
  description character varying,
  author uuid,
  created_at timestamp with time zone,
  images text[],
  location extensions.geography,
  recommendations integer,
  lat double precision,
  long double precision,
  distance double precision,
  score double precision,
  defaultcontact bigint,
  ingyen boolean,
  category text,
  icon text
)
LANGUAGE sql
AS $function$
  WITH scored AS (
    SELECT
      b.id, b.title, b.description, b.author, b.created_at, b.images, b.location,
      count(br.id)::integer AS recommendations,
      st_y(b.location::geometry) AS lat,
      st_x(b.location::geometry) AS long,
      -- NULL for a "Bárhol" biznisz, and returned that way on purpose.
      CASE WHEN lat != 0 OR long != 0
        THEN st_distance(b.location, st_point(long, lat)::geography)
        ELSE 0.0
      END AS dist,
      -- Semantic score: negated inner product distance (higher = better, 0 to 1 range)
      COALESCE(-(b.embedding <#> query_embedding), 0.0) AS semantic_score,
      -- FTS score: 0-2 (title=1, description=0.5, embedding_text=0.5)
      CASE WHEN query_text != '' THEN (
        (CASE WHEN b.title &@~ query_text THEN 1.0 ELSE 0.0 END)
        + (CASE WHEN b.description &@~ query_text THEN 0.5 ELSE 0.0 END)
        + (CASE WHEN b.embedding_text &@~ query_text THEN 0.5 ELSE 0.0 END)
      ) ELSE 0.0 END AS fts_score,
      b."defaultContact",
      b.ingyen,
      b.category,
      b.icon
    FROM public.buziness b
    JOIN public.profiles p ON p.id = b.author AND p.bad_boy = filter_bad_boy
    LEFT OUTER JOIN public."buzinessRecommendations" br
      ON b.id = br.buziness_id
    WHERE
      (NOT filter_ingyen OR b.ingyen = true)
      AND (filter_category IS NULL OR b.category = filter_category)
      -- A listing with no location is everywhere, so no radius excludes it.
      AND (max_distance <= 0 OR (lat = 0 AND long = 0)
        OR b.location IS NULL
        OR st_distance(b.location, st_point(long, lat)::geography) <= max_distance)
    GROUP BY b.id
  )
  SELECT
    s.id, s.title, s.description, s.author,
    s.created_at, s.images, s.location,
    s.recommendations, s.lat, s.long,
    s.dist AS distance,
    (s.fts_score * fts_weight + s.semantic_score * semantic_weight) AS score,
    s."defaultContact" AS defaultcontact,
    s.ingyen,
    s.category,
    s.icon
  FROM scored s
  WHERE
    CASE
      WHEN query_text = '' THEN true
      ELSE (s.fts_score * fts_weight + s.semantic_score * semantic_weight) > match_threshold
    END
  ORDER BY
    - score_sort * (s.fts_score * fts_weight + s.semantic_score * semantic_weight)
    + distance_sort * (COALESCE(s.dist, 0) / GREATEST(MAX(s.dist) OVER(), 1.0))
    - recommendation_sort * ln(1.0 + s.recommendations)
    ASC,
    COALESCE(s.dist, 0) ASC
  OFFSET CASE WHEN skip >= 0 THEN skip END ROWS
  LIMIT  CASE WHEN take >= 0 THEN take END
$function$;

-- The old function had PUBLIC's grant from before 20261002120000; a new one only gets
-- the default grants, so state who may call it.
REVOKE EXECUTE ON FUNCTION public.hybrid_buziness_search(
  text, extensions.vector, double precision, double precision, double precision,
  integer, integer, double precision, double precision, double precision,
  double precision, double precision, double precision, boolean, boolean, text
) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.hybrid_buziness_search(
  text, extensions.vector, double precision, double precision, double precision,
  integer, integer, double precision, double precision, double precision,
  double precision, double precision, double precision, boolean, boolean, text
) TO authenticated, service_role;

-------------------------------------------------------------------
-- interest_buziness_feed: + p_category, + category/icon a kimenetben.
-- Minden más szó szerint a 20261004120000_tags_review_fixes.sql-ből.
-------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.interest_buziness_feed(text[], boolean, double precision, boolean, boolean, integer, integer, double precision, double precision, double precision);

CREATE OR REPLACE FUNCTION public.interest_buziness_feed(
  p_interests text[],
  p_semantic boolean DEFAULT true,
  p_match_threshold double precision DEFAULT 0.6,
  p_ingyen boolean DEFAULT false,
  p_bad_boy boolean DEFAULT false,
  p_skip integer DEFAULT 0,
  p_take integer DEFAULT 20,
  p_lat double precision DEFAULT NULL,
  p_long double precision DEFAULT NULL,
  p_max_distance double precision DEFAULT NULL,
  p_category text DEFAULT NULL
)
RETURNS TABLE(
  id bigint,
  title text,
  description character varying,
  author uuid,
  created_at timestamp with time zone,
  images text[],
  location extensions.geography,
  radius real,
  recommendations integer,
  lat double precision,
  long double precision,
  distance double precision,
  defaultcontact bigint,
  ingyen boolean,
  is_match boolean,
  category text,
  icon text
)
LANGUAGE sql
STABLE
-- extensions is on the path because this leans on three of them: pgroonga's &@~,
-- pgvector's <#> and PostGIS.
SET search_path = public, extensions
AS $function$
  WITH q AS (
    -- The pgroonga query, ORed across the tags. ESCAPING IS load-bearing: the tags are
    -- user input and pgroonga's query language has operators (OR, -, parentheses,
    -- quotes). Each tag is wrapped in quotes with its own quotes and backslashes
    -- escaped, so its contents can never be read as syntax. NULL when there are no
    -- usable tags, which makes the literal half below match nothing.
    SELECT string_agg(
             '"' || replace(replace(t, '\', '\\'), '"', '\"') || '"',
             ' OR '
           ) AS literal
    FROM unnest(COALESCE(p_interests, ARRAY[]::text[])) AS t
    WHERE btrim(t) <> ''
  ),
  here AS (
    SELECT CASE WHEN p_lat IS NOT NULL AND p_long IS NOT NULL
                THEN st_point(p_long, p_lat)::geography END AS pt
  ),
  interest AS (
    -- The interest tags' own vectors, straight out of the dictionary. Nothing is
    -- embedded at request time; embed-tags fills these in ahead of us.
    SELECT tg.embedding
    FROM public.tags tg
    WHERE tg.embedding IS NOT NULL
      AND tg.normalized = ANY (
        SELECT public.normalize_tag(x)
        FROM unnest(COALESCE(p_interests, ARRAY[]::text[])) AS x
      )
  ),
  near_tags AS (
    -- Every dictionary tag close to ANY interest, found once for the whole call.
    -- Tag against tag, never against buziness.embedding — that column blends the name,
    -- every tag and the description into one vector, on which ORing the tags would
    -- collapse into ANDing them.
    SELECT btag.id
    FROM public.tags btag
    WHERE p_semantic
      AND btag.embedding IS NOT NULL
      AND EXISTS (
        SELECT 1 FROM interest i
        WHERE (-(btag.embedding <#> i.embedding)) > p_match_threshold
      )
  ),
  matched AS (
    -- Semantic half: ANY of the listing's own tags is near ANY interest.
    SELECT bt.buziness_id AS id
    FROM public.buziness_tags bt
    WHERE bt.tag_id IN (SELECT id FROM near_tags)
    UNION
    -- Literal half: an interest appears in the title (pgroonga index ix_memos_content).
    SELECT b.id
    FROM public.buziness b
    WHERE (SELECT literal FROM q) IS NOT NULL
      AND b.title &@~ (SELECT literal FROM q)
  ),
  page AS (
    SELECT
      b.id,
      (m.id IS NOT NULL) AS is_match,
      -- No location or no limit from the caller means everything counts as in range.
      COALESCE(
        p_max_distance IS NULL OR p_max_distance <= 0 OR h.pt IS NULL
          OR st_dwithin(b.location, h.pt, p_max_distance),
        false
      ) AS in_range
    FROM public.buziness b
    JOIN public.profiles p ON p.id = b.author AND p.bad_boy = p_bad_boy
    CROSS JOIN here h
    LEFT JOIN matched m ON m.id = b.id
    WHERE (NOT p_ingyen OR b.ingyen = true)
      AND (p_category IS NULL OR b.category = p_category)
    -- One fully deterministic ordering, so skip-based paging neither repeats nor drops
    -- rows. With no interests and no location this is exactly the old
    -- "created_at DESC, id DESC".
    ORDER BY in_range DESC, is_match DESC, b.created_at DESC, b.id DESC
    OFFSET GREATEST(COALESCE(p_skip, 0), 0)
    LIMIT  LEAST(GREATEST(COALESCE(p_take, 20), 1), 100)
  )
  SELECT
    b.id, b.title, b.description, b.author, b.created_at, b.images, b.location,
    b.radius,
    (SELECT count(*)::integer FROM public."buzinessRecommendations" br
      WHERE br.buziness_id = b.id) AS recommendations,
    st_y(b.location::geometry) AS lat,
    st_x(b.location::geometry) AS long,
    CASE WHEN h.pt IS NOT NULL THEN st_distance(b.location, h.pt) END AS distance,
    b."defaultContact",
    b.ingyen,
    pg.is_match,
    b.category,
    b.icon
  FROM page pg
  JOIN public.buziness b ON b.id = pg.id
  CROSS JOIN here h
  ORDER BY pg.in_range DESC, pg.is_match DESC, b.created_at DESC, b.id DESC
$function$;

-- Only the business-search edge function calls it, with the service role.
REVOKE EXECUTE ON FUNCTION public.interest_buziness_feed(text[], boolean, double precision, boolean, boolean, integer, integer, double precision, double precision, double precision, text)
  FROM PUBLIC, anon, authenticated;
GRANT  EXECUTE ON FUNCTION public.interest_buziness_feed(text[], boolean, double precision, boolean, boolean, integer, integer, double precision, double precision, double precision, text)
  TO service_role;

-------------------------------------------------------------------
-- get_public_buziness: a kijelentkezett nézet is lássa a kategóriát és az ikont.
-- Szó szerint a 20261003120000_revoke_anon_table_access.sql-ből, plusz a két mező.
-- A szignatúra nem változik, a meglévő grantok maradnak.
-------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_public_buziness(p_id bigint)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT jsonb_build_object(
    'id', b.id,
    'title', b.title,
    'description', b.description,
    'images', b.images,
    'ingyen', b.ingyen,
    'category', b.category,
    'icon', b.icon,
    'location', b.location::text,
    'radius', b.radius,
    'created_at', b.created_at,
    'author', b.author,
    'defaultContact', b."defaultContact",
    'public', b."public",
    'profiles', jsonb_build_object('full_name', p.full_name, 'avatar_url', p.avatar_url),
    'contacts', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
          'id', c.id, 'author', c.author, 'created_at', c.created_at,
          'data', c.data, 'public', c."public", 'title', c.title, 'type', c.type
        ) ORDER BY c.id)
      FROM public.contacts c
      WHERE c.author = b.author AND c."public" IS DISTINCT FROM false
    ), '[]'::jsonb),
    'recommendations', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
          'id', r.id, 'author', r.author, 'buziness_id', r.buziness_id, 'created_at', r.created_at,
          'profiles', jsonb_build_object('full_name', rp.full_name, 'avatar_url', rp.avatar_url)
        ) ORDER BY r.created_at)
      FROM public."buzinessRecommendations" r
      JOIN public.profiles rp ON rp.id = r.author
      WHERE r.buziness_id = b.id AND rp.bad_boy IS NOT TRUE
    ), '[]'::jsonb),
    'comments', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
          'id', cm.id, 'author', cm.author, 'created_at', cm.created_at,
          'key', cm.key, 'text', cm.text, 'image', cm.image,
          'profiles', jsonb_build_object('full_name', cp.full_name)
        ) ORDER BY cm.created_at DESC)
      FROM public.comments cm
      JOIN public.profiles cp ON cp.id = cm.author
      WHERE cm.key = 'buziness/' || b.id AND cp.bad_boy IS NOT TRUE
    ), '[]'::jsonb)
  )
  FROM public.buziness b
  JOIN public.profiles p ON p.id = b.author
  WHERE b.id = p_id
    AND b."public"
    AND p.bad_boy IS NOT TRUE;
$$;
