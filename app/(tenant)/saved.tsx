import React, { useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SPACING, RADIUS } from '../../src/constants/theme';
import { useTheme } from '../../src/hooks/useTheme';
import { Listing } from '../../src/types';
import { Text } from '../../src/components/ui/Typography';
import { SavedListingCard } from '../../src/components/listing/SavedListingCard';
import { ListingDetailModal } from '../../src/components/listing/ListingDetailModal';
import { ChatModal } from '../../src/components/chat/ChatModal';
import { storage } from '../../src/utils/storage';
import { supabase } from '../../src/lib/supabase';
import { useToast } from '../../src/context/ToastContext';
import { useAuth } from '../../src/context/AuthContext';

const { width } = Dimensions.get('window');
const isTablet = width > 768;

export default function TenantSavedScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { showToast } = useToast();
  const { colors } = useTheme();
  const [savedListings, setSavedListings] = useState<Listing[]>([]);
  const [selected, setSelected] = useState<Listing | null>(null);
  const [chatListing, setChatListing] = useState<Listing | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadSaved = useCallback(async () => {
    setIsLoading(true);
    try {
      const savedIds = await storage.getSavedIds();
      if (savedIds.length === 0) { setSavedListings([]); return; }

      const { data, error } = await supabase
        .from('listings')
        .select('*, profiles!landlord_id(verification_status)')
        .in('id', savedIds);

      if (error) throw error;

      const mapped: Listing[] = (data || []).map((d: any) => ({
        id: d.id,
        title: d.title,
        location: d.location,
        price: d.price,
        type: d.type,
        category: d.category,
        beds: d.beds ?? 0,
        baths: d.baths ?? 0,
        sqft: d.sqft ?? 0,
        description: d.description ?? '',
        images: d.images ?? [],
        emoji: d.emoji ?? '🏠',
        isVerified: d.profiles?.verification_status === 'verified',
        isSaved: true,
        amenities: d.amenities ?? [],
        landlord: {
          id: d.landlord_id,
          name: d.landlord_name ?? 'Owner',
          avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(d.landlord_name ?? 'Owner')}&background=1F7A5A&color=fff`,
          rating: 4.5,
        },
        postedAt: d.created_at,
        status: d.available !== false ? 'Available' : 'Taken',
        available: d.available ?? true,
        landlordId: d.landlord_id,
      }));

      setSavedListings(mapped);
    } catch (err: any) {
      showToast('Failed to load saved listings', 'error');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { loadSaved(); }, [loadSaved]));

  const handleToggleSave = async (id: string) => {
    try {
      await storage.toggleSaveId(id);
      setSavedListings(prev => prev.filter(item => item.id !== id));
      if (selected && selected.id === id) {
        setSelected(null);
      }
      showToast('Property removed from saved!', 'success');
    } catch (e) {
      showToast('Failed to save property', 'error');
    }
  };

  if (!user) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.header}>
          <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: SPACING.sm }}>
            <Text variant="h1" bold color={colors.text} style={{ textAlign: 'center' }}>Saved ❤️</Text>
          </View>
        </View>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: SPACING.xl, paddingBottom: 120 }}>
          <Ionicons name="heart-outline" size={80} color={colors.hairline} />
          <Text variant="h3" color={colors.text} style={{ marginTop: SPACING.md }}>Sign in Required</Text>
          <Text variant="body" color={colors.mutedText} style={{ marginTop: SPACING.sm, textAlign: 'center', marginBottom: SPACING.lg }}>
            You need an account to save properties and view them later.
          </Text>
          <TouchableOpacity 
            style={{ backgroundColor: colors.accent, paddingHorizontal: SPACING.lg, paddingVertical: SPACING.sm, borderRadius: RADIUS.md, width: '100%', alignItems: 'center' }}
            onPress={() => router.push('/(auth)/sign-in')}
          >
            <Text variant="body" bold color={colors.white}>Sign In</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: SPACING.sm }}>
          <Text variant="h1" bold color={colors.text} style={{ textAlign: 'center' }}>Saved ❤️</Text>
          <View style={[styles.countBadge, { backgroundColor: colors.accent }]}>
            <Text variant="small" bold color={colors.white}>{savedListings.length}</Text>
          </View>
        </View>
      </View>

      <FlatList<Listing>
        data={savedListings}
        keyExtractor={item => item.id}
        numColumns={isTablet ? 2 : 1}
        contentContainerStyle={styles.list}
        onRefresh={loadSaved}
        refreshing={isLoading}
        renderItem={({ item }) => (
          <SavedListingCard 
            listing={item} 
            onPress={() => setSelected(item)} 
            onToggleSave={handleToggleSave}
          />
        )}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="heart-outline" size={64} color={colors.hairline} />
            <Text variant="h3" color={colors.text} style={{ marginTop: SPACING.md }}>No saved listings</Text>
            <Text variant="body" color={colors.mutedText} style={{ marginTop: SPACING.sm, textAlign: 'center' }}>
              Browse properties and tap ❤️ to save them here.
            </Text>
          </View>
        }
      />

      {selected && (
        <ListingDetailModal
          listing={selected}
          visible={!!selected}
          onClose={() => setSelected(null)}
          onToggleSave={handleToggleSave}
          onOpenChat={() => {
            const item = selected;
            setSelected(null);
            setTimeout(() => {
              setChatListing(item);
            }, 400);
          }}
        />
      )}

      {/* Real-time Message Chat Modal */}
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

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    gap: SPACING.sm,
  },
  countBadge: {
    borderRadius: RADIUS.full,
    width: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: { paddingHorizontal: SPACING.lg, paddingBottom: SPACING.xxl + 40 },
  emptyState: { alignItems: 'center', paddingVertical: SPACING.xxl },
});

