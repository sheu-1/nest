import React, { useRef, useState, useEffect } from 'react';
import { 
  View, 
  StyleSheet, 
  Image, 
  TouchableOpacity, 
  Pressable,
  Animated,
  Dimensions,
  Linking,
  Share,
  FlatList,
  Alert,
} from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { Ionicons } from '@expo/vector-icons';
import { useVideoPlayer, VideoView } from 'expo-video';
import { Listing } from '../../types';
import { RADIUS, SPACING } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import { Text } from '../ui/Typography';
import { useAuth } from '../../context/AuthContext';
import { useRouter } from 'expo-router';
import { getOrCreateConversation } from '../../hooks/useMessages';

const formatPostedDate = (raw?: string) => {
  if (!raw) return 'Recently';
  const d = new Date(raw);
  if (isNaN(d.getTime())) return raw;
  const diffMs = Date.now() - d.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
};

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

const FeedVideoItem = ({
  uri,
  style,
  onPress,
  onLongPress,
}: {
  uri: string;
  style: any;
  onPress: () => void;
  onLongPress?: () => void;
}) => {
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
    <View style={style}>
      <Pressable style={{ width: '100%', height: '100%' }} onPress={onPress} onLongPress={onLongPress}>
        <VideoView
          style={{ width: '100%', height: '100%' }}
          player={player}
          nativeControls={false}
          contentFit="cover"
        />
      </Pressable>
      <View style={styles.videoPill} pointerEvents="none">
        <Ionicons name="videocam" size={12} color="#FFFFFF" />
        <Text variant="caption" bold style={{ color: '#FFFFFF', marginLeft: 4, fontSize: 11 }}>
          Video
        </Text>
      </View>
      <TouchableOpacity
        style={styles.soundToggleBtn}
        onPress={handleToggleSound}
        activeOpacity={0.8}
        hitSlop={10}
      >
        <Ionicons name={isMuted ? 'volume-mute' : 'volume-high'} size={17} color="#FFFFFF" />
      </TouchableOpacity>
    </View>
  );
};

export const formatFriendlyLocation = (locationStr: string) => {
  if (!locationStr) return "Nairobi";
  
  const coordRegex = /^-?\d+\.\d+,\s*-?\d+\.\d+$/;
  if (coordRegex.test(locationStr.trim())) {
    const [latStr, lngStr] = locationStr.split(',');
    const lat = parseFloat(latStr);
    const lng = parseFloat(lngStr);
    
    const suburbs = [
      { name: "Westlands, Nairobi", lat: -1.2682, lng: 36.8081 },
      { name: "Kilimani, Nairobi", lat: -1.2901, lng: 36.7829 },
      { name: "Kileleshwa, Nairobi", lat: -1.2789, lng: 36.7915 },
      { name: "Lavington, Nairobi", lat: -1.2882, lng: 36.7681 },
      { name: "Karen, Nairobi", lat: -1.3200, lng: 36.7024 },
      { name: "South B, Nairobi", lat: -1.3117, lng: 36.8374 },
      { name: "South C, Nairobi", lat: -1.3217, lng: 36.8274 },
      { name: "Lang'ata, Nairobi", lat: -1.3324, lng: 36.8024 },
      { name: "Runda, Nairobi", lat: -1.2182, lng: 36.8081 },
      { name: "Gigiri, Nairobi", lat: -1.2382, lng: 36.8281 },
      { name: "Syokimau, Nairobi", lat: -1.3482, lng: 36.9281 },
      { name: "Ngong Road, Nairobi", lat: -1.3000, lng: 36.7600 },
      { name: "Parklands, Nairobi", lat: -1.2612, lng: 36.8190 }
    ];
    
    let closest = suburbs[0];
    let minDist = Infinity;
    for (const sub of suburbs) {
      const dist = Math.pow(sub.lat - lat, 2) + Math.pow(sub.lng - lng, 2);
      if (dist < minDist) {
        minDist = dist;
        closest = sub;
      }
    }
    return closest.name;
  }
  return locationStr;
};

interface Props {
  listing: Listing;
  onPress: (listing: Listing) => void;
  onToggleSave?: (id: string) => void;
  onLongPress?: (listing: Listing) => void;
}

export const ListingCard: React.FC<Props> = ({ listing, onPress, onToggleSave, onLongPress }) => {
  const { colors } = useTheme();
  const { user } = useAuth();
  const router = useRouter();
  const [showMap, setShowMap] = useState(false);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const handleImageScroll = (event: any) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(offsetX / width);
    setActiveImageIndex(index);
  };

  useEffect(() => {
    if (listing.status === 'Available' || !listing.status) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.05, duration: 800, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 800, useNativeDriver: true })
        ])
      ).start();
    } else {
      pulseAnim.setValue(1);
    }
  }, [listing.status]);

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.99,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      friction: 4,
      tension: 50,
      useNativeDriver: true,
    }).start();
  };

  const handleOpenMaps = () => {
    let destination = '';
    if (listing.latitude != null && listing.longitude != null) {
      destination = `${listing.latitude},${listing.longitude}`;
    } else {
      const location = listing.location;
      const coordRegex = /^-?\d+\.\d+,\s*-?\d+\.\d+$/;
      if (coordRegex.test(location.trim())) {
        destination = location.trim();
      } else {
        destination = encodeURIComponent(location + ', Nairobi, Kenya');
      }
    }
    const url = `https://www.google.com/maps/dir/?api=1&destination=${destination}&travelmode=driving`;
    Linking.openURL(url).catch(() => {});
  };

  const handleMessagePress = async () => {
    if (!user) {
      Alert.alert(
        'Sign In to Message',
        'Sign in or create a free account to message this property owner directly in the app.',
        [
          { text: 'View Listing', onPress: () => onPress(listing) },
          { text: 'Sign In', onPress: () => router.push('/(auth)/sign-in') },
          { text: 'Cancel', style: 'cancel' },
        ]
      );
      return;
    }
    const landlordId = listing.landlord?.id || listing.landlordId;
    if (!landlordId || landlordId === user.id) return;
    const conversationId = await getOrCreateConversation({
      listingId: listing.id,
      tenantId: user.id,
      landlordId,
      listingTitle: listing.title,
      listingImage: listing.images?.[0] || null,
    });
    if (conversationId) {
      router.push(`/chat/${conversationId}?name=${encodeURIComponent((listing.landlord as any)?.name || 'Owner')}&listing=${encodeURIComponent(listing.title)}`);
    }
  };

  const handleShare = async () => {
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

  const mapCoords = {
    latitude: listing.latitude != null ? Number(listing.latitude) : (-1.2921 + (listing.id.length % 10) / 1000),
    longitude: listing.longitude != null ? Number(listing.longitude) : (36.8219 + (listing.id.length % 8) / 1000),
  };

  return (
    <Animated.View 
      style={[
        styles.container,
        {
          backgroundColor: colors.surface,
          borderBottomColor: colors.hairline,
          transform: [{ scale: scaleAnim }],
        }
      ]}
    >
      {/* 1. Instagram Post Header */}
      <View style={[styles.postHeader, { backgroundColor: colors.surface }]}>
        <View style={styles.headerLeft}>
          <Image source={{ uri: listing.landlord.avatar }} style={[styles.avatar, { borderColor: colors.accent }]} />
          <View>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text variant="body" bold style={{ color: colors.text, fontSize: 14 }}>
                {listing.landlord.name}
              </Text>
            </View>
            <TouchableOpacity onPress={() => setShowMap(!showMap)}>
              <Text variant="small" style={{ color: colors.accent, marginTop: 1, fontSize: 12 }}>
                📍 {formatFriendlyLocation(listing.location)}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* 2. Edge-to-Edge Media Post Container */}
      <View style={[styles.imageContainer, { backgroundColor: colors.hairline }]}>
        {showMap ? (
          <MapView
            provider={PROVIDER_GOOGLE}
            style={styles.image}
            initialRegion={{
              ...mapCoords,
              latitudeDelta: 0.008,
              longitudeDelta: 0.008,
            }}
            scrollEnabled={false}
            zoomEnabled={false}
          >
            <Marker coordinate={mapCoords} pinColor={colors.accent} />
          </MapView>
        ) : (
          <FlatList
            data={listing.images?.length ? listing.images : ['https://via.placeholder.com/400x300?text=No+Image']}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            keyExtractor={(item, index) => index.toString()}
            onScroll={handleImageScroll}
            scrollEventThrottle={16}
            renderItem={({ item }) =>
              isVideoUri(item) ? (
                <FeedVideoItem
                  uri={item}
                  style={{ width, height: width * 1.15 }}
                  onPress={() => onPress(listing)}
                  onLongPress={() => onLongPress?.(listing)}
                />
              ) : (
                <TouchableOpacity
                  activeOpacity={0.9}
                  onPress={() => onPress(listing)}
                  onLongPress={() => onLongPress?.(listing)}
                  onPressIn={handlePressIn}
                  onPressOut={handlePressOut}
                >
                  <Image
                    source={{ uri: item }}
                    style={{ width, height: width * 1.15 }}
                  />
                </TouchableOpacity>
              )
            }
          />
        )}
        {listing.images && listing.images.length > 1 && !showMap && (
          <View style={styles.multiMediaIcon}>
            <Ionicons name="images" size={14} color="#FFFFFF" />
            <Text variant="caption" bold style={{color: '#fff', marginLeft: 4}}>{activeImageIndex + 1}/{listing.images.length}</Text>
          </View>
        )}
      </View>

      {/* 3. Action Buttons Bar */}
      <View style={styles.actionBar}>
        <View style={styles.actionLeft}>
          <TouchableOpacity 
            style={styles.actionIcon}
            onPress={() => onToggleSave?.(listing.id)}
          >
            <Ionicons 
              name={listing.isSaved ? "heart" : "heart-outline"} 
              size={26} 
              color={listing.isSaved ? colors.saved : colors.text} 
            />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionIcon}
            onPress={handleMessagePress}
          >
            <Ionicons name="chatbubble-ellipses" size={24} color={colors.brand} />
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.actionIcon}
            onPress={handleOpenMaps}
          >
            <Ionicons 
              name="map-outline" 
              size={26} 
              color={colors.text} 
            />
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.actionIcon}
            onPress={handleShare}
          >
            <Ionicons name="share-outline" size={26} color={colors.text} />
          </TouchableOpacity>
        </View>
        <Animated.View style={[styles.statusBadgesGroup, { transform: [{ scale: pulseAnim }] }]}>
          {listing.listing_purpose === 'offplan' && (
            <Text
              variant="small"
              bold
              style={[
                styles.statusBadge,
                { backgroundColor: '#FEF3C7', color: '#B45309', borderWidth: 1, borderColor: '#F59E0B' }
              ]}
            >
              Upcoming
            </Text>
          )}
          {(listing.listing_purpose !== 'offplan' || (listing.available === true && listing.status === 'Available')) && (
            <Text
              variant="small"
              bold
              style={[
                styles.statusBadge,
                listing.status === 'Available' || !listing.status
                  ? { backgroundColor: colors.successLight, color: colors.success }
                  : { backgroundColor: colors.errorLight, color: colors.error }
              ]}
            >
              {listing.status || 'Available'}
            </Text>
          )}
        </Animated.View>
      </View>

      {/* 4. Instagram Caption & Insights */}
      <View style={styles.captionSection}>
        {/* Price display */}
        <Text variant="body" bold style={{ color: colors.text, fontSize: 15 }}>
          {listing.listing_purpose === 'offplan'
            ? `From KSh ${listing.price.toLocaleString()}`
            : `KSh ${listing.price.toLocaleString()}${listing.listing_purpose === 'sale' ? '' : ' / month'}`}
        </Text>

        {/* Title and description */}
        <View style={{ marginTop: SPACING.xs }}>
          <Text variant="body" style={{ lineHeight: 20, fontSize: 14, color: colors.text }}>
            <Text bold style={{ color: colors.text }}>{listing.title} </Text>
            <Text style={{ color: colors.mutedText }}>
              {listing.description.length > 120 
                ? `${listing.description.substring(0, 120)}...` 
                : listing.description || 'Tap to view full property details.'}
            </Text>
          </Text>
        </View>

        {/* Beds/Baths specs display */}
        <TouchableOpacity onPress={() => onPress(listing)} style={{ marginTop: 6 }}>
          <Text variant="small" style={{ color: colors.mutedText, fontSize: 13, fontWeight: '500' }}>
            View specs details: {listing.beds} beds • {listing.baths} baths • {listing.sqft} sqft
          </Text>
        </TouchableOpacity>

        {/* Posted time */}
        <Text variant="small" style={{ color: colors.mutedText, fontSize: 10, textTransform: 'uppercase', marginTop: 6, letterSpacing: 0.3 }}>
          {formatPostedDate(listing.postedAt)}
        </Text>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 0,
    marginBottom: 0,
    borderBottomWidth: 1,
    width: '100%',
  },
  postHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    marginRight: SPACING.sm,
    borderWidth: 1,
  },
  imageContainer: {
    width: '100%',
    height: width * 1.15, // Taller portrait ratio
  },
  image: {
    width: '100%',
    height: '100%',
  },
  actionBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.sm,
    paddingBottom: 4,
  },
  actionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  actionIcon: {
    padding: 4,
  },
  statusBadgesGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 6,
    flexShrink: 1,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    fontSize: 12,
    overflow: 'hidden',
  },
  videoPill: {
    position: 'absolute',
    bottom: 14,
    left: 14,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.65)',
    borderRadius: RADIUS.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  soundToggleBtn: {
    position: 'absolute',
    bottom: 14,
    right: 14,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(0,0,0,0.65)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  captionSection: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.lg,
    paddingTop: 4,
  },
  multiMediaIcon: {
    position: 'absolute',
    top: 16,
    right: 16,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: RADIUS.full,
    paddingHorizontal: 10,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
  },
});

