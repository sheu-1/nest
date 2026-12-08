import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  View, 
  StyleSheet, 
  Image, 
  ScrollView, 
  TouchableOpacity, 
  Dimensions,
  Platform,
  FlatList,
  TextInput,
  Alert,
  ActivityIndicator,
  Linking,
  Share,
  Modal,
  KeyboardAvoidingView,
} from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import * as Location from 'expo-location';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Listing } from '../../src/types';
import { COLORS, RADIUS, SPACING } from '../../src/constants/theme';
import { useTheme } from '../../src/hooks/useTheme';
import { Text } from '../../src/components/ui/Typography';
import { Badge } from '../../src/components/ui/Badge';
import { Button } from '../../src/components/ui/Button';
import { supabase } from '../../src/lib/supabase';
import { useAuth } from '../../src/context/AuthContext';
import { getOrCreateConversation } from '../../src/hooks/useMessages';
import { formatFriendlyLocation } from '../../src/components/listing/ListingCard';
import { useVideoPlayer, VideoView } from 'expo-video';
import { storage } from '../../src/utils/storage';
import { useLandlordFollow } from '../../src/hooks/useLandlordFollow';

const isVideoUri = (uri: string) => {
  if (!uri) return false;
  const cleanUri = uri.toLowerCase();
  return cleanUri.endsWith('.mp4') || 
         cleanUri.endsWith('.mov') || 
         cleanUri.endsWith('.m4v') || 
         cleanUri.endsWith('.3gp') || 
         cleanUri.endsWith('.avi') ||
         cleanUri.includes('video');
};

const VideoItem = ({ uri, style }: { uri: string; style: any }) => {
  const player = useVideoPlayer(uri, player => {
    player.loop = true;
    player.pause();
  });

  return (
    <VideoView 
      style={style} 
      player={player} 
      nativeControls
      contentFit="cover"
    />
  );
};

const { height, width } = Dimensions.get('window');

export default function ListingDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { user } = useAuth();
  const { colors, isDark } = useTheme();
  
  const [listing, setListing] = useState<Listing | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [reviews, setReviews] = useState<any[]>([]);
  const [isLoadingReviews, setIsLoadingReviews] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [userRating, setUserRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const landlordTargetId = listing?.landlord?.id || listing?.landlordId;
  const { followerCount, isFollowing, isToggling: isFollowToggling, toggleFollow } = useLandlordFollow(landlordTargetId);

  // Off-Plan Register Interest state
  const [showInterestModal, setShowInterestModal] = useState(false);
  const [interestName, setInterestName] = useState('');
  const [interestEmail, setInterestEmail] = useState('');
  const [interestPhone, setInterestPhone] = useState('');
  const [interestNotes, setInterestNotes] = useState('');
  const [isSubmittingInterest, setIsSubmittingInterest] = useState(false);

  // Prefill user details when modal opens
  useEffect(() => {
    if (user && showInterestModal) {
      setInterestName(user.user_metadata?.name || '');
      setInterestEmail(user.email || '');
      setInterestPhone(user.user_metadata?.phone || '');
    }
  }, [user, showInterestModal]);

  const handleRegisterInterestSubmit = async () => {
    if (!interestName.trim() || !interestPhone.trim()) {
      Alert.alert('Required Fields', 'Please enter your name and phone number so the developer can contact you.');
      return;
    }
    setIsSubmittingInterest(true);
    try {
      const { error } = await supabase
        .from('offplan_interests')
        .insert({
          listing_id: id,
          user_id: user?.id || null,
          name: interestName.trim(),
          email: interestEmail.trim(),
          phone: interestPhone.trim(),
          notes: interestNotes.trim(),
        });

      if (error) throw error;
      Alert.alert('Success 🎉', 'Your interest has been registered! The developer will contact you shortly with brochure & availability details.');
      setShowInterestModal(false);
      setInterestNotes('');
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to submit interest. Please try again.');
    } finally {
      setIsSubmittingInterest(false);
    }
  };

  // Directions state
  const [showDirectionsModal, setShowDirectionsModal] = useState(false);
  const [startCoords, setStartCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [isFetchingLocation, setIsFetchingLocation] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const dirMapRef = useRef<MapView>(null);

  const fetchListing = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('listings')
        .select('*')
        .eq('id', id)
        .single();

      if (error) throw error;
      if (data) {
        const savedIds = await storage.getSavedIds();
        const mapped: Listing = {
          id: data.id,
          title: data.title,
          location: data.location,
          price: data.price,
          type: data.type,
          category: data.category,
          listing_purpose: data.listing_purpose,
          beds: data.beds ?? 0,
          baths: data.baths ?? 0,
          sqft: data.sqft ?? 0,
          description: data.description ?? '',
          images: data.images ?? [],
          emoji: data.emoji ?? '🏠',
          isVerified: false,
          isSaved: savedIds.includes(data.id),
          amenities: data.amenities ?? [],
          landlord: {
            id: data.landlord_id,
            name: data.landlord_name ?? 'Owner',
            avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(data.landlord_name ?? 'Owner')}&background=C8511B&color=fff`,
            rating: 4.5,
          },
          postedAt: data.created_at,
          status:
            data.listing_purpose === 'offplan'
              ? (data.available === true && data.status === 'Available' ? 'Available' : 'Upcoming')
              : (data.available !== false && data.status !== 'Taken' ? 'Available' : 'Taken'),
          available:
            data.listing_purpose === 'offplan'
              ? (data.available === true && data.status === 'Available')
              : (data.available ?? true),
          landlordId: data.landlord_id,
          phone: data.phone ?? '',
          latitude: data.latitude != null ? Number(data.latitude) : undefined,
          longitude: data.longitude != null ? Number(data.longitude) : undefined,
          completionDate: data.completion_date ?? undefined,
          developerName: data.developer_name ?? undefined,
          unitsTotal: data.units_total ?? undefined,
          unitsAvailable: data.units_available ?? undefined,
        };
        setListing(mapped);
      }
    } catch (err: any) {
      Alert.alert('Error', 'Failed to load property details');
      handleBack();
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (id) {
      fetchListing();
    }
  }, [id]);

  const loadReviews = useCallback(async () => {
    if (!listing) return;
    setIsLoadingReviews(true);
    try {
      const { data, error } = await supabase
        .from('landlord_reviews')
        .select('*')
        .eq('landlord_id', listing.landlordId)
        .order('created_at', { ascending: false });

      if (!error && data) {
        setReviews(data);
      }
    } catch (e) {
      console.warn('Reviews fetch error:', e);
    } finally {
      setIsLoadingReviews(false);
    }
  }, [listing]);

  useEffect(() => {
    if (listing) {
      loadReviews();
    }
  }, [listing, loadReviews]);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tenant-tabs)/browse');
    }
  };

  const handleToggleSave = async () => {
    if (!listing) return;
    try {
      const updatedIds = await storage.toggleSaveId(listing.id);
      const isSaved = updatedIds.includes(listing.id);
      setListing(prev => prev ? { ...prev, isSaved } : null);
    } catch (e) {
      Alert.alert('Error', 'Failed to save listing');
    }
  };

  const handleOpenDirections = () => {
    if (!listing) return;
    const dest =
      listing.latitude != null && listing.longitude != null
        ? `${listing.latitude},${listing.longitude}`
        : encodeURIComponent(formatFriendlyLocation(listing.location) + ', Kenya');
    const url = `https://www.google.com/maps/dir/?api=1&destination=${dest}&travelmode=driving`;
    Linking.openURL(url).catch(() => Alert.alert('Error', 'Could not open maps application.'));
  };

  const handleShare = async () => {
    if (!listing) return;
    try {
      const priceLabel = listing.listing_purpose === 'sale'
        ? `KSh ${listing.price.toLocaleString()}`
        : `KSh ${listing.price.toLocaleString()}/mo`;
      await Share.share({
        message: `Check out this property on Nest: ${listing.title} - ${priceLabel}\nLocation: ${formatFriendlyLocation(listing.location)}`,
      });
    } catch (error) {
      console.error('Error sharing', error);
    }
  };

  const handleMessageLandlord = async () => {
    if (!listing) return;
    if (!user) {
      Alert.alert(
        'Sign In to Message',
        'Sign in or create a free account to message this property owner directly in the app.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Sign In', onPress: () => router.push('/(auth)/sign-in') },
        ]
      );
      return;
    }
    const landlordId = listing.landlord?.id || listing.landlordId;
    if (!landlordId) {
      Alert.alert('Error', 'Could not find owner details.');
      return;
    }
    if (landlordId === user.id) {
      Alert.alert('This is your listing', 'You cannot message yourself.');
      return;
    }
    const conversationId = await getOrCreateConversation({
      listingId: listing.id,
      tenantId: user.id,
      landlordId,
      listingTitle: listing.title,
      listingImage: listing.images?.[0] || null,
    });
    if (!conversationId) {
      Alert.alert('Error', 'Could not start conversation. Please try again.');
      return;
    }
    router.push(`/chat/${conversationId}?name=${encodeURIComponent(listing.landlord?.name || 'Landlord')}&listing=${encodeURIComponent(listing.title)}`);
  };

  const handleSubmitReview = async () => {
    if (!listing) return;
    if (!user) {
      Alert.alert('Authentication Required', 'Please sign in to leave a review.');
      return;
    }
    if (!reviewComment.trim()) {
      Alert.alert('Review Required', 'Please write a comment for your review.');
      return;
    }

    setIsSubmitting(true);
    try {
      const tenantName = user.user_metadata?.name ?? user.email?.split('@')[0] ?? 'Anonymous';
      const { error } = await supabase
        .from('landlord_reviews')
        .insert({
          tenant_id: user.id,
          tenant_name: tenantName,
          landlord_id: listing.landlordId,
          rating: userRating,
          comment: reviewComment.trim(),
        });

      if (error) throw error;
      setReviewComment('');
      loadReviews();
    } catch (e: any) {
      Alert.alert('Error', e.message ?? 'Failed to submit review');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.container, styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.accent} />
      </SafeAreaView>
    );
  }

  if (!listing) return null;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['bottom', 'left', 'right']}>
      <ScrollView bounces={false} showsVerticalScrollIndicator={false}>
        <View style={styles.imageContainer}>
          <FlatList
            data={listing.images}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onScroll={(event) => {
              const offsetX = event.nativeEvent.contentOffset.x;
              const idx = Math.round(offsetX / width);
              setActiveIndex(idx);
            }}
            scrollEventThrottle={16}
            keyExtractor={(item, index) => index.toString()}
            renderItem={({ item }) => {
              const isVideo = isVideoUri(item);
              if (isVideo) {
                return <VideoItem uri={item} style={styles.carouselImage} />;
              }
              return <Image source={{ uri: item }} style={styles.carouselImage} />;
            }}
          />
          {listing.images && listing.images.length > 1 && (
            <View style={styles.paginationContainer}>
              <View style={styles.paginationBadge}>
                <Text style={styles.paginationText}>{activeIndex + 1}/{listing.images.length}</Text>
              </View>
            </View>
          )}

          {/* Floating Top Nav Bar */}
          <SafeAreaView style={styles.overlay} pointerEvents="box-none">
            <View style={styles.headerButtons}>
              <TouchableOpacity style={[styles.circleButton, { backgroundColor: colors.surface }]} onPress={handleBack}>
                <Ionicons name="arrow-back" size={24} color={colors.text} />
              </TouchableOpacity>
              <View style={{ flexDirection: 'row', gap: SPACING.sm }}>
                <TouchableOpacity style={[styles.circleButton, { backgroundColor: colors.surface }]} onPress={handleShare}>
                  <Ionicons name="share-outline" size={24} color={colors.text} />
                </TouchableOpacity>
                <TouchableOpacity style={[styles.circleButton, { backgroundColor: colors.surface }]} onPress={handleToggleSave}>
                  <Ionicons 
                    name={listing.isSaved ? "heart" : "heart-outline"} 
                    size={24} 
                    color={listing.isSaved ? colors.saved : colors.text} 
                  />
                </TouchableOpacity>
              </View>
            </View>
          </SafeAreaView>
        </View>

        <View style={[styles.content, { backgroundColor: colors.background }]}>
          <View style={styles.badgeRow}>
            <Badge label={listing.type} variant="info" />
            {listing.listing_purpose === 'offplan' && (
              <View style={{ backgroundColor: '#FEF3C7', paddingHorizontal: 10, paddingVertical: 4, borderRadius: RADIUS.sm, borderWidth: 1, borderColor: '#F59E0B' }}>
                <Text style={{ color: '#B45309', fontSize: 12, fontWeight: '700' }}>Upcoming</Text>
              </View>
            )}
            {(listing.listing_purpose !== 'offplan' || (listing.available === true && listing.status === 'Available')) && (
              <Badge label={listing.status} variant="warning" />
            )}
          </View>

          <View style={styles.titleRow}>
            <View style={{ flex: 1, minWidth: 180 }}>
              <Text variant="h1" color={colors.text}>{listing.title}</Text>
              <View style={styles.locationRow}>
                <Ionicons name="location-outline" size={16} color={colors.mutedText} />
                <Text variant="body" color={colors.mutedText} style={{ marginLeft: 4 }}>
                  {formatFriendlyLocation(listing.location)}
                </Text>
              </View>
            </View>
            <Text variant="h1" color={colors.brand}>
              {listing.listing_purpose === 'offplan'
                ? `From KSh ${listing.price.toLocaleString()}`
                : `KSh ${listing.price.toLocaleString()}${listing.listing_purpose === 'sale' ? '' : '/mo'}`}
            </Text>
          </View>

          {/* ── Under Development Info Card ── */}
          {listing.listing_purpose === 'offplan' && (
            <View style={styles.offPlanCard}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.xs }}>
                <Ionicons name="time-outline" size={20} color="#D97706" style={{ marginRight: 6 }} />
                <Text variant="h3" color="#B45309">Upcoming Property Details</Text>
              </View>
              {listing.developerName ? (
                <Text variant="body" color={COLORS.text} style={{ marginTop: 4 }}>
                  <Text bold>Developer: </Text>{listing.developerName}
                </Text>
              ) : null}
              {listing.completionDate ? (
                <Text variant="body" color={COLORS.text} style={{ marginTop: 4 }}>
                  <Text bold>Expected Completion: </Text>{listing.completionDate}
                </Text>
              ) : null}
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 8 }}>
                {listing.unitsTotal ? (
                  <View style={styles.unitChip}>
                    <Text variant="small" bold color="#92400E">Total: {listing.unitsTotal} Units</Text>
                  </View>
                ) : null}
                {listing.unitsAvailable ? (
                  <View style={[styles.unitChip, { backgroundColor: '#D1FAE5', borderColor: '#10B981' }]}>
                    <Text variant="small" bold color="#065F46">Available: {listing.unitsAvailable} Units</Text>
                  </View>
                ) : null}
              </View>

              <TouchableOpacity
                style={styles.registerInterestBtn}
                onPress={() => setShowInterestModal(true)}
              >
                <Ionicons name="clipboard-outline" size={18} color="#FFFFFF" style={{ marginRight: 6 }} />
                <Text variant="body" bold color="#FFFFFF">Register Interest / Request Brochure</Text>
              </TouchableOpacity>
            </View>
          )}

          <View style={styles.divider} />

          <View style={styles.section}>
            <Text variant="h2" style={{ marginBottom: SPACING.sm }}>Description</Text>
            <Text variant="body" color={COLORS.secondaryText} style={{ lineHeight: 24 }}>
              {listing.description}
            </Text>
          </View>

          <View style={styles.section}>
            <Text variant="h2" style={{ marginBottom: SPACING.md }}>Amenities</Text>
            <View style={styles.amenitiesGrid}>
              {listing.amenities.map((amenity, index) => (
                <View key={index} style={styles.amenityItem}>
                  <Ionicons name="checkmark-circle-outline" size={20} color={COLORS.brand} />
                  <Text variant="body" style={{ marginLeft: SPACING.sm }}>{amenity}</Text>
                </View>
              ))}
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.statsRow}>
            <DetailStat icon="bed-outline" value={listing.beds.toString()} label="Beds" />
            <View style={styles.verticalDivider} />
            <DetailStat icon="water-outline" value={listing.baths.toString()} label="Baths" />
            <View style={styles.verticalDivider} />
            <DetailStat icon="resize-outline" value={listing.sqft.toLocaleString()} label="Sqft" />
          </View>

          <View style={styles.divider} />

          <View style={styles.section}>
            <Text variant="h2" style={{ marginBottom: SPACING.md }}>Location</Text>
            <TouchableOpacity activeOpacity={0.9} onPress={handleOpenDirections} style={styles.mapContainer}>
              <MapView
                provider={PROVIDER_GOOGLE}
                style={styles.miniMap}
                cacheEnabled={true}
                liteMode={true}
                initialRegion={{
                  latitude: listing.latitude ?? -1.2921,
                  longitude: listing.longitude ?? 36.8219,
                  latitudeDelta: 0.01,
                  longitudeDelta: 0.01,
                }}
              >
                <Marker 
                  coordinate={{
                    latitude: listing.latitude ?? -1.2921,
                    longitude: listing.longitude ?? 36.8219,
                  }}
                  pinColor={COLORS.brand}
                />
              </MapView>
            </TouchableOpacity>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handleOpenDirections}
              style={[styles.directionsBelowBtn, { backgroundColor: colors.surface, borderColor: colors.hairline }]}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                <Ionicons name="navigate-circle-outline" size={20} color={colors.accent} />
                <Text variant="body" bold color={colors.text} numberOfLines={1} style={{ flex: 1 }}>
                  {formatFriendlyLocation(listing.location)}
                </Text>
              </View>
              <View style={[styles.directionsPill, { backgroundColor: colors.accentLight }]}>
                <Text variant="small" bold style={{ color: colors.accent }}>Tap for directions</Text>
                <Ionicons name="open-outline" size={13} color={colors.accent} style={{ marginLeft: 4 }} />
              </View>
            </TouchableOpacity>
          </View>

          <View style={styles.landlordCard}>
            <Image source={{ uri: listing.landlord.avatar }} style={styles.landlordAvatar} />
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text variant="h3">{listing.landlord.name}</Text>
              </View>
              <Text variant="small" color={COLORS.secondaryText}>
                Property Owner · {followerCount} {followerCount === 1 ? 'follower' : 'followers'}
              </Text>
            </View>
            {user?.id !== landlordTargetId && (
              <TouchableOpacity
                style={[
                  styles.followBtn,
                  isFollowing && { backgroundColor: COLORS.accentLight, borderColor: COLORS.accent },
                ]}
                onPress={toggleFollow}
                disabled={isFollowToggling}
              >
                <Ionicons
                  name={isFollowing ? 'checkmark' : 'person-add-outline'}
                  size={14}
                  color={isFollowing ? COLORS.accent : '#FFFFFF'}
                  style={{ marginRight: 4 }}
                />
                <Text variant="small" bold style={{ color: isFollowing ? COLORS.accent : '#FFFFFF' }}>
                  {isFollowing ? 'Following' : 'Follow'}
                </Text>
              </TouchableOpacity>
            )}
          </View>

          <TouchableOpacity
            style={styles.messageButtonInline}
            onPress={handleMessageLandlord}
          >
            <Ionicons name="chatbubble-ellipses" size={18} color={COLORS.white} style={{ marginRight: 8 }} />
            <Text variant="body" bold color={COLORS.white}>Message Owner In-App</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* ── REGISTER INTEREST MODAL ── */}
      <Modal
        visible={showInterestModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowInterestModal(false)}
      >
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text variant="h2" style={{ color: COLORS.text }}>Register Your Interest</Text>
                <Text variant="small" color={COLORS.secondaryText} style={{ marginTop: 2 }}>
                  {listing?.title}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setShowInterestModal(false)} style={{ padding: 4 }}>
                <Ionicons name="close" size={24} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} style={{ marginTop: SPACING.md }}>
              <Text variant="small" bold style={styles.modalFieldLabel}>Full Name *</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="e.g. Jane Doe"
                placeholderTextColor="#999"
                value={interestName}
                onChangeText={setInterestName}
              />

              <Text variant="small" bold style={styles.modalFieldLabel}>Phone Number *</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="e.g. 0712345678"
                placeholderTextColor="#999"
                keyboardType="phone-pad"
                value={interestPhone}
                onChangeText={setInterestPhone}
              />

              <Text variant="small" bold style={styles.modalFieldLabel}>Email Address</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="e.g. jane@example.com"
                placeholderTextColor="#999"
                keyboardType="email-address"
                autoCapitalize="none"
                value={interestEmail}
                onChangeText={setInterestEmail}
              />

              <Text variant="small" bold style={styles.modalFieldLabel}>Notes / Unit Preference (Optional)</Text>
              <TextInput
                style={[styles.modalInput, { height: 80, textAlignVertical: 'top', paddingTop: 10 }]}
                placeholder="e.g. Interested in 2-bedroom unit on higher floor, flex payment plan"
                placeholderTextColor="#999"
                multiline
                value={interestNotes}
                onChangeText={setInterestNotes}
              />

              <TouchableOpacity
                style={[styles.modalSubmitBtn, isSubmittingInterest && { opacity: 0.7 }]}
                onPress={handleRegisterInterestSubmit}
                disabled={isSubmittingInterest}
              >
                {isSubmittingInterest ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <Ionicons name="send" size={18} color="#FFFFFF" style={{ marginRight: 8 }} />
                    <Text variant="body" bold color="#FFFFFF">Submit Interest Request</Text>
                  </>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const DetailStat = ({ icon, value, label }: { icon: any, value: string, label: string }) => {
  const { colors } = useTheme();
  return (
    <View style={styles.detailStat}>
      <Ionicons name={icon} size={24} color={colors.text} />
      <Text variant="h3" color={colors.text} style={{ marginTop: 4 }}>{value}</Text>
      <Text variant="small" color={colors.mutedText}>{label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  center: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageContainer: {
    height: 300,
    width: width,
    backgroundColor: COLORS.border,
    position: 'relative',
  },
  carouselImage: {
    width: width,
    height: 300,
    resizeMode: 'cover',
  },
  paginationContainer: {
    position: 'absolute',
    bottom: 20,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  paginationBadge: {
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  paginationText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },
  overlay: {
    ...StyleSheet.absoluteFill,
  },
  headerButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: SPACING.md,
  },
  circleButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.card,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  content: {
    padding: SPACING.lg,
    backgroundColor: COLORS.background,
    marginTop: -RADIUS.lg,
    borderTopLeftRadius: RADIUS.lg,
    borderTopRightRadius: RADIUS.lg,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  titleRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: SPACING.sm,
    marginBottom: SPACING.lg,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SPACING.xs,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: SPACING.lg,
  },
  section: {
    marginBottom: SPACING.lg,
  },
  amenitiesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.md,
  },
  amenityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '45%',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  detailStat: {
    alignItems: 'center',
  },
  verticalDivider: {
    width: 1,
    height: 40,
    backgroundColor: COLORS.border,
  },
  mapContainer: {
    height: 200,
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
    marginTop: SPACING.sm,
  },
  miniMap: {
    flex: 1,
  },
  directionsBelowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: SPACING.sm,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 2,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    gap: SPACING.sm,
  },
  directionsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
  },
  landlordCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  landlordAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: SPACING.md,
  },
  followBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.brand,
    borderColor: COLORS.brand,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
  },
  messageButtonInline: {
    flexDirection: 'row',
    backgroundColor: COLORS.brand,
    borderRadius: RADIUS.lg,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.brand,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
  },
  offPlanCard: {
    backgroundColor: '#FFFBEB',
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: '#FCD34D',
    marginBottom: SPACING.md,
  },
  unitChip: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: '#F59E0B',
  },
  registerInterestBtn: {
    flexDirection: 'row',
    backgroundColor: '#D97706',
    borderRadius: RADIUS.md,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: SPACING.md,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: COLORS.background,
    borderTopLeftRadius: RADIUS.lg,
    borderTopRightRadius: RADIUS.lg,
    padding: SPACING.lg,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalFieldLabel: {
    color: COLORS.text,
    marginBottom: 4,
    marginTop: SPACING.xs,
  },
  modalInput: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    height: 46,
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  modalSubmitBtn: {
    flexDirection: 'row',
    backgroundColor: COLORS.brand,
    borderRadius: RADIUS.md,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: SPACING.md,
    marginBottom: SPACING.lg,
  },
});
