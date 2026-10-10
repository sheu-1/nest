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
