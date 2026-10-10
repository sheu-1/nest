-- =============================================================================
-- NEST -- PHONE OTP VERIFICATION MIGRATION
-- Run in Supabase SQL Editor: Project -> SQL Editor -> New Query
-- Safe to re-run: uses IF NOT EXISTS / DROP POLICY IF EXISTS guards
-- =============================================================================

-- 1. Add verified_phone column to profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS verified_phone TEXT;

-- 2. RLS: Allow authenticated users to update their OWN profile verification fields
DROP POLICY IF EXISTS "Users can update own verification fields" ON public.profiles;
CREATE POLICY "Users can update own verification fields"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- 3. RLS: Allow authenticated users to SELECT their own profile (defensive add)
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);
