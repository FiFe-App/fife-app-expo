-- A profil „Lakhelyed környéke” maszkolása.
--
-- Eddig a pontos pont került a profiles.location-be. A nearest_profiles a kimenetet ugyan
-- kerekítette, de a szűrése a pontos ponton ment (ST_Distance(...) <= p_distance + radius):
-- a p_distance léptetésével, több középpontból a pontos hely kiszámolható volt. A regisztráció
-- pedig a raw_user_meta_data-ban is otthagyta a pontos pontot (és vele minden JWT
-- user_metadata-jában).
--
-- Mostantól a szerver soha nem tárol pontos lakhelyet: egy ~500 m-es rács cellájának közepét
-- tárolja. Egy trigger csinálja, így minden írási út (RPC, handle_new_user, service role)
-- maszkolt. Az app ugyanezt a képletet futtatja küldés előtt (lib/location/maskLocation.ts).

-------------------------------------------------------------------
-- 1. A rács. A cella közepe önmagára képeződik, tehát a maszkolás idempotens.
-------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.mask_location(p_location extensions.geography)
RETURNS extensions.geography
LANGUAGE plpgsql
IMMUTABLE
SET search_path = ''
AS $$
DECLARE
  -- 500 m szélességi fokban. A hosszúsági lépés a cella szélességéhez igazodik, így a cella
  -- mindenhol kb. 500 × 500 m.
  lat_step constant double precision := 500.0 / 111320.0;
  lat double precision;
  lng double precision;
  lat_c double precision;
  lng_step double precision;
  lng_c double precision;
BEGIN
  IF p_location IS NULL THEN
    RETURN NULL;
  END IF;
  lat := extensions.ST_Y(p_location::extensions.geometry);
  lng := extensions.ST_X(p_location::extensions.geometry);
  lat_c := floor(lat / lat_step) * lat_step + lat_step / 2;
  lng_step := lat_step / GREATEST(cos(radians(lat_c)), 0.01);
  lng_c := floor(lng / lng_step) * lng_step + lng_step / 2;
  RETURN extensions.ST_SetSRID(extensions.ST_MakePoint(lng_c, lat_c), 4326)::extensions.geography;
END;
$$;

-- Plain arithmetic, open to every role: the trigger below runs as whoever writes the row.

-------------------------------------------------------------------
-- 2. Minden írás maszkolt, és a körzet korlátos (a körzet hozzáadódik a keresési
--    távolsághoz: egy hatalmas körzettel valaki mindenki keresésében megjelenne).
-------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.mask_profile_location()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.location := public.mask_location(NEW.location);
  IF NEW.location_radius_m IS NOT NULL THEN
    NEW.location_radius_m := LEAST(GREATEST(NEW.location_radius_m, 0), 5000);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_mask_location ON public.profiles;
CREATE TRIGGER profiles_mask_location
  BEFORE INSERT OR UPDATE OF location, location_radius_m ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.mask_profile_location();

-------------------------------------------------------------------
-- 3. Az írófüggvény: értelmes koordinátát fogad el, a többit a trigger intézi.
-------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.update_my_profile_location(
    "lat" double precision,
    "long" double precision,
    "radius_m" real
  ) RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;
  IF lat IS NOT NULL AND long IS NOT NULL
     AND (lat NOT BETWEEN -90 AND 90 OR long NOT BETWEEN -180 AND 180) THEN
    RAISE EXCEPTION 'Invalid location';
  END IF;

  UPDATE public.profiles
  SET location = CASE
      WHEN lat IS NULL OR long IS NULL THEN NULL
      ELSE ST_SetSRID(ST_MakePoint(long, lat), 4326)::geography
    END,
    location_radius_m = radius_m
  WHERE id = auth.uid();
END;
$$;

REVOKE EXECUTE ON FUNCTION public.update_my_profile_location(double precision, double precision, real) FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.update_my_profile_location(double precision, double precision, real) TO authenticated;

-------------------------------------------------------------------
-- 4. A regisztráció metaadata: a hely csak a profil létrehozásáig kell (handle_new_user,
--    on_auth_user_created). Ez a trigger utána fut (az AFTER triggerek név szerinti
--    sorrendben futnak: "on_..." < "strip_..."), és kiveszi a helyet a metaadatból, hogy ne
--    maradjon ott, és ne kerüljön bele a tokenekbe.
-------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.strip_location_from_user_metadata()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NEW.raw_user_meta_data ? 'location' OR NEW.raw_user_meta_data ? 'location_radius_m' THEN
    UPDATE auth.users
    SET raw_user_meta_data = raw_user_meta_data - 'location' - 'location_radius_m'
    WHERE id = NEW.id;
  END IF;
  RETURN NEW;
END;
$$;

ALTER FUNCTION public.strip_location_from_user_metadata() OWNER TO postgres;
REVOKE EXECUTE ON FUNCTION public.strip_location_from_user_metadata() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS strip_location_from_user_metadata ON auth.users;
CREATE TRIGGER strip_location_from_user_metadata
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.strip_location_from_user_metadata();

-------------------------------------------------------------------
-- 5. Visszamenőleg: a meglévő pontok maszkolása (a trigger végzi), és a metaadat kitakarítása.
-------------------------------------------------------------------
UPDATE public.profiles SET location = location WHERE location IS NOT NULL;

UPDATE auth.users
SET raw_user_meta_data = raw_user_meta_data - 'location' - 'location_radius_m'
WHERE raw_user_meta_data ? 'location' OR raw_user_meta_data ? 'location_radius_m';

-------------------------------------------------------------------
-- 6. nearest_profiles: a tárolt pont már maszkolt, azt adja vissza. A 2 tizedesre kerekítés
--    (~1 km-es rács) több cellát vonna össze, és a pinek egymásra kerülnének. A távolság
--    kerekítése marad. Szignatúra és kimenet változatlan.
-------------------------------------------------------------------
CREATE OR REPLACE FUNCTION "public"."nearest_profiles"(
    "p_lat" double precision,
    "p_long" double precision,
    "p_distance" double precision,
    "skip" integer DEFAULT 0,
    "take" integer DEFAULT 6
) RETURNS TABLE(
    "id" uuid,
    "full_name" text,
    "username" text,
    "avatar_url" text,
    "website" text,
    "created_at" timestamp without time zone,
    "recommendations" bigint,
    "lat" double precision,
    "long" double precision,
    "distance" double precision,
    "buzinesses" json
)
LANGUAGE "plpgsql"
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  max_distance constant double precision := 100000; -- matches the app's 100 km search
  radius double precision := LEAST(GREATEST(COALESCE(p_distance, 0), 0), max_distance);
  page_size integer := LEAST(GREATEST(COALESCE("take", 6), 0), 50);
  page_offset integer := GREATEST(COALESCE("skip", 0), 0);
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;
  -- Bad boys silently get nothing
  IF public.is_bad_boy() THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    p.id,
    p.full_name,
    p.username,
    p.avatar_url,
    p.website,
    p.created_at,
    (SELECT COUNT(*) FROM public."profileRecommendations" pr WHERE pr.profile_id = p.id) AS recommendations,
    -- The stored point is the centre of a ~500 m cell (mask_profile_location), never a home.
    ST_Y(p.location::geometry) AS lat,
    ST_X(p.location::geometry) AS long,
    -- rounded to 100 m so distances from several points can't trilaterate
    (ROUND(ST_Distance(p.location, ST_Point(p_long, p_lat)::geography)::numeric, -2))::double precision AS distance,
    COALESCE(
      (SELECT JSON_AGG(ROW_TO_JSON(b))
       FROM (
         SELECT bz.id, bz.title, bz.description, bz.author, bz.created_at,
                bz.images, bz.ingyen, bz.radius, bz."defaultContact"
         FROM public.buziness bz
         WHERE bz.author = p.id
       ) b),
      '[]'::json
    ) AS buzinesses
  FROM public.profiles p
  WHERE
    p.location IS NOT NULL
    AND p.id IS DISTINCT FROM auth.uid()
    AND p.bad_boy = public.is_bad_boy()
    AND NOT public.is_blocked_by(p.id)
    AND ST_Distance(p.location, ST_Point(p_long, p_lat)::geography) <= radius + COALESCE(p.location_radius_m, 0)
  ORDER BY ST_Distance(p.location, ST_Point(p_long, p_lat)::geography) ASC
  OFFSET page_offset
  LIMIT page_size;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.nearest_profiles(double precision, double precision, double precision, integer, integer) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.nearest_profiles(double precision, double precision, double precision, integer, integer) FROM anon;
GRANT EXECUTE ON FUNCTION public.nearest_profiles(double precision, double precision, double precision, integer, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.nearest_profiles(double precision, double precision, double precision, integer, integer) TO service_role;
