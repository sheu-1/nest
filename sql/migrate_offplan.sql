-- =============================================================================
-- Migration: Support Off-Plan / Under Development Listings & Interest Requests
-- =============================================================================

-- 1. Add off-plan metadata columns to listings table
ALTER TABLE listings 
  ADD COLUMN IF NOT EXISTS completion_date text,
  ADD COLUMN IF NOT EXISTS developer_name text,
  ADD COLUMN IF NOT EXISTS units_total integer,
  ADD COLUMN IF NOT EXISTS units_available integer;

-- 2. Create offplan_interests table for "Register Interest" submissions
CREATE TABLE IF NOT EXISTS offplan_interests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid REFERENCES listings(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  name text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL,
  notes text,
  created_at timestamp with time zone DEFAULT now()
);

-- Enable Row Level Security (RLS)
ALTER TABLE offplan_interests ENABLE ROW LEVEL SECURITY;

-- Allow anyone to insert interest (registering leads)
DROP POLICY IF EXISTS "Anyone can insert interest" ON offplan_interests;
CREATE POLICY "Anyone can insert interest" ON offplan_interests 
  FOR INSERT WITH CHECK (true);

-- Allow landlords to view leads for their own property listings
DROP POLICY IF EXISTS "Landlords view own property interests" ON offplan_interests;
CREATE POLICY "Landlords view own property interests" ON offplan_interests
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM listings 
      WHERE listings.id = offplan_interests.listing_id 
      AND listings.landlord_id = auth.uid()
    )
  );

-- Grant privileges
GRANT ALL ON TABLE offplan_interests TO authenticated;
GRANT ALL ON TABLE offplan_interests TO anon;
