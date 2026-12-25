-- ============================================================================
-- DreamConnect — Realtime Chat, Peer Calls & Orphan Profile Cleanup Migration
-- Migration: 20261225010000_fix_chat_calls_and_profile_sync.sql
--
-- FIXES:
--   1. Deletes orphaned public.profiles rows whose auth.users account was
--      deleted in Supabase Auth, and adds a clean trigger so future Auth
--      deletions always cascade-delete from public.profiles.
--   2. Makes conversations.mentorship_request_id nullable so direct peer chats
--      between any two DreamConnect users persist in Postgres.
--   3. Restores authenticated participant INSERT/UPDATE RLS policies on
--      conversations and SELECT/INSERT RLS policies on messages.
--   4. Enables Supabase Realtime publication for profiles, conversations, messages.
-- ============================================================================

-- 1. Remove orphaned public.profiles rows whose auth.users record no longer exists
DELETE FROM public.profiles p
WHERE NOT EXISTS (
    SELECT 1 FROM auth.users u WHERE u.id = p.id
);

-- Ensure Auth user deletion always cleans up public.profiles immediately
CREATE OR REPLACE FUNCTION public.handle_auth_user_deleted()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
BEGIN
    DELETE FROM public.profiles WHERE id = OLD.id;
    RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_deleted ON auth.users;
CREATE TRIGGER on_auth_user_deleted
    AFTER DELETE ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_auth_user_deleted();

-- 2. Allow direct conversations without requiring a prior mentorship_request row
ALTER TABLE public.conversations
    ALTER COLUMN mentorship_request_id DROP NOT NULL;

-- 3. Participant RLS policies for conversations & messages
DROP POLICY IF EXISTS "Conversation participants can view conversation" ON public.conversations;
CREATE POLICY "Conversation participants can view conversation"
ON public.conversations FOR SELECT
TO authenticated
USING (student_id = auth.uid() OR mentor_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Conversation participants can create conversation" ON public.conversations;
CREATE POLICY "Conversation participants can create conversation"
ON public.conversations FOR INSERT
TO authenticated
WITH CHECK (student_id = auth.uid() OR mentor_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Conversation participants can update conversation" ON public.conversations;
CREATE POLICY "Conversation participants can update conversation"
ON public.conversations FOR UPDATE
TO authenticated
USING (student_id = auth.uid() OR mentor_id = auth.uid() OR public.is_admin())
WITH CHECK (student_id = auth.uid() OR mentor_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Conversation participants can view messages" ON public.messages;
CREATE POLICY "Conversation participants can view messages"
ON public.messages FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.conversations c
        WHERE c.id = messages.conversation_id
          AND (c.student_id = auth.uid() OR c.mentor_id = auth.uid() OR public.is_admin())
    )
);

DROP POLICY IF EXISTS "Participants can insert messages" ON public.messages;
CREATE POLICY "Participants can insert messages"
ON public.messages FOR INSERT
TO authenticated
WITH CHECK (
    sender_id = auth.uid() AND
    EXISTS (
        SELECT 1 FROM public.conversations c
        WHERE c.id = conversation_id
          AND (c.student_id = auth.uid() OR c.mentor_id = auth.uid() OR public.is_admin())
    )
);

-- 4. Ensure Realtime broadcasts INSERT/UPDATE/DELETE changes cleanly
DO $$
DECLARE
    tbl TEXT;
BEGIN
    FOREACH tbl IN ARRAY ARRAY['profiles', 'mentor_profiles', 'conversations', 'messages', 'notifications']
    LOOP
        IF to_regclass('public.' || tbl) IS NOT NULL THEN
            BEGIN
                EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', tbl);
            EXCEPTION WHEN duplicate_object THEN
                NULL;
            END;
        END IF;
    END LOOP;
END $$;
