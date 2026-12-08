import React, { useState, useCallback } from 'react';
import { View, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { MapScreen } from '../../src/screens/MapScreen';
import { ListingDetailModal } from '../../src/components/listing/ListingDetailModal';
import { ChatModal } from '../../src/components/chat/ChatModal';
import { Listing } from '../../src/types';
import { supabase } from '../../src/lib/supabase';
import { storage } from '../../src/utils/storage';
import { useTheme } from '../../src/hooks/useTheme';
import { useAuth } from '../../src/context/AuthContext';
import { useToast } from '../../src/context/ToastContext';

export default function TenantMapTab() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const { showToast } = useToast();
  const router = useRouter();

  const [listings, setListings] = useState<Listing[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedListing, setSelectedListing] = useState<Listing | null>(null);
  const [chatListing, setChatListing] = useState<Listing | null>(null);

  const loadListings = useCallback(async () => {
    try {
      const localSaved = await storage.getSavedIds();
      setSavedIds(localSaved);

      const { data, error } = await supabase
        .from('listings')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      const mapped: Listing[] = (data || []).map((d: any) => ({
        id: d.id,
        title: d.title,
        location: d.location,
        price: d.price,
        type: d.type,
        category: d.category,
        listing_purpose: d.listing_purpose,
        beds: d.beds ?? 0,
        baths: d.baths ?? 0,
        sqft: d.sqft ?? 0,
        description: d.description ?? '',
        images: d.images ?? [],
        emoji: d.emoji ?? '🏠',
        isVerified: false,
        isSaved: localSaved.includes(d.id),
        amenities: d.amenities ?? [],
        landlord: {
          id: d.landlord_id,
          name: d.landlord_name ?? 'Owner',
          avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(d.landlord_name ?? 'Owner')}&background=1F7A5A&color=fff`,
          rating: 4.5,
        },
        postedAt: d.created_at,
        status:
          d.listing_purpose === 'offplan'
            ? (d.available === true && d.status === 'Available' ? 'Available' : 'Upcoming')
            : (d.available !== false && d.status !== 'Taken' ? 'Available' : 'Taken'),
        available:
          d.listing_purpose === 'offplan'
            ? (d.available === true && d.status === 'Available')
            : (d.available ?? true),
        landlordId: d.landlord_id,
        phone: d.phone ?? '',
        latitude: d.latitude != null ? Number(d.latitude) : undefined,
        longitude: d.longitude != null ? Number(d.longitude) : undefined,
        completionDate: d.completion_date ?? undefined,
        developerName: d.developer_name ?? undefined,
        unitsTotal: d.units_total ?? undefined,
        unitsAvailable: d.units_available ?? undefined,
      }));

      setListings(mapped);
    } catch (err: any) {
      showToast('Failed to load map listings', 'error');
    } finally {
      setIsLoading(false);
    }
  }, [showToast]);

  useFocusEffect(
    useCallback(() => {
      loadListings();
    }, [loadListings])
  );

  const handleToggleSave = async (id: string) => {
    try {
      const updatedIds = await storage.toggleSaveId(id);
      setSavedIds(updatedIds);
      const isSaved = updatedIds.includes(id);
      setListings(prev => prev.map(item => (item.id === id ? { ...item, isSaved } : item)));
      if (selectedListing && selectedListing.id === id) {
        setSelectedListing(prev => (prev ? { ...prev, isSaved } : null));
      }
      showToast(isSaved ? 'Property saved!' : 'Removed from saved', 'success');
    } catch {
      showToast('Failed to save property', 'error');
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={colors.accent} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top', 'left', 'right']}>
      <View style={{ flex: 1 }}>
        <MapScreen
          listings={listings}
          savedIds={savedIds}
          onMarkerPress={(listing) => setSelectedListing(listing)}
        />
      </View>

      {selectedListing && (
        <ListingDetailModal
          listing={selectedListing}
          visible={!!selectedListing}
          onClose={() => setSelectedListing(null)}
          onToggleSave={handleToggleSave}
          onOpenChat={() => {
            if (!user) {
              Alert.alert(
                'Sign In to Message',
                'Sign in or create a free account to message the owner directly in the app.',
                [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Sign In', onPress: () => { setSelectedListing(null); router.push('/(auth)/sign-in'); } },
                ]
              );
              return;
            }
            const item = selectedListing;
            setSelectedListing(null);
            setTimeout(() => setChatListing(item), 400);
          }}
        />
      )}

      {chatListing && (
        <ChatModal
          visible={!!chatListing}
          onClose={() => setChatListing(null)}
          listingId={chatListing.id}
          listingTitle={chatListing.title}
          listingImage={chatListing.images[0]}
          listingPrice={Number(chatListing.price)}
          recipientId={chatListing.landlord.id}
          recipientName={chatListing.landlord.name}
          recipientAvatar={chatListing.landlord.avatar}
        />
      )}
    </SafeAreaView>
  );
}
