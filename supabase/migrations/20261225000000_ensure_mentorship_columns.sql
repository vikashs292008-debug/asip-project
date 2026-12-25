-- Ensure optional mentorship metadata columns exist in live PostgreSQL schema
ALTER TABLE IF EXISTS public.mentor_profiles
  ADD COLUMN IF NOT EXISTS verification_notes TEXT;

ALTER TABLE IF EXISTS public.mentorship_requests
  ADD COLUMN IF NOT EXISTS mentor_response TEXT;

ALTER TABLE IF EXISTS public.mentorship_sessions
  ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS location_description TEXT;
