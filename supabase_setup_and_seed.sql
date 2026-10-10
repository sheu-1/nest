-- NEST APP SUPABASE INITIALIZATION SCRIPT
-- Run this in the Supabase SQL Editor

-- 1. PROFILES TABLE (Extends Supabase Auth)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
  name TEXT,
  email TEXT,
  avatar_url TEXT,
  role TEXT DEFAULT 'tenant', -- 'tenant' or 'landlord'
  rating FLOAT DEFAULT 5.0,
  id_number TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. LISTINGS TABLE
CREATE TABLE IF NOT EXISTS public.listings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  landlord_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  location TEXT NOT NULL,
  price DECIMAL NOT NULL,
  property_type TEXT NOT NULL, -- 'Apartment', 'House', 'Studio', 'Villa'
  beds INTEGER NOT NULL,
  baths INTEGER NOT NULL,
  sqft INTEGER,
  description TEXT,
  images TEXT[], -- Array of image URLs
  latitude DECIMAL,
  longitude DECIMAL,

  emoji TEXT DEFAULT '🏠',
  is_verified BOOLEAN DEFAULT FALSE,
  status TEXT DEFAULT 'Available', -- 'Available', 'Taken'
  amenities TEXT[], -- Array of strings
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. SAVED LISTINGS (Favorites)
CREATE TABLE IF NOT EXISTS public.saved_listings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  listing_id UUID REFERENCES public.listings(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, listing_id)
);

-- 4. CONVERSATIONS
CREATE TABLE IF NOT EXISTS public.conversations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  landlord_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  listing_id UUID REFERENCES public.listings(id) ON DELETE CASCADE,
  last_message TEXT,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. MESSAGES
CREATE TABLE IF NOT EXISTS public.messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  conversation_id UUID REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ROW LEVEL SECURITY (RLS) SETTINGS

-- Enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

-- Profiles Policies
DROP POLICY IF EXISTS "Public profiles are viewable by everyone" ON public.profiles;
CREATE POLICY "Public profiles are viewable by everyone" ON public.profiles FOR SELECT USING (true);

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- Listings Policies
DROP POLICY IF EXISTS "Listings are viewable by everyone" ON public.listings;
CREATE POLICY "Listings are viewable by everyone" ON public.listings FOR SELECT USING (true);

DROP POLICY IF EXISTS "Landlords can insert listings" ON public.listings;
CREATE POLICY "Landlords can insert listings" ON public.listings FOR INSERT WITH CHECK (auth.uid() = landlord_id);

DROP POLICY IF EXISTS "Landlords can update own listings" ON public.listings;
CREATE POLICY "Landlords can update own listings" ON public.listings FOR UPDATE USING (auth.uid() = landlord_id);

-- Saved Listings Policies
DROP POLICY IF EXISTS "Users can view own saved listings" ON public.saved_listings;
CREATE POLICY "Users can view own saved listings" ON public.saved_listings FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own saved listings" ON public.saved_listings;
CREATE POLICY "Users can insert own saved listings" ON public.saved_listings FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own saved listings" ON public.saved_listings;
CREATE POLICY "Users can delete own saved listings" ON public.saved_listings FOR DELETE USING (auth.uid() = user_id);

-- Conversations Policies
DROP POLICY IF EXISTS "Participants can view conversations" ON public.conversations;
CREATE POLICY "Participants can view conversations" ON public.conversations FOR SELECT 
USING (auth.uid() = tenant_id OR auth.uid() = landlord_id);

-- Messages Policies
DROP POLICY IF EXISTS "Participants can view messages" ON public.messages;
CREATE POLICY "Participants can view messages" ON public.messages FOR SELECT 
USING (EXISTS (
  SELECT 1 FROM public.conversations 
  WHERE public.conversations.id = public.messages.conversation_id 
  AND (public.conversations.tenant_id = auth.uid() OR public.conversations.landlord_id = auth.uid())
));

DROP POLICY IF EXISTS "Participants can insert messages" ON public.messages;
CREATE POLICY "Participants can insert messages" ON public.messages FOR INSERT 
WITH CHECK (auth.uid() = sender_id);

-- FUNCTION TO HANDLE NEW USER SIGNUP
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, name, email, avatar_url, role, id_number)
  VALUES (
    new.id,
    new.raw_user_meta_data->>'name',
    new.email,
    new.raw_user_meta_data->>'avatar_url',
    COALESCE(new.raw_user_meta_data->>'role', 'tenant'),
    new.raw_user_meta_data->>'id_number'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- TRIGGER ON AUTH SIGNUP
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- ─── MIGRATIONS (safe to re-run) ──────────────────────────────
-- Add 'available' column for mark taken/available feature
ALTER TABLE public.listings
  ADD COLUMN IF NOT EXISTS available BOOLEAN DEFAULT TRUE;

-- Add 'landlord_name' for display without joining profiles
ALTER TABLE public.listings
  ADD COLUMN IF NOT EXISTS landlord_name TEXT;

-- Add 'type' column alias (property_type is the DB column, apps use 'type')
ALTER TABLE public.listings
  ADD COLUMN IF NOT EXISTS type TEXT;

-- Sync type from property_type where null
UPDATE public.listings SET type = property_type WHERE type IS NULL;

-- Add 'phone' column for WhatsApp connectivity
ALTER TABLE public.listings
  ADD COLUMN IF NOT EXISTS phone TEXT;

-- 3. LANDLORD REVIEWS TABLE
CREATE TABLE IF NOT EXISTS public.landlord_reviews (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  tenant_name TEXT,
  landlord_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  rating INTEGER CHECK (rating >= 1 AND rating <= 5) NOT NULL,
  comment TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- RLS policies for Reviews
ALTER TABLE public.landlord_reviews ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view landlord reviews" ON public.landlord_reviews;
CREATE POLICY "Anyone can view landlord reviews" ON public.landlord_reviews FOR SELECT USING (true);

DROP POLICY IF EXISTS "Authenticated users can insert reviews" ON public.landlord_reviews;
CREATE POLICY "Authenticated users can insert reviews" ON public.landlord_reviews FOR INSERT WITH CHECK (auth.uid() = tenant_id);


-- 6. STORAGE BUCKET FOR LISTING MEDIA (Images & Videos)
-- Create bucket 'listings' if not exists
INSERT INTO storage.buckets (id, name, public) 
VALUES ('listings', 'listings', true)
ON CONFLICT (id) DO NOTHING;

-- Set up access policies for the listings bucket
DROP POLICY IF EXISTS "Public Access" ON storage.objects;
CREATE POLICY "Public Access" ON storage.objects FOR SELECT USING (bucket_id = 'listings');

DROP POLICY IF EXISTS "Authenticated Landlord Upload" ON storage.objects;
CREATE POLICY "Authenticated Landlord Upload" ON storage.objects FOR INSERT 
TO authenticated 
WITH CHECK (bucket_id = 'listings');

DROP POLICY IF EXISTS "Landlords can update own objects" ON storage.objects;
CREATE POLICY "Landlords can update own objects" ON storage.objects FOR UPDATE 
TO authenticated 
USING (bucket_id = 'listings');

DROP POLICY IF EXISTS "Landlords can delete own objects" ON storage.objects;
CREATE POLICY "Landlords can delete own objects" ON storage.objects FOR DELETE 
TO authenticated 
USING (bucket_id = 'listings');


-- 7. ADDITIONAL RLS POLICIES FOR CONVERSATIONS (Production Messaging Security)
DROP POLICY IF EXISTS "Participants can insert conversations" ON public.conversations;
CREATE POLICY "Participants can insert conversations" ON public.conversations FOR INSERT
WITH CHECK (auth.uid() = tenant_id OR auth.uid() = landlord_id);

DROP POLICY IF EXISTS "Participants can update conversations" ON public.conversations;
CREATE POLICY "Participants can update conversations" ON public.conversations FOR UPDATE
USING (auth.uid() = tenant_id OR auth.uid() = landlord_id);

-- Add latitude and longitude columns
ALTER TABLE public.listings
  ADD COLUMN IF NOT EXISTS latitude DECIMAL,
  ADD COLUMN IF NOT EXISTS longitude DECIMAL;

-- Add id_number column to profiles if it doesn't exist
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS id_number TEXT;
-- ============================================================
-- SAMPLE LISTINGS SEED SCRIPT
-- Run this in the Supabase Dashboard → SQL Editor
-- All images are from Pexels (free-to-use, no attribution req.)
-- ============================================================

-- Ensure required columns exist (safe to re-run)
ALTER TABLE public.listings ADD COLUMN IF NOT EXISTS listing_purpose TEXT DEFAULT 'rent';
ALTER TABLE public.listings ADD COLUMN IF NOT EXISTS type TEXT;
ALTER TABLE public.listings ADD COLUMN IF NOT EXISTS landlord_name TEXT;
ALTER TABLE public.listings ADD COLUMN IF NOT EXISTS phone TEXT;
ALTER TABLE public.listings ADD COLUMN IF NOT EXISTS available BOOLEAN DEFAULT TRUE;
ALTER TABLE public.listings ADD COLUMN IF NOT EXISTS emoji TEXT DEFAULT '🏠';

-- Sync type from property_type where null
UPDATE public.listings SET type = property_type WHERE type IS NULL;

-- Step 1: Remove ALL existing listings (cascades to saved_listings)
DELETE FROM public.listings;

-- Step 2: Temporarily disable RLS so we can insert without auth
ALTER TABLE public.listings DISABLE ROW LEVEL SECURITY;

-- Step 3: Insert sample listings
INSERT INTO public.listings
  (title, location, price, property_type, type, listing_purpose, beds, baths, sqft, description, images, amenities, landlord_name, phone, available, emoji)
VALUES

-- 1 ──────────────────────────────────────────────────────────
(
  'Modern Studio in Westlands',
  'Westlands, Nairobi',
  35000,
  'Studio', 'Studio', 'rent',
  1, 1, 450,
  'A sleek modern studio in the heart of Westlands. Walking distance to shopping malls, restaurants, and public transport. Ideal for young professionals.',
  ARRAY[
    'https://images.pexels.com/photos/1918291/pexels-photo-1918291.jpeg?w=800&auto=compress',
    'https://images.pexels.com/photos/439227/pexels-photo-439227.jpeg?w=800&auto=compress',
    'https://images.pexels.com/photos/271624/pexels-photo-271624.jpeg?w=800&auto=compress'
  ],
  ARRAY['WiFi', 'Security', 'Parking', 'Water 24/7'],
  'James Kariuki', '0712345678', true, '🏙️'
),

-- 2 ──────────────────────────────────────────────────────────
(
  'Spacious 3BR Family Home in Karen',
  'Karen, Nairobi',
  120000,
  'House', 'House', 'rent',
  3, 2, 2200,
  'Beautiful family home set on a lush quarter-acre plot in Karen. Features a large garden, servants quarters, and double garage. Quiet gated road.',
  ARRAY[
    'https://images.pexels.com/photos/106399/pexels-photo-106399.jpeg?w=800&auto=compress',
    'https://images.pexels.com/photos/1643384/pexels-photo-1643384.jpeg?w=800&auto=compress',
    'https://images.pexels.com/photos/164558/pexels-photo-164558.jpeg?w=800&auto=compress'
  ],
  ARRAY['Garden', 'Parking', 'Security', 'DSQ', 'Borehole'],
  'Susan Muthoni', '0723456789', true, '🏡'
),

-- 3 ──────────────────────────────────────────────────────────
(
  'Luxury 2BR Apartment in Kilimani',
  'Kilimani, Nairobi',
  85000,
  'Apartment', 'Apartment', 'rent',
  2, 2, 1100,
  'Premium apartment in a secure complex. High-end finishes, rooftop pool, gym access and stunning city views. Fully fitted kitchen with modern appliances.',
  ARRAY[
    'https://images.pexels.com/photos/1571460/pexels-photo-1571460.jpeg?w=800&auto=compress',
    'https://images.pexels.com/photos/1080721/pexels-photo-1080721.jpeg?w=800&auto=compress',
    'https://images.pexels.com/photos/2029694/pexels-photo-2029694.jpeg?w=800&auto=compress'
  ],
  ARRAY['Pool', 'Gym', 'Concierge', 'Parking', 'WiFi', 'Generator'],
  'David Njoroge', '0734567890', true, '🏢'
),

-- 4 ──────────────────────────────────────────────────────────
(
  'Prime Office Space in Upper Hill',
  'Upper Hill, Nairobi',
  200000,
  'Commercial', 'Commercial', 'rent',
  0, 2, 3500,
  'Grade-A office space in Upper Hill''s business district. Open-plan floor with dedicated meeting rooms, fibre internet, and ample parking. Ideal for corporate tenants.',
  ARRAY[
    'https://images.pexels.com/photos/1170412/pexels-photo-1170412.jpeg?w=800&auto=compress',
    'https://images.pexels.com/photos/380769/pexels-photo-380769.jpeg?w=800&auto=compress'
  ],
  ARRAY['Fibre Internet', 'Parking', 'Security', 'Generator', 'Air Conditioning'],
  'Grace Wambua', '0745678901', true, '🏛️'
),

-- 5 ──────────────────────────────────────────────────────────
(
  'Cosy Bedsitter in Ngara',
  'Ngara, Nairobi',
  12000,
  'Bedsitter', 'Bedsitter', 'rent',
  1, 1, 280,
  'Affordable, clean bedsitter in Ngara, minutes from the CBD. Water and security included. Shared laundry facility on premises.',
  ARRAY[
    'https://images.pexels.com/photos/276724/pexels-photo-276724.jpeg?w=800&auto=compress',
    'https://images.pexels.com/photos/279746/pexels-photo-279746.jpeg?w=800&auto=compress'
  ],
  ARRAY['Water Included', 'Security', 'Shared Laundry'],
  'Peter Otieno', '0756789012', true, '🛏️'
),

-- 6 ──────────────────────────────────────────────────────────
(
  '4BR Villa for Sale in Muthaiga',
  'Muthaiga, Nairobi',
  45000000,
  'Villa', 'Villa', 'sale',
  4, 3, 4500,
  'Elegant villa in Muthaiga''s prestigious neighbourhood. Expansive grounds, swimming pool, staff quarters, and state-of-the-art smart home system. A rare opportunity.',
  ARRAY[
    'https://images.pexels.com/photos/1396122/pexels-photo-1396122.jpeg?w=800&auto=compress',
    'https://images.pexels.com/photos/259588/pexels-photo-259588.jpeg?w=800&auto=compress',
    'https://images.pexels.com/photos/1438832/pexels-photo-1438832.jpeg?w=800&auto=compress'
  ],
  ARRAY['Pool', 'Garden', 'Smart Home', 'DSQ', 'Security', 'Borehole'],
  'Elizabeth Kamau', '0767890123', true, '🏰'
),

-- 7 ──────────────────────────────────────────────────────────
(
  'Modern 1BR in Lavington',
  'Lavington, Nairobi',
  55000,
  'Apartment', 'Apartment', 'rent',
  1, 1, 700,
  'Bright one-bedroom apartment in a serene Lavington compound. Tiled throughout, fitted kitchen, backup generator and covered parking bay.',
  ARRAY[
    'https://images.pexels.com/photos/1428348/pexels-photo-1428348.jpeg?w=800&auto=compress',
    'https://images.pexels.com/photos/2724749/pexels-photo-2724749.jpeg?w=800&auto=compress'
  ],
  ARRAY['Generator', 'Parking', 'Security', 'CCTV', 'Water 24/7'],
  'Michael Mwangi', '0778901234', true, '🏠'
),

-- 8 ──────────────────────────────────────────────────────────
(
  'Plot for Sale in Ruaka',
  'Ruaka, Kiambu County',
  8500000,
  'Land', 'Land', 'sale',
  0, 0, 5000,
  '0.5-acre corner plot in fast-growing Ruaka. Ready title deed. Ideal for residential or commercial development. Near main road with all utilities available.',
  ARRAY[
    'https://images.pexels.com/photos/440731/pexels-photo-440731.jpeg?w=800&auto=compress',
    'https://images.pexels.com/photos/462365/pexels-photo-462365.jpeg?w=800&auto=compress'
  ],
  ARRAY['Title Deed Ready', 'Road Access', 'Water & Electricity'],
  'Anne Wairimu', '0789012345', true, '🌿'
),

-- 9 ──────────────────────────────────────────────────────────
(
  'Executive 3BR Penthouse in Parklands',
  'Parklands, Nairobi',
  175000,
  'Penthouse', 'Penthouse', 'rent',
  3, 3, 2800,
  'Top-floor penthouse with panoramic Nairobi skyline views. Private terrace, master en-suite with jacuzzi, and private elevator access. The pinnacle of city living.',
  ARRAY[
    'https://images.pexels.com/photos/323780/pexels-photo-323780.jpeg?w=800&auto=compress',
    'https://images.pexels.com/photos/2102587/pexels-photo-2102587.jpeg?w=800&auto=compress',
    'https://images.pexels.com/photos/2251247/pexels-photo-2251247.jpeg?w=800&auto=compress'
  ],
  ARRAY['Private Terrace', 'Jacuzzi', 'Elevator', 'Concierge', 'Gym', 'Pool'],
  'Robert Ndungu', '0790123456', true, '🌆'
),

-- 10 ─────────────────────────────────────────────────────────
(
  'Townhouse for Sale in Runda',
  'Runda, Nairobi',
  32000000,
  'Townhouse', 'Townhouse', 'sale',
  4, 4, 3800,
  'Newly built townhouse in Runda Estate. Four bedrooms all en-suite, open-plan living area, home office, and beautifully landscaped garden. Pristine condition.',
  ARRAY[
    'https://images.pexels.com/photos/53610/large-home-residential-house-architecture-53610.jpeg?w=800&auto=compress',
    'https://images.pexels.com/photos/2635038/pexels-photo-2635038.jpeg?w=800&auto=compress',
    'https://images.pexels.com/photos/1080696/pexels-photo-1080696.jpeg?w=800&auto=compress'
  ],
  ARRAY['En-suite Rooms', 'Garden', 'Home Office', 'Security', 'Borehole', 'Solar Panels'],
  'Faith Njoki', '0701234567', true, '🏘️'
);

-- Step 4: Re-enable RLS
ALTER TABLE public.listings ENABLE ROW LEVEL SECURITY;

-- Verify
SELECT title, listing_purpose, price, type FROM public.listings ORDER BY created_at DESC;
