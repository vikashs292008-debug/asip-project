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

-- 4. Peer Connection Requests table (required before unlocking Chat & Calls)
CREATE TABLE IF NOT EXISTS public.user_connections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    requester_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    receiver_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'ignored')),
    note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_conn_distinct_users CHECK (requester_id <> receiver_id)
);

CREATE INDEX IF NOT EXISTS idx_user_connections_requester ON public.user_connections(requester_id);
CREATE INDEX IF NOT EXISTS idx_user_connections_receiver ON public.user_connections(receiver_id);

ALTER TABLE public.user_connections ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Participants can view connections" ON public.user_connections;
CREATE POLICY "Participants can view connections"
ON public.user_connections FOR SELECT
TO authenticated
USING (requester_id = auth.uid() OR receiver_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Users can send connection requests" ON public.user_connections;
CREATE POLICY "Users can send connection requests"
ON public.user_connections FOR INSERT
TO authenticated
WITH CHECK (requester_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Participants can update connections" ON public.user_connections;
CREATE POLICY "Participants can update connections"
ON public.user_connections FOR UPDATE
TO authenticated
USING (requester_id = auth.uid() OR receiver_id = auth.uid() OR public.is_admin())
WITH CHECK (requester_id = auth.uid() OR receiver_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Requester can undo pending connection" ON public.user_connections;
CREATE POLICY "Requester can undo pending connection"
ON public.user_connections FOR DELETE
TO authenticated
USING (requester_id = auth.uid() OR receiver_id = auth.uid() OR public.is_admin());

-- 4b. Allow authenticated users to dispatch notifications (including connection requests & acceptances)
ALTER TABLE public.notifications DROP CONSTRAINT IF EXISTS notifications_type_check;
ALTER TABLE public.notifications
    ADD CONSTRAINT notifications_type_check CHECK (
        type IN (
            'request_received', 'request_accepted', 'request_declined',
            'session_scheduled', 'session_cancelled', 'new_message',
            'opportunity_approved', 'opportunity_rejected', 'event_reminder',
            'mentor_approved', 'feedback_received', 'announcement',
            'connection_request', 'connection_accepted'
        )
    );

DROP POLICY IF EXISTS "Authenticated users can send notifications" ON public.notifications;
CREATE POLICY "Authenticated users can send notifications"
ON public.notifications FOR INSERT
TO authenticated
WITH CHECK (auth.uid() IS NOT NULL);

-- 4c. Persistent Call Invites (lets offline / returning users answer active calls or see missed calls)
CREATE TABLE IF NOT EXISTS public.call_invites (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    room_id TEXT NOT NULL,
    caller_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    callee_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    mode TEXT NOT NULL DEFAULT 'video' CHECK (mode IN ('audio', 'video')),
    status TEXT NOT NULL DEFAULT 'ringing' CHECK (status IN ('ringing', 'accepted', 'declined', 'ended', 'missed')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_call_invites_callee_status ON public.call_invites(callee_id, status, created_at DESC);

ALTER TABLE public.call_invites ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Call participants can view call invites" ON public.call_invites;
CREATE POLICY "Call participants can view call invites"
ON public.call_invites FOR SELECT
TO authenticated
USING (caller_id = auth.uid() OR callee_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Callers can create call invites" ON public.call_invites;
CREATE POLICY "Callers can create call invites"
ON public.call_invites FOR INSERT
TO authenticated
WITH CHECK (caller_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Call participants can update call invites" ON public.call_invites;
CREATE POLICY "Call participants can update call invites"
ON public.call_invites FOR UPDATE
TO authenticated
USING (caller_id = auth.uid() OR callee_id = auth.uid() OR public.is_admin())
WITH CHECK (caller_id = auth.uid() OR callee_id = auth.uid() OR public.is_admin());

-- 5. Ensure Realtime broadcasts INSERT/UPDATE/DELETE changes cleanly
DO $$
DECLARE
    tbl TEXT;
BEGIN
    FOREACH tbl IN ARRAY ARRAY['profiles', 'mentor_profiles', 'conversations', 'messages', 'notifications', 'user_connections', 'call_invites']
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
