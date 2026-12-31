-- Failed admin logins: index for the limit across all addresses.
--
-- The table itself comes from 20261111120000_harden_admin.sql. This file used to
-- create a second version of it (client_hash instead of ip), from the time when
-- the two admin security updates lived on separate branches. The version stays,
-- so a database that already ran it keeps a matching migration history.
--
-- admin/netlify/functions/_lib/rateLimit.ts counts per IP (permanent ban) and
-- in total (login pauses for everyone, against distributed guessing).

CREATE INDEX IF NOT EXISTS admin_login_attempts_created_idx
  ON public.admin_login_attempts (created_at DESC);

GRANT ALL ON public.admin_login_attempts TO service_role;
GRANT ALL ON public.admin_ip_bans TO service_role;
