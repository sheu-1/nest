// seed_listings.js — Run with: node seed_listings.js
// Deletes all existing listings and inserts public-domain sample listings.

const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

// Load local .env when present so credentials are never hardcoded in source control.
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([^#=\s]+)\s*=\s*(.*)\s*$/);
    if (match && !process.env[match[1]]) {
      process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, '');
    }
  }
}

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error('❌ Missing EXPO_PUBLIC_SUPABASE_URL or EXPO_PUBLIC_SUPABASE_ANON_KEY in .env');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ── Public-domain image sets from Pexels (CC0 / free-to-use) ─────────────────
// All images are from pexels.com which allows free usage for any purpose.
const SAMPLE_LISTINGS = [
  {
    title: 'Modern Studio in Westlands',
    location: 'Westlands, Nairobi',
    price: 35000,
    type: 'Studio',
    category: 'Apartment',
    listing_purpose: 'rent',
    beds: 1,
    baths: 1,
    sqft: 450,
    description:
      'A sleek modern studio in the heart of Westlands. Walking distance to shopping malls, restaurants, and public transport. Ideal for young professionals.',
    images: [
      'https://images.pexels.com/photos/1918291/pexels-photo-1918291.jpeg?w=800&auto=compress',
      'https://images.pexels.com/photos/439227/pexels-photo-439227.jpeg?w=800&auto=compress',
      'https://images.pexels.com/photos/271624/pexels-photo-271624.jpeg?w=800&auto=compress',
    ],
    amenities: ['WiFi', 'Security', 'Parking', 'Water 24/7'],
    landlord_name: 'James Kariuki',
    phone: '0712345678',
    available: true,
    emoji: '🏙️',
  },
  {
    title: 'Spacious 3BR Family Home in Karen',
    location: 'Karen, Nairobi',
    price: 120000,
    type: 'House',
    category: 'House',
    listing_purpose: 'rent',
    beds: 3,
    baths: 2,
    sqft: 2200,
    description:
      'Beautiful family home set on a lush quarter-acre plot in Karen. Features a large garden, servants quarters, and double garage. Quiet gated road.',
    images: [
      'https://images.pexels.com/photos/106399/pexels-photo-106399.jpeg?w=800&auto=compress',
      'https://images.pexels.com/photos/1643384/pexels-photo-1643384.jpeg?w=800&auto=compress',
      'https://images.pexels.com/photos/164558/pexels-photo-164558.jpeg?w=800&auto=compress',
    ],
    amenities: ['Garden', 'Parking', 'Security', 'DSQ', 'Borehole'],
    landlord_name: 'Susan Muthoni',
    phone: '0723456789',
    available: true,
    emoji: '🏡',
  },
  {
    title: 'Luxury 2BR Apartment in Kilimani',
    location: 'Kilimani, Nairobi',
    price: 85000,
    type: 'Apartment',
    category: 'Apartment',
    listing_purpose: 'rent',
    beds: 2,
    baths: 2,
    sqft: 1100,
    description:
      'Premium apartment in a secure complex. High-end finishes, rooftop pool, gym access and stunning city views. Fully fitted kitchen with modern appliances.',
    images: [
      'https://images.pexels.com/photos/1571460/pexels-photo-1571460.jpeg?w=800&auto=compress',
      'https://images.pexels.com/photos/1080721/pexels-photo-1080721.jpeg?w=800&auto=compress',
      'https://images.pexels.com/photos/2029694/pexels-photo-2029694.jpeg?w=800&auto=compress',
    ],
    amenities: ['Pool', 'Gym', 'Concierge', 'Parking', 'WiFi', 'Generator'],
    landlord_name: 'David Njoroge',
    phone: '0734567890',
    available: true,
    emoji: '🏢',
  },
  {
    title: 'Prime Office Space in Upper Hill',
    location: 'Upper Hill, Nairobi',
    price: 200000,
    type: 'Commercial',
    category: 'Commercial',
    listing_purpose: 'rent',
    beds: 0,
    baths: 2,
    sqft: 3500,
    description:
      'Grade-A office space in Upper Hill\'s business district. Open-plan floor with dedicated meeting rooms, fibre internet, and ample parking. Ideal for corporate tenants.',
    images: [
      'https://images.pexels.com/photos/1170412/pexels-photo-1170412.jpeg?w=800&auto=compress',
      'https://images.pexels.com/photos/380769/pexels-photo-380769.jpeg?w=800&auto=compress',
    ],
    amenities: ['Fibre Internet', 'Parking', 'Security', 'Generator', 'Air Conditioning'],
    landlord_name: 'Grace Wambua',
    phone: '0745678901',
    available: true,
    emoji: '🏛️',
  },
  {
    title: 'Cosy Bedsitter in Ngara',
    location: 'Ngara, Nairobi',
    price: 12000,
    type: 'Bedsitter',
    category: 'Apartment',
    listing_purpose: 'rent',
    beds: 1,
    baths: 1,
    sqft: 280,
    description:
      'Affordable, clean bedsitter in Ngara, minutes from the CBD. Water and security included. Shared laundry facility on premises.',
    images: [
      'https://images.pexels.com/photos/276724/pexels-photo-276724.jpeg?w=800&auto=compress',
      'https://images.pexels.com/photos/279746/pexels-photo-279746.jpeg?w=800&auto=compress',
    ],
    amenities: ['Water Included', 'Security', 'Shared Laundry'],
    landlord_name: 'Peter Otieno',
    phone: '0756789012',
    available: true,
    emoji: '🛏️',
  },
  {
    title: '4BR Villa for Sale in Muthaiga',
    location: 'Muthaiga, Nairobi',
    price: 45000000,
    type: 'Villa',
    category: 'House',
    listing_purpose: 'sale',
    beds: 4,
    baths: 3,
    sqft: 4500,
    description:
      'Elegant villa in Muthaiga\'s prestigious neighbourhood. Expansive grounds, swimming pool, staff quarters, and state-of-the-art smart home system. A rare opportunity.',
    images: [
      'https://images.pexels.com/photos/1396122/pexels-photo-1396122.jpeg?w=800&auto=compress',
      'https://images.pexels.com/photos/259588/pexels-photo-259588.jpeg?w=800&auto=compress',
      'https://images.pexels.com/photos/1438832/pexels-photo-1438832.jpeg?w=800&auto=compress',
    ],
    amenities: ['Pool', 'Garden', 'Smart Home', 'DSQ', 'Security', 'Borehole'],
    landlord_name: 'Elizabeth Kamau',
    phone: '0767890123',
    available: true,
    emoji: '🏰',
  },
  {
    title: 'Modern 1BR in Lavington',
    location: 'Lavington, Nairobi',
    price: 55000,
    type: 'Apartment',
    category: 'Apartment',
    listing_purpose: 'rent',
    beds: 1,
    baths: 1,
    sqft: 700,
    description:
      'Bright one-bedroom apartment in a serene Lavington compound. Tiled throughout, fitted kitchen, backup generator and covered parking bay.',
    images: [
      'https://images.pexels.com/photos/1428348/pexels-photo-1428348.jpeg?w=800&auto=compress',
      'https://images.pexels.com/photos/2724749/pexels-photo-2724749.jpeg?w=800&auto=compress',
    ],
    amenities: ['Generator', 'Parking', 'Security', 'CCTV', 'Water 24/7'],
    landlord_name: 'Michael Mwangi',
    phone: '0778901234',
    available: true,
    emoji: '🏠',
  },
  {
    title: 'Plot for Sale in Ruaka',
    location: 'Ruaka, Kiambu County',
    price: 8500000,
    type: 'Land',
    category: 'Land',
    listing_purpose: 'sale',
    beds: 0,
    baths: 0,
    sqft: 5000,
    description:
      '0.5-acre corner plot in fast-growing Ruaka. Ready title deed. Ideal for residential or commercial development. Near main road with all utilities available.',
    images: [
      'https://images.pexels.com/photos/440731/pexels-photo-440731.jpeg?w=800&auto=compress',
      'https://images.pexels.com/photos/462365/pexels-photo-462365.jpeg?w=800&auto=compress',
    ],
    amenities: ['Title Deed Ready', 'Road Access', 'Water & Electricity'],
    landlord_name: 'Anne Wairimu',
    phone: '0789012345',
    available: true,
    emoji: '🌿',
  },
];

async function seedListings() {
  console.log('🗑️  Deleting all existing listings...');
  const { error: deleteError } = await supabase.from('listings').delete().neq('id', '00000000-0000-0000-0000-000000000000');
  if (deleteError) {
    console.error('❌ Failed to delete listings:', deleteError.message);
    process.exit(1);
  }
  console.log('✅ Existing listings deleted.');

  console.log('🌱 Inserting sample listings...');
  const { data, error: insertError } = await supabase.from('listings').insert(SAMPLE_LISTINGS).select();
  if (insertError) {
    console.error('❌ Failed to insert listings:', insertError.message);
    process.exit(1);
  }
  console.log(`✅ Successfully inserted ${data?.length ?? 0} sample listings:`);
  (data ?? []).forEach((l) => console.log(`  • ${l.title} (${l.listing_purpose}) — KSh ${l.price.toLocaleString()}`));
  console.log('\n🎉 Seed complete! The app is ready for internal testing.');
}

seedListings();
