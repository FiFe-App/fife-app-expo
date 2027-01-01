-- App Store guideline 1.2: blocking an abusive user must
--   1. remove their content from the blocker's feed straight away, and
--   2. tell the developer.
--
-- 1. Blocks used to hide the profile (RLS on profiles) and, client-side, chat
--    messages and comments — but a blocked user's biznisz (and so the search
--    results) and comments were still readable. Both SELECT policies now drop
--    rows whose author is on either side of a block, same as requests do.
--    hybrid_buziness_search is SECURITY INVOKER, so the policy covers search.
--
-- 2. A new block alerts the operator the same way a new report does (see
--    20261029130000_admin_alert_triggers.sql).

DROP POLICY IF EXISTS "Enable read access for all users" ON public.buziness;
CREATE POLICY "Enable read access for all users"
  ON public.buziness AS PERMISSIVE FOR SELECT TO public
  USING (
    author = auth.uid()
    OR (public.in_my_world(author) AND NOT public.is_blocked_by(author))
  );

DROP POLICY IF EXISTS "Enable read access for all users" ON public.comments;
CREATE POLICY "Enable read access for all users"
  ON public.comments AS PERMISSIVE FOR SELECT TO public
  USING (
    author = auth.uid()
    OR (public.in_my_world(author) AND NOT public.is_blocked_by(author))
  );

DROP TRIGGER IF EXISTS on_block_created ON public.blocked_users;
CREATE TRIGGER on_block_created
  AFTER INSERT ON public.blocked_users
  FOR EACH ROW
  EXECUTE FUNCTION public.trigger_notify_on_record_created();
