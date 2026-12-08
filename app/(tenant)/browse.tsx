import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  Dimensions,
  ScrollView,
  Animated,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { RADIUS, SPACING } from '../../src/constants/theme';
import { useTheme } from '../../src/hooks/useTheme';
import { Listing } from '../../src/types';
import { Text } from '../../src/components/ui/Typography';
import { ListingCard } from '../../src/components/listing/ListingCard';
import { ListingBannerAd } from '../../src/components/ads/ListingBannerAd';
import { ListingDetailModal } from '../../src/components/listing/ListingDetailModal';
import { ChatModal } from '../../src/components/chat/ChatModal';
import { LoadingSkeleton } from '../../src/components/ui/LoadingSkeleton';
import { useRouter } from 'expo-router';
import { useToast } from '../../src/context/ToastContext';
import { useAuth } from '../../src/context/AuthContext';
import NestLogo from '../../src/components/ui/NestLogo';
import { useTabVisibility } from '../../src/context/TabVisibilityContext';
import { useFocusEffect } from 'expo-router';
import { supabase } from '../../src/lib/supabase';
import { storage } from '../../src/utils/storage';

const { width } = Dimensions.get('window');
const isTablet = width > 768;
const numColumns = isTablet ? 2 : 1;

const PROPERTY_TYPES = ['All', 'Apartment', 'House', 'Studio', '1 Bedroom', '2 Bedroom', '3 Bedroom', 'Bedsitter', 'Airbnb', 'Villa'];
const POPULAR_LOCATIONS = ['Westlands', 'Kilimani', 'Kileleshwa', 'Karen', 'Lavington', 'Ngong Road', 'Parklands', 'Runda', 'Gigiri', 'South B', 'South C', 'Lang\'ata', 'Syokimau'];

export default function TenantBrowseScreen() {
  const router = useRouter();
  const { showToast } = useToast();
  const { user } = useAuth();
  const { colors } = useTheme();

  const [search, setSearch] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [listings, setListings] = useState<Listing[]>([]);
  const [selectedListing, setSelectedListing] = useState<Listing | null>(null);
  const [chatListing, setChatListing] = useState<Listing | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [propertyType, setPropertyType] = useState<string | null>(null);
  const [headerHeight, setHeaderHeight] = useState(90);

  const [showFilters, setShowFilters] = useState(false);
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  
  const [activeMinPrice, setActiveMinPrice] = useState('');
  const [activeMaxPrice, setActiveMaxPrice] = useState('');
  const [activeLocationFilter, setActiveLocationFilter] = useState('');
  const [listingPurpose, setListingPurpose] = useState<'rent' | 'sale' | null>(null);
  const [activeListingPurpose, setActiveListingPurpose] = useState<'rent' | 'sale' | null>(null);

  const applyFilters = () => {
    setActiveMinPrice(minPrice);
    setActiveMaxPrice(maxPrice);
    setActiveLocationFilter(locationFilter);
    setActiveListingPurpose(listingPurpose);
    setShowFilters(false);
  };

  const clearFilters = () => {
    setMinPrice('');
    setMaxPrice('');
    setLocationFilter('');
    setListingPurpose(null);
    setActiveMinPrice('');
    setActiveMaxPrice('');
    setActiveLocationFilter('');
    setActiveListingPurpose(null);
  };

  const searchSuggestions = useMemo(() => {
    if (!showSuggestions || search.length < 2) return [];
    const q = search.toLowerCase();
    const locs = new Set(POPULAR_LOCATIONS.filter(l => l.toLowerCase().includes(q)));
    listings.forEach(l => {
      if (l.location.toLowerCase().includes(q) || l.title.toLowerCase().includes(q)) {
        locs.add(l.location);
      }
    });
    return Array.from(locs).slice(0, 5);
  }, [search, listings, showSuggestions]);

  const { hideTabBar, showTabBar } = useTabVisibility();
  const lastScrollY = useRef(0);
  const topNavAnim = useRef(new Animated.Value(0)).current;

  const lastFetchedAt = useRef<number>(0);
  const STALE_MS = 60_000;

  const handleScroll = (event: any) => {
    const currentOffset = event.nativeEvent.contentOffset.y;
    const offsetDiff = currentOffset - lastScrollY.current;
    
    if (Math.abs(offsetDiff) > 20) {
      const direction = offsetDiff > 0 ? 'down' : 'up';

      if (direction === 'down' && currentOffset > 80) {
        hideTabBar();
        Animated.timing(topNavAnim, {
          toValue: -55, 
          duration: 100,
          useNativeDriver: true,
        }).start();
      } else if (direction === 'up' || currentOffset <= 20) {
        showTabBar();
        Animated.timing(topNavAnim, {
          toValue: 0, 
          duration: 100,
          useNativeDriver: true,
        }).start();
      }
      lastScrollY.current = currentOffset;
    }
  };

  useFocusEffect(
    useCallback(() => {
      const now = Date.now();
      const isStale = now - lastFetchedAt.current > STALE_MS;
      if (isStale || listings.length === 0) {
        loadData();
      }
    }, [listings.length])
  );

  const loadData = async () => {
    setIsLoading(true);
    try {
      const savedIds = await storage.getSavedIds();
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
        isSaved: savedIds.includes(d.id),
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
      lastFetchedAt.current = Date.now();
    } catch (err: any) {
      showToast('Failed to load listings', 'error');
    } finally {
      setIsLoading(false);
    }

  };

  const handlePropertyClick = (item: Listing) => {
    setSelectedListing(item);
  };

  const handleToggleSave = async (id: string) => {
    try {
      const updatedIds = await storage.toggleSaveId(id);
      const isSaved = updatedIds.includes(id);

      setListings(prev => prev.map(item =>
        item.id === id ? { ...item, isSaved } : item
      ));

      if (selectedListing && selectedListing.id === id) {
        setSelectedListing(prev => prev ? { ...prev, isSaved } : null);
      }

      showToast(
        isSaved ? 'Property saved successfully!' : 'Property removed from saved!',
        'success'
      );
    } catch (e) {
      showToast('Failed to save property', 'error');
    }
  };

  const filtered = useMemo(() => {
    let result = listings;
    if (activeListingPurpose) result = result.filter(l => l.listing_purpose === activeListingPurpose);
    if (propertyType) result = result.filter(l => l.type === propertyType);
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(l =>
        l.title.toLowerCase().includes(q) ||
        l.location.toLowerCase().includes(q) ||
        l.type.toLowerCase().includes(q)
      );
    }
    if (activeLocationFilter.trim()) {
      const q = activeLocationFilter.toLowerCase();
      result = result.filter(l => l.location.toLowerCase().includes(q));
    }
    if (activeMinPrice.trim() && !isNaN(Number(activeMinPrice))) {
      result = result.filter(l => l.price >= Number(activeMinPrice));
    }
    if (activeMaxPrice.trim() && !isNaN(Number(activeMaxPrice))) {
      result = result.filter(l => l.price <= Number(activeMaxPrice));
    }
    return result;
  }, [listings, search, propertyType, activeLocationFilter, activeMinPrice, activeMaxPrice, activeListingPurpose]);

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.header, { backgroundColor: colors.background }]}>
          <NestLogo width={140} textColor={colors.accent} />
        </View>
        <View style={{ padding: SPACING.md, gap: SPACING.md, marginTop: 80 }}>
          {[1, 2, 3].map(i => (
            <View key={i} style={{ height: 280, backgroundColor: colors.surface, borderRadius: RADIUS.lg, padding: SPACING.md, gap: SPACING.sm, borderWidth: 1, borderColor: colors.hairline }}>
              <LoadingSkeleton height={180} borderRadius={RADIUS.md} />
              <LoadingSkeleton width="60%" height={20} />
              <LoadingSkeleton width="40%" height={16} />
            </View>
          ))}
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top', 'left', 'right']}>
      {/* Sticky Top Header */}
      <View 
        style={[styles.header, { backgroundColor: colors.background, borderBottomColor: colors.hairline }]}
        onLayout={(e) => {
          const { height } = e.nativeEvent.layout;
          if (height > 0) setHeaderHeight(height);
        }}
      >
        <NestLogo width={140} textColor={colors.accent} />

        <View style={{ flex: 1 }}>
          <View style={[styles.searchBarContainer, { backgroundColor: colors.surface, borderColor: colors.hairline }]}>
            <Ionicons name="search-outline" size={16} color={colors.mutedText} style={styles.searchIcon} />
            <TextInput
              style={[styles.searchInput, { color: colors.text }]}
              placeholder="Search location..."
              value={search}
              onChangeText={(text) => {
                setSearch(text);
                setShowSuggestions(true);
              }}
              onFocus={() => setShowSuggestions(true)}
              placeholderTextColor={colors.mutedText}
            />
            {search.length > 0 && (
              <TouchableOpacity onPress={() => { setSearch(''); setShowSuggestions(false); }} style={styles.clearButton}>
                <Ionicons name="close-circle" size={16} color={colors.mutedText} />
              </TouchableOpacity>
            )}
          </View>
          {searchSuggestions.length > 0 && (
            <View style={{ position: 'absolute', top: 50, left: 16, right: 16, backgroundColor: colors.surface, borderRadius: RADIUS.md, padding: SPACING.sm, zIndex: 100, elevation: 5, borderWidth: 1, borderColor: colors.hairline }}>
              {searchSuggestions.map((sug, i) => (
                <TouchableOpacity key={i} style={{ paddingVertical: SPACING.sm, borderBottomWidth: i === searchSuggestions.length - 1 ? 0 : 1, borderBottomColor: colors.hairline }} onPress={() => { setSearch(sug); setShowSuggestions(false); }}>
                  <Text variant="body" color={colors.text}>{sug}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        <View style={{ flexDirection: 'row', gap: 6 }}>
          <TouchableOpacity onPress={() => router.push('/(tenant-tabs)/map')} style={[styles.filterButton, { backgroundColor: colors.surface, borderColor: colors.hairline }]}>
            <Ionicons name="map-outline" size={20} color={colors.accent} />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setShowFilters(!showFilters)} style={[styles.filterButton, { backgroundColor: colors.surface, borderColor: colors.hairline }]}>
            <Ionicons name="options-outline" size={22} color={showFilters ? colors.accent : colors.text} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Dynamic Animated Filters Row */}
      <Animated.View style={[
        styles.animatedFiltersContainer, 
        { 
          top: headerHeight,
          backgroundColor: colors.background,
          transform: [{ translateY: topNavAnim }] 
        }
      ]}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filtersScroll}
          contentContainerStyle={{ paddingHorizontal: SPACING.lg, gap: SPACING.xs, alignItems: 'center' }}
        >
          {PROPERTY_TYPES.map(type => {
            const isActive = (type === 'All' ? !propertyType && !activeListingPurpose && !search : propertyType === type);
            return (
              <TouchableOpacity
                key={type}
                style={[
                  styles.chip,
                  {
                    backgroundColor: isActive ? colors.accent : colors.surface,
                    borderColor: isActive ? colors.accent : colors.hairline,
                  }
                ]}
                onPress={() => {
                  if (type === 'All') {
                    setPropertyType(null);
                    setSearch('');
                    setShowSuggestions(false);
                    clearFilters();
                  } else {
                    setPropertyType(type);
                  }
                }}
              >
                <Text
                  variant="small"
                  bold
                  color={isActive ? colors.white : colors.mutedText}
                  style={{ fontSize: 12 }}
                >
                  {type}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
        {showFilters && (
          <ScrollView style={{ maxHeight: 250 }} contentContainerStyle={{ paddingHorizontal: SPACING.lg, paddingBottom: SPACING.sm, gap: SPACING.sm }}>
            <TextInput
              style={[styles.filterInput, { backgroundColor: colors.surface, borderColor: colors.hairline, color: colors.text }]}
              placeholder="Filter by location (e.g. Kilimani)"
              value={locationFilter}
              onChangeText={setLocationFilter}
              placeholderTextColor={colors.mutedText}
            />
            <View style={{ flexDirection: 'row', gap: SPACING.sm }}>
              <TextInput
                style={[styles.filterInput, { flex: 1, backgroundColor: colors.surface, borderColor: colors.hairline, color: colors.text }]}
                placeholder="Min Price"
                value={minPrice}
                onChangeText={setMinPrice}
                keyboardType="numeric"
                placeholderTextColor={colors.mutedText}
              />
              <TextInput
                style={[styles.filterInput, { flex: 1, backgroundColor: colors.surface, borderColor: colors.hairline, color: colors.text }]}
                placeholder="Max Price"
                value={maxPrice}
                onChangeText={setMaxPrice}
                keyboardType="numeric"
                placeholderTextColor={colors.mutedText}
              />
            </View>
            <View style={{ flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.sm }}>
              <TouchableOpacity 
                style={[
                  styles.chip, 
                  { 
                    flex: 1, 
                    justifyContent: 'center',
                    backgroundColor: listingPurpose === 'rent' ? colors.accent : colors.surface,
                    borderColor: listingPurpose === 'rent' ? colors.accent : colors.hairline,
                  }
                ]} 
                onPress={() => setListingPurpose('rent')}
              >
                <Text variant="small" bold color={listingPurpose === 'rent' ? colors.white : colors.mutedText}>For Rent</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[
                  styles.chip, 
                  { 
                    flex: 1, 
                    justifyContent: 'center',
                    backgroundColor: listingPurpose === 'sale' ? colors.accent : colors.surface,
                    borderColor: listingPurpose === 'sale' ? colors.accent : colors.hairline,
                  }
                ]} 
                onPress={() => setListingPurpose('sale')}
              >
                <Text variant="small" bold color={listingPurpose === 'sale' ? colors.white : colors.mutedText}>For Sale</Text>
              </TouchableOpacity>
            </View>
            <View style={{ flexDirection: 'row', gap: SPACING.sm }}>
              <TouchableOpacity style={{ flex: 1, backgroundColor: colors.surfaceAlt, padding: SPACING.md, borderRadius: RADIUS.md, alignItems: 'center' }} onPress={clearFilters}>
                <Text variant="body" bold color={colors.text}>Clear</Text>
              </TouchableOpacity>
              <TouchableOpacity style={{ flex: 1, backgroundColor: colors.accent, padding: SPACING.md, borderRadius: RADIUS.md, alignItems: 'center' }} onPress={applyFilters}>
                <Text variant="body" bold color={colors.white}>Apply Filters</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        )}
      </Animated.View>

      {/* Listings FlatList */}
      <FlatList<Listing>
        data={filtered}
        keyExtractor={item => item.id}
        numColumns={numColumns}
        style={StyleSheet.absoluteFill}
        contentContainerStyle={styles.list}
        onRefresh={loadData}
        refreshing={isLoading}
        onScroll={handleScroll}
        scrollEventThrottle={32}
        ListHeaderComponent={() => (
          <View style={{ height: headerHeight + 38 }} />
        )}
        renderItem={({ item, index }) => (
          <View style={isTablet ? { width: '50%', padding: SPACING.xs } : undefined}>
            <ListingCard
              listing={item}
              onPress={() => handlePropertyClick(item)}
              onToggleSave={handleToggleSave}
            />
            {(index + 1) % 20 === 0 && <ListingBannerAd />}
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="home-outline" size={64} color={colors.hairline} />
            <Text variant="h3" color={colors.text} style={{ marginTop: SPACING.md }}>No listings found</Text>
            <Text variant="body" color={colors.mutedText} style={{ marginTop: SPACING.sm, textAlign: 'center' }}>
              Try adjusting your search or filters.
            </Text>
          </View>
        }
      />

      {/* Listing Detail Modal */}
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
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingTop: 48,
    paddingBottom: SPACING.sm,
    borderBottomWidth: 1,
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 100,
  },
  filterButton: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.full,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
  },
  searchBarContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: RADIUS.full,
    height: 40,
    marginHorizontal: SPACING.sm,
    paddingHorizontal: SPACING.sm,
  },
  searchIcon: {
    marginRight: 4,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    padding: 0,
  },
  clearButton: {
    padding: SPACING.xs,
  },
  animatedFiltersContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 90,
    paddingBottom: 4,
  },
  filtersScroll: {
    height: 34,
  },
  chip: {
    paddingHorizontal: SPACING.sm,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  filterInput: {
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.sm,
    height: 36,
    fontSize: 13,
  },
  list: {
    paddingHorizontal: 0,
    paddingBottom: 100,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: SPACING.xxl,
  },
});


