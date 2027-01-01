-- Moderation from the admin panel.
--
-- Until now a report only sent an alert email: there was no way to mark it
-- handled, and nothing recorded what was done about it. This adds:
--   * a status on every report (open → resolved / dismissed), with when, what
--     was done and an optional note;
--   * moderation_actions, an append-only log of every action the admin panel
--     takes (delete content, ghost, ban, …), so a decision can be looked up and
--     reversed later.
-- Both are read and written only by the service role (the admin panel's
-- Netlify functions). App users still only insert reports.

ALTER TABLE public.reports
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'open',
  ADD COLUMN IF NOT EXISTS resolved_at timestamptz,
  -- the action that closed it: dismiss, resolve, delete_content, ghost_user, …
  ADD COLUMN IF NOT EXISTS resolution text,
  ADD COLUMN IF NOT EXISTS moderator_note text;

ALTER TABLE public.reports DROP CONSTRAINT IF EXISTS reports_status_check;
ALTER TABLE public.reports
  ADD CONSTRAINT reports_status_check
  CHECK (status IN ('open', 'resolved', 'dismissed'));

CREATE INDEX IF NOT EXISTS reports_status_created_idx
  ON public.reports (status, created_at DESC);
CREATE INDEX IF NOT EXISTS reports_reported_profile_idx
  ON public.reports (reported_profile_id);

-- The table was granted ALL to authenticated, so a user could file a report
-- that is already "dismissed" (or pick its id). Reporters write exactly the
-- columns components/user/ReportContentModal.tsx sends; the rest is defaulted.
REVOKE ALL ON public.reports FROM anon, authenticated;
GRANT INSERT (author, reported_profile_id, target_type, target_id, target_excerpt, reason, description)
  ON public.reports TO authenticated;
GRANT ALL ON public.reports TO service_role;

CREATE TABLE IF NOT EXISTS public.moderation_actions (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now(),
  report_id bigint REFERENCES public.reports(id) ON DELETE SET NULL,
  action text NOT NULL CHECK (action IN (
    'dismiss', 'resolve', 'reopen', 'delete_content', 'remove_avatar',
    'ghost_user', 'unghost_user', 'ban_user', 'unban_user'
  )),
  -- no FK: the log has to outlive a deleted account
  target_user uuid,
  target_type text,
  target_id text,
  -- what the content said when it was removed
  target_excerpt text,
  note text
);

CREATE INDEX IF NOT EXISTS moderation_actions_target_user_idx
  ON public.moderation_actions (target_user, created_at DESC);
CREATE INDEX IF NOT EXISTS moderation_actions_report_idx
  ON public.moderation_actions (report_id);

ALTER TABLE public.moderation_actions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.moderation_actions FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.moderation_actions TO service_role;
