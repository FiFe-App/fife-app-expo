-- Failed logins to the admin panel (admin/netlify/functions/login.ts).
--
-- The panel has one shared password and the login endpoint is public, so it was
-- open to guessing at any speed (September audit, follow-up 3). Netlify
-- functions keep no state between calls, so the attempts are counted here: the
-- function refuses to check a password for a client with too many recent
-- failures, and for everyone when the whole endpoint is being hammered.
--
-- Only the service role (the Netlify function) ever touches this table.

CREATE TABLE IF NOT EXISTS public.admin_login_attempts (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  created_at  timestamptz NOT NULL DEFAULT now(),
  -- sha256 of the client's address, never the address itself.
  client_hash text NOT NULL
);

CREATE INDEX IF NOT EXISTS admin_login_attempts_recent_idx
  ON public.admin_login_attempts (created_at DESC, client_hash);

ALTER TABLE public.admin_login_attempts ENABLE ROW LEVEL SECURITY;
-- No policies: RLS with none denies every role but the service role.
REVOKE ALL ON public.admin_login_attempts FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.admin_login_attempts TO service_role;
