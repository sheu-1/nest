import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ScrollView,
  Image,
  RefreshControl,
  Dimensions,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useVideoPlayer, VideoView } from 'expo-video';
import { RADIUS, SPACING } from '../../src/constants/theme';
import { useTheme } from '../../src/hooks/useTheme';
import { Listing } from '../../src/types';
import { Text } from '../../src/components/ui/Typography';
import { useAuth } from '../../src/context/AuthContext';
import { supabase } from '../../src/lib/supabase';
import { useToast } from '../../src/context/ToastContext';
import { useTabVisibility } from '../../src/context/TabVisibilityContext';
import NestLogo from '../../src/components/ui/NestLogo';
import { ListingRowSkeleton } from '../../src/components/ui/LoadingSkeleton';
import { formatFriendlyLocation } from '../../src/components/listing/ListingCard';

const { width } = Dimensions.get('window');

const isVideoUri = (uri: string) => {
  if (!uri) return false;
  const cleanUri = uri.split('?')[0].toLowerCase();
  return (
    cleanUri.endsWith('.mp4') ||
    cleanUri.endsWith('.mov') ||
    cleanUri.endsWith('.m4v') ||
    cleanUri.endsWith('.3gp') ||
    cleanUri.endsWith('.avi') ||
    cleanUri.endsWith('.webm') ||
    uri.toLowerCase().includes('video')
  );
};

const DashboardVideoCover = ({ uri }: { uri: string }) => {
  const [isMuted, setIsMuted] = useState(true);
  const player = useVideoPlayer(uri, p => {
    p.loop = true;
    p.muted = true;
    p.play();
  });

  const handleToggleSound = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    player.muted = nextMuted;
  };

  return (
    <View style={styles.cardImage}>
      <VideoView
        style={styles.cardImage}
        player={player}
        nativeControls={false}
        contentFit="cover"
      />
      <TouchableOpacity
        style={styles.soundToggleBtn}
        onPress={handleToggleSound}
        activeOpacity={0.8}
        hitSlop={10}
      >
        <Ionicons name={isMuted ? 'volume-mute' : 'volume-high'} size={16} color="#FFFFFF" />
      </TouchableOpacity>
    </View>
  );
};

// ─── Compact Airbnb-Style Stat Pill ───────────────────────────────────────────
const MetricChip = ({
  icon,
  label,
  value,
  sublabel,
  color,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string | number;
  sublabel?: string;
  color: string;
}) => {
  const { colors } = useTheme();

  return (
    <View style={[styles.metricCard, { backgroundColor: colors.surface }]}>
      <View style={[styles.metricIconWrap, { backgroundColor: `${color}15` }]}>
        <Ionicons name={icon} size={18} color={color} />
      </View>

      <View style={styles.metricContent}>
        <Text variant="small" bold color={colors.mutedText} numberOfLines={1} style={styles.metricLabel}>
          {label}
        </Text>
        <Text variant="h3" bold color={colors.text} numberOfLines={1} style={styles.metricValue}>
          {value}
        </Text>
        {sublabel ? (
          <Text variant="small" color={colors.mutedText} numberOfLines={1} style={styles.metricSublabel}>
            {sublabel}
          </Text>
        ) : null}
      </View>
    </View>
  );
};

// ─── Visual-First Airbnb-Style Property Card ──────────────────────────────────
const AirbnbListingCard = ({
  item,
  onToggle,
  onDelete,
  onEdit,
  onPreview,
}: {
  item: Listing;
  onToggle: () => void;
  onDelete: () => void;
  onEdit: () => void;
  onPreview: () => void;
}) => {
  const { colors } = useTheme();
  const isUpcoming = item.listing_purpose === 'offplan';
  const isAvailable = isUpcoming
    ? (item.available === true && item.status === 'Available')
    : (item.available !== false && item.status !== 'Taken');
  const hasImages = item.images && item.images.length > 0;
  const coverImage = hasImages ? item.images[0] : null;
  const coverIsVideo = coverImage ? isVideoUri(coverImage) : false;

  return (
    <View style={[styles.listingCard, { backgroundColor: colors.surface }]}>
      {/* 1. Cover Photo / Video with Glass Overlays */}
      <TouchableOpacity activeOpacity={0.92} onPress={onPreview} style={styles.imageWrapper}>
        {coverImage ? (
          coverIsVideo ? (
            <DashboardVideoCover uri={coverImage} />
          ) : (
            <Image source={{ uri: coverImage }} style={styles.cardImage} resizeMode="cover" />
          )
        ) : (
          <View style={[styles.placeholderImage, { backgroundColor: colors.hairline }]}>
            <Text style={{ fontSize: 44 }}>{item.emoji || '🏠'}</Text>
          </View>
        )}

        {/* Status Badge (Top-Left) */}
        <View
          style={[
            styles.floatingStatus,
            isAvailable ? styles.statusAvailable : isUpcoming ? styles.statusUpcoming : styles.statusTaken,
          ]}
        >
          <View
            style={[
              styles.statusDot,
              { backgroundColor: isAvailable ? '#27FF4C' : isUpcoming ? '#F59E0B' : '#EF5350' },
            ]}
          />
          <Text variant="small" bold style={{ color: '#FFFFFF', fontSize: 11 }}>
            {isAvailable ? 'Available' : isUpcoming ? 'Upcoming' : 'Occupied'}
          </Text>
        </View>

        {/* Property Type Badge (Top-Right) */}
        {item.type && (
          <View style={styles.floatingType}>
            <Text variant="small" bold style={{ color: '#FFFFFF', fontSize: 11 }}>
              {item.type}
            </Text>
          </View>
        )}

        {/* Photo Count (Bottom-Right or shifted left when video has mute toggle) */}
        {hasImages && item.images.length > 1 && (
          <View style={[styles.floatingPhotoCount, coverIsVideo && { right: 52 }]}>
            <Ionicons name="images" size={12} color="#FFFFFF" style={{ marginRight: 4 }} />
            <Text variant="small" bold style={{ color: '#FFFFFF', fontSize: 11 }}>
              {item.images.length}
            </Text>
          </View>
        )}
      </TouchableOpacity>

      {/* 2. Property Metadata */}
      <View style={styles.cardBody}>
        {/* Title & Price */}
        <View style={styles.titlePriceRow}>
          <TouchableOpacity activeOpacity={0.8} onPress={onPreview} style={{ flex: 1, marginRight: 8 }}>
            <Text variant="body" bold color={colors.text} numberOfLines={1} style={styles.cardTitle}>
              {item.title}
            </Text>
            <View style={styles.locationRow}>
              <Ionicons name="location-sharp" size={13} color={colors.accent} style={{ marginRight: 3 }} />
              <Text variant="small" color={colors.mutedText} numberOfLines={1}>
                {formatFriendlyLocation(item.location)}
              </Text>
            </View>
          </TouchableOpacity>

          <View style={styles.priceContainer}>
            <Text variant="body" bold style={{ color: colors.accent, fontSize: 16 }}>
              KSh {Number(item.price).toLocaleString()}
            </Text>
            <Text variant="caption" color={colors.mutedText} style={{ textAlign: 'right' }}>
              /month
            </Text>
          </View>
        </View>

        {/* Specs Pills (Beds, Baths, Size) */}
        <View style={styles.specsRow}>
          <View style={[styles.specPill, { backgroundColor: `${colors.accent}10` }]}>
            <Ionicons name="bed-outline" size={13} color={colors.accent} style={{ marginRight: 4 }} />
            <Text variant="small" bold color={colors.text}>
              {item.beds} {item.beds === 1 ? 'Bed' : 'Beds'}
            </Text>
          </View>

          <View style={[styles.specPill, { backgroundColor: `${colors.accent}10` }]}>
            <Ionicons name="water-outline" size={13} color={colors.accent} style={{ marginRight: 4 }} />
            <Text variant="small" bold color={colors.text}>
              {item.baths} {item.baths === 1 ? 'Bath' : 'Baths'}
            </Text>
          </View>

          {item.sqft ? (
            <View style={[styles.specPill, { backgroundColor: `${colors.accent}10` }]}>
              <Ionicons name="scan-outline" size={13} color={colors.accent} style={{ marginRight: 4 }} />
              <Text variant="small" bold color={colors.text}>
                {item.sqft} sqft
              </Text>
            </View>
          ) : null}
        </View>

        {/* 3. Action Toolbar */}
        <View style={styles.cardFooter}>
          {/* Availability Toggle */}
          <TouchableOpacity
            style={[
              styles.toggleBtn,
              isAvailable
                ? { backgroundColor: `${colors.warning}15` }
                : { backgroundColor: `${colors.success}15` },
            ]}
            onPress={onToggle}
            activeOpacity={0.7}
          >
            <Ionicons
              name={isAvailable ? 'lock-closed-outline' : 'checkmark-circle-outline'}
              size={15}
              color={isAvailable ? colors.warning : colors.success}
              style={{ marginRight: 5 }}
            />
            <Text
              variant="small"
              bold
              style={{ color: isAvailable ? colors.warning : colors.success }}
            >
              {isAvailable ? (isUpcoming ? 'Mark Upcoming' : 'Mark Taken') : 'Mark Available'}
            </Text>
          </TouchableOpacity>

          <View style={styles.secondaryActions}>
            {/* Preview public listing */}
            <TouchableOpacity
              style={[styles.iconActionBtn, { backgroundColor: `${colors.accent}12` }]}
              onPress={onPreview}
              activeOpacity={0.7}
            >
              <Ionicons name="eye-outline" size={16} color={colors.accent} />
            </TouchableOpacity>

            {/* Edit listing */}
            <TouchableOpacity
              style={[styles.iconActionBtn, { backgroundColor: `${colors.accent}12` }]}
              onPress={onEdit}
              activeOpacity={0.7}
            >
              <Ionicons name="pencil-outline" size={16} color={colors.accent} />
            </TouchableOpacity>

            {/* Delete listing */}
            <TouchableOpacity
              style={[styles.iconActionBtn, { backgroundColor: `${colors.error}14` }]}
              onPress={onDelete}
              activeOpacity={0.7}
            >
              <Ionicons name="trash-outline" size={16} color={colors.error} />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </View>
  );
};

// ─── Main Landlord Dashboard ──────────────────────────────────────────────────
export default function LandlordDashboard() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const [listings, setListings] = useState<Listing[]>([]);
  const [inquiriesCount, setInquiriesCount] = useState(0);
  const [followersCount, setFollowersCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | 'available' | 'taken'>('all');
  const { hideTabBar, showTabBar } = useTabVisibility();
  const lastScrollY = React.useRef(0);

  const handleScroll = (event: any) => {
    const currentOffset = event.nativeEvent.contentOffset.y;
    const direction = currentOffset > lastScrollY.current ? 'down' : 'up';

    if (Math.abs(currentOffset - lastScrollY.current) > 15) {
      if (direction === 'down' && currentOffset > 80) {
        hideTabBar();
      } else if (direction === 'up' || currentOffset <= 20) {
        showTabBar();
      }
    }
    lastScrollY.current = currentOffset;
  };

  const loadListings = useCallback(async (silent = false) => {
    if (!user) return;
    if (!silent) setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('listings')
        .select('*')
        .eq('landlord_id', user.id)
        .order('created_at', { ascending: false });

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
        isVerified: false,
        isSaved: false,
        amenities: d.amenities ?? [],
        landlord: { id: d.landlord_id, name: d.landlord_name ?? 'You', avatar: '', rating: 0 },
        postedAt: d.created_at,
        status:
          d.listing_purpose === 'offplan'
            ? (d.available === true && d.status === 'Available' ? 'Available' : 'Upcoming')
            : (d.available !== false && d.status !== 'Taken' ? 'Available' : 'Taken'),
        available:
          d.listing_purpose === 'offplan'
            ? (d.available === true && d.status === 'Available')
            : (d.available ?? true),
        listing_purpose: d.listing_purpose,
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

      const { count } = await supabase
        .from('conversations')
        .select('id', { count: 'exact', head: true })
        .eq('landlord_id', user.id);
      setInquiriesCount(count ?? 0);

      try {
        const { count: fCount, error: fErr } = await supabase
          .from('landlord_followers')
          .select('id', { count: 'exact', head: true })
          .eq('landlord_id', user.id);
        if (!fErr) setFollowersCount(fCount ?? 0);
      } catch {}
    } catch (err: any) {
      showToast(err.message ?? 'Failed to load listings', 'error');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [user]);

  useFocusEffect(useCallback(() => { loadListings(); }, [loadListings]));

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await loadListings(true);
  };

  const handleToggle = async (listing: Listing) => {
    const isUpcoming = listing.listing_purpose === 'offplan';
    const currentAvailable = isUpcoming
      ? (listing.available === true && listing.status === 'Available')
      : listing.available !== false;
    const newAvailable = !currentAvailable;
    const nextStatus = newAvailable ? 'Available' : (isUpcoming ? 'Upcoming' : 'Taken');
    try {
      const { error } = await supabase
        .from('listings')
        .update({ available: newAvailable, status: nextStatus })
        .eq('id', listing.id);
      if (error) throw error;
      showToast(`Marked as ${newAvailable ? 'Available' : (isUpcoming ? 'Upcoming' : 'Occupied')}`, 'success');
      loadListings(true);
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleDelete = (listing: Listing) => {
    Alert.alert(
      'Delete Listing',
      `Are you sure you want to delete "${listing.title}"? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const { error } = await supabase.from('listings').delete().eq('id', listing.id);
              if (error) throw error;
              showToast('Listing deleted', 'success');
              loadListings(true);
            } catch (err: any) {
              showToast(err.message, 'error');
            }
          },
        },
      ]
    );
  };

  const handleEdit = (listing: Listing) => {
    router.push({ pathname: '/(landlord-tabs)/post', params: { editId: listing.id } });
  };

  const handlePreview = (listing: Listing) => {
    router.push(`/listing/${listing.id}`);
  };

  // Calculations
  const totalListings = listings.length;
  const activeCount = listings.filter(l => l.available !== false && l.status !== 'Taken').length;
  const takenCount = totalListings - activeCount;
  const occupancyRate = totalListings > 0 ? Math.round((takenCount / totalListings) * 100) : 0;
  const totalRentPotential = listings.reduce((sum, l) => sum + (Number(l.price) || 0), 0);
  const totalViews = inquiriesCount;

  // Filtered listings
  const filteredListings = useMemo(() => {
    if (statusFilter === 'available') {
      return listings.filter(l => l.available !== false && l.status !== 'Taken');
    }
    if (statusFilter === 'taken') {
      return listings.filter(l => l.available === false || l.status === 'Taken');
    }
    return listings;
  }, [listings, statusFilter]);

  const hostName = user?.user_metadata?.name || user?.email?.split('@')[0] || 'Host';

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top', 'left', 'right']}>
      {/* ── Top Minimalist Header ───────────────────────────────────── */}
      <View style={styles.headerBar}>
        <NestLogo width={125} textColor={colors.accent} />
        <View style={styles.welcomeContainer}>
          <Text variant="caption" color={colors.mutedText}>
            Welcome,{' '}
          </Text>
          <Text variant="caption" bold color={colors.text} numberOfLines={1}>
            {hostName}
          </Text>
        </View>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 120, paddingTop: SPACING.sm }}
        showsVerticalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor={colors.accent}
            colors={[colors.accent]}
          />
        }
      >
        {/* ── Compact Airbnb-Style Metric Chips ────────────────────── */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.metricsContainer}
        >
          <MetricChip
            icon="wallet-outline"
            label="Monthly Potential"
            value={`KSh ${totalRentPotential >= 1000 ? (totalRentPotential / 1000).toFixed(0) + 'k' : totalRentPotential}`}
            sublabel={`${totalListings} properties`}
            color={colors.accent}
          />
          <MetricChip
            icon="radio-button-on"
            label="Live on Market"
            value={activeCount}
            sublabel="Available for rent"
            color={colors.success}
          />
          <MetricChip
            icon="pie-chart-outline"
            label="Occupancy Rate"
            value={`${occupancyRate}%`}
            sublabel={`${takenCount} occupied`}
            color="#3B82F6"
          />
          <MetricChip
            icon="chatbubbles-outline"
            label="Tenant Inquiries"
            value={totalViews}
            sublabel="Active chats"
            color={colors.warning}
          />
          <MetricChip
            icon="people-outline"
            label="Followers"
            value={followersCount}
            sublabel="Tracking your listings"
            color={colors.accent}
          />
        </ScrollView>

        {/* ── Filter Segmented Bar ─────────────────────────────────── */}
        <View style={styles.filterSection}>
          <View style={styles.filterLeft}>
            <Text variant="body" bold color={colors.text} style={{ fontSize: 18 }}>
              My Properties
            </Text>
            <Text variant="caption" color={colors.mutedText} style={{ marginLeft: 6 }}>
              ({filteredListings.length})
            </Text>
          </View>

          <View style={styles.filterPills}>
            <TouchableOpacity
              style={[
                styles.filterChip,
                statusFilter === 'all'
                  ? [styles.filterChipActive, { backgroundColor: colors.accent }]
                  : [styles.filterChipInactive, { backgroundColor: colors.surface }],
              ]}
              onPress={() => setStatusFilter('all')}
              activeOpacity={0.8}
            >
              <Text
                variant="small"
                bold
                style={{ color: statusFilter === 'all' ? '#FFFFFF' : colors.mutedText, fontSize: 12 }}
              >
                All ({totalListings})
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.filterChip,
                statusFilter === 'available'
                  ? [styles.filterChipActive, { backgroundColor: colors.accent }]
                  : [styles.filterChipInactive, { backgroundColor: colors.surface }],
              ]}
              onPress={() => setStatusFilter('available')}
              activeOpacity={0.8}
            >
              <Text
                variant="small"
                bold
                style={{ color: statusFilter === 'available' ? '#FFFFFF' : colors.mutedText, fontSize: 12 }}
              >
                Available ({activeCount})
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.filterChip,
                statusFilter === 'taken'
                  ? [styles.filterChipActive, { backgroundColor: colors.accent }]
                  : [styles.filterChipInactive, { backgroundColor: colors.surface }],
              ]}
              onPress={() => setStatusFilter('taken')}
              activeOpacity={0.8}
            >
              <Text
                variant="small"
                bold
                style={{ color: statusFilter === 'taken' ? '#FFFFFF' : colors.mutedText, fontSize: 12 }}
              >
                Occupied ({takenCount})
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* ── Listings List ────────────────────────────────────────── */}
        <View style={styles.listingsContainer}>
          {isLoading ? (
            <View>
              {[1, 2, 3].map((n) => (
                <ListingRowSkeleton key={n} />
              ))}
            </View>
          ) : filteredListings.length === 0 ? (
            <View style={[styles.emptyCard, { backgroundColor: colors.surface }]}>
              <View style={[styles.emptyIconWrap, { backgroundColor: `${colors.accent}14` }]}>
                <Ionicons name="home-outline" size={38} color={colors.accent} />
              </View>
              <Text variant="h3" bold color={colors.text} style={{ marginTop: SPACING.md }}>
                {totalListings === 0 ? 'No properties listed yet' : `No ${statusFilter} listings`}
              </Text>
              <Text
                variant="body"
                color={colors.mutedText}
                style={{ marginTop: SPACING.xs, textAlign: 'center', lineHeight: 20, maxWidth: 280 }}
              >
                {totalListings === 0
                  ? 'Publish your property in minutes and connect with verified tenants across Kenya.'
                  : 'Change your status filter above to view your other listings.'}
              </Text>

              {totalListings === 0 && (
                <TouchableOpacity
                  style={[styles.emptyCtaBtn, { backgroundColor: colors.accent }]}
                  onPress={() => router.push('/(landlord-tabs)/post')}
                  activeOpacity={0.85}
                >
                  <Ionicons name="add-circle-outline" size={18} color="#FFFFFF" style={{ marginRight: 6 }} />
                  <Text variant="body" bold style={{ color: '#FFFFFF' }}>
                    Post Your First Listing
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          ) : (
            filteredListings.map((item) => (
              <AirbnbListingCard
                key={item.id}
                item={item}
                onToggle={() => handleToggle(item)}
                onDelete={() => handleDelete(item)}
                onEdit={() => handleEdit(item)}
                onPreview={() => handlePreview(item)}
              />
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.xs,
  },
  welcomeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metricsContainer: {
    paddingHorizontal: SPACING.lg,
    gap: 12,
    paddingVertical: SPACING.xs,
  },
  metricCard: {
    width: 162,
    borderRadius: RADIUS.xl,
    padding: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 1,
  },
  metricIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  metricContent: {
    gap: 3,
  },
  metricLabel: {
    fontSize: 11,
    lineHeight: 15,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  metricValue: {
    fontSize: 21,
    lineHeight: 26,
    marginVertical: 1,
  },
  metricSublabel: {
    fontSize: 12,
    lineHeight: 16,
  },
  filterSection: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.xl,
    paddingBottom: SPACING.sm,
  },
  filterLeft: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: SPACING.sm,
  },
  filterPills: {
    flexDirection: 'row',
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
  },
  filterChipActive: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 1,
  },
  filterChipInactive: {},
  listingsContainer: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
  },
  listingCard: {
    borderRadius: RADIUS.xl,
    marginBottom: SPACING.lg,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
  },
  imageWrapper: {
    width: '100%',
    height: 195,
    position: 'relative',
  },
  cardImage: {
    width: '100%',
    height: '100%',
  },
  placeholderImage: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatingStatus: {
    position: 'absolute',
    top: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
    gap: 5,
  },
  statusAvailable: {
    backgroundColor: 'rgba(11, 107, 79, 0.92)',
  },
  statusUpcoming: {
    backgroundColor: 'rgba(180, 83, 9, 0.92)',
  },
  statusTaken: {
    backgroundColor: 'rgba(26, 26, 24, 0.90)',
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  floatingType: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
  },
  floatingPhotoCount: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  soundToggleBtn: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBody: {
    padding: SPACING.md,
  },
  titlePriceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  cardTitle: {
    fontSize: 16,
    marginBottom: 2,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  priceContainer: {
    alignItems: 'flex-end',
  },
  specsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: SPACING.md,
    marginBottom: SPACING.sm,
  },
  specPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.sm,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: SPACING.xs,
    marginTop: 2,
  },
  toggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
  },
  secondaryActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconActionBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: SPACING.xxl,
    paddingHorizontal: SPACING.lg,
    borderRadius: RADIUS.xl,
    marginTop: SPACING.md,
  },
  emptyIconWrap: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyCtaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SPACING.lg,
    paddingHorizontal: SPACING.lg,
    paddingVertical: 12,
    borderRadius: RADIUS.full,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
});
