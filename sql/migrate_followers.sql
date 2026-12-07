-- =============================================================================
-- Migration: Landlord Followers
-- Run in Supabase Dashboard -> SQL Editor
-- Safe to re-run (uses IF NOT EXISTS / DROP POLICY IF EXISTS)
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.landlord_followers (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  landlord_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  follower_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  created_at  timestamptz DEFAULT now(),
  UNIQUE (landlord_id, follower_id)
);

CREATE INDEX IF NOT EXISTS idx_landlord_followers_landlord ON public.landlord_followers(landlord_id);
CREATE INDEX IF NOT EXISTS idx_landlord_followers_follower ON public.landlord_followers(follower_id);

ALTER TABLE public.landlord_followers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view follower counts" ON public.landlord_followers;
CREATE POLICY "Anyone can view follower counts"
  ON public.landlord_followers FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Users can follow landlords" ON public.landlord_followers;
CREATE POLICY "Users can follow landlords"
  ON public.landlord_followers FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = follower_id AND auth.uid() <> landlord_id);

DROP POLICY IF EXISTS "Users can unfollow landlords" ON public.landlord_followers;
CREATE POLICY "Users can unfollow landlords"
  ON public.landlord_followers FOR DELETE
  TO authenticated
  USING (auth.uid() = follower_id);
