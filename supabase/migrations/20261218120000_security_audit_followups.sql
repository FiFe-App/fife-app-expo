-- Security audit, December 2026 (see SECURITY_AUDIT.md).
--
-- 1. Membership and contact helpers answered questions about any user.
--    is_group_chat_member(group, user), count_user_contacts(user) and
--    user_has_buziness(user) are SECURITY DEFINER, so they read past RLS, and
--    every signed-in user may call them with anybody's id: "is X in this private
--    group?", "how many contacts does X have?". Every policy that uses them
--    passes the caller's own id, so they now answer for the caller only and
--    say false / 0 for anyone else. The signatures stay, so the policies are
--    untouched.
--
-- 2. The stale send_notification_on_new_event trigger (open follow-up 6 of the
--    September audit) posted every events insert/update to a `push` edge
--    function that no longer exists. Dropped.

-------------------------------------------------------------------
-- 1. Helpers answer for the caller only
-------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_group_chat_member(p_group_id uuid, p_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p_user_id = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.group_chat_members
      WHERE group_id = p_group_id AND user_id = p_user_id
    );
$$;

CREATE OR REPLACE FUNCTION public.count_user_contacts(user_id uuid)
RETURNS bigint
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COUNT(*)
  FROM public.contacts
  WHERE contacts.author = user_id
    AND user_id = (SELECT auth.uid())
    AND contacts.data IS NOT NULL
    AND contacts.data != '';
$$;

CREATE OR REPLACE FUNCTION public.user_has_buziness(user_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT user_id = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.buziness WHERE buziness.author = user_id
    );
$$;

-- CREATE OR REPLACE keeps the existing grants; restated so this file reads whole.
REVOKE EXECUTE ON FUNCTION public.is_group_chat_member(uuid, uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.count_user_contacts(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.user_has_buziness(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_group_chat_member(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.count_user_contacts(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.user_has_buziness(uuid) TO authenticated;

-------------------------------------------------------------------
-- 2. Stale webhook trigger
-------------------------------------------------------------------
DO $$
BEGIN
  IF to_regclass('public.events') IS NOT NULL THEN
    DROP TRIGGER IF EXISTS send_notification_on_new_event ON public.events;
  END IF;
END
$$;
