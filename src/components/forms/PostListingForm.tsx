import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Image,
  Alert,
  FlatList,
  Modal,
  ActivityIndicator,
  Dimensions,
} from 'react-native';

const SCREEN = Dimensions.get('window');
const MAPS_API_KEY = process.env.EXPO_PUBLIC_GOOGLE_PLACES_API_KEY ?? process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY ?? '';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { COLORS, RADIUS, SPACING } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import { Text } from '../ui/Typography';
import { Button } from '../ui/Button';
import { useVideoPlayer, VideoView } from 'expo-video';

export const isVideoUri = (uri: string) => {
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

interface Props {
  onClose: () => void;
  onSubmit: (data: any) => void;
  initialData?: any;
}

const FALLBACK_KENYA_PLACES: { description: string; placeId: string; lat: number; lng: number }[] = [
  { description: 'Westlands, Nairobi', placeId: 'ke-westlands', lat: -1.2682, lng: 36.8081 },
  { description: 'Kilimani, Nairobi', placeId: 'ke-kilimani', lat: -1.2901, lng: 36.7829 },
  { description: 'Kileleshwa, Nairobi', placeId: 'ke-kileleshwa', lat: -1.2789, lng: 36.7915 },
  { description: 'Lavington, Nairobi', placeId: 'ke-lavington', lat: -1.2882, lng: 36.7681 },
  { description: 'Karen, Nairobi', placeId: 'ke-karen', lat: -1.3200, lng: 36.7024 },
  { description: 'Parklands, Nairobi', placeId: 'ke-parklands', lat: -1.2612, lng: 36.8190 },
  { description: 'Upper Hill, Nairobi', placeId: 'ke-upperhill', lat: -1.2986, lng: 36.8167 },
  { description: 'Ngara, Nairobi', placeId: 'ke-ngara', lat: -1.2756, lng: 36.8260 },
  { description: 'South B, Nairobi', placeId: 'ke-southb', lat: -1.3117, lng: 36.8374 },
  { description: 'South C, Nairobi', placeId: 'ke-southc', lat: -1.3217, lng: 36.8274 },
  { description: "Lang'ata, Nairobi", placeId: 'ke-langata', lat: -1.3324, lng: 36.8024 },
  { description: 'Runda, Nairobi', placeId: 'ke-runda', lat: -1.2182, lng: 36.8081 },
  { description: 'Gigiri, Nairobi', placeId: 'ke-gigiri', lat: -1.2382, lng: 36.8281 },
  { description: 'Muthaiga, Nairobi', placeId: 'ke-muthaiga', lat: -1.2530, lng: 36.8350 },
  { description: 'Kitisuru, Nairobi', placeId: 'ke-kitisuru', lat: -1.2340, lng: 36.7740 },
  { description: 'Ngong Road, Nairobi', placeId: 'ke-ngongrd', lat: -1.3000, lng: 36.7600 },
  { description: 'Kasarani, Nairobi', placeId: 'ke-kasarani', lat: -1.2219, lng: 36.8965 },
  { description: 'Roysambu, Nairobi', placeId: 'ke-roysambu', lat: -1.2185, lng: 36.8856 },
  { description: 'Donholm, Nairobi', placeId: 'ke-donholm', lat: -1.2960, lng: 36.8897 },
  { description: 'Embakasi, Nairobi', placeId: 'ke-embakasi', lat: -1.3236, lng: 36.9128 },
  { description: 'Syokimau, Machakos', placeId: 'ke-syokimau', lat: -1.3482, lng: 36.9281 },
  { description: 'Ruaka, Kiambu', placeId: 'ke-ruaka', lat: -1.2090, lng: 36.7830 },
  { description: 'Kikuyu, Kiambu', placeId: 'ke-kikuyu', lat: -1.2463, lng: 36.6634 },
  { description: 'Thika, Kiambu', placeId: 'ke-thika', lat: -1.0332, lng: 37.0693 },
  { description: 'Nyali, Mombasa', placeId: 'ke-nyali', lat: -4.0273, lng: 39.7082 },
  { description: 'Bamburi, Mombasa', placeId: 'ke-bamburi', lat: -3.9873, lng: 39.7230 },
  { description: 'Milimani, Kisumu', placeId: 'ke-kisumu', lat: -0.1022, lng: 34.7617 },
  { description: 'Milimani, Nakuru', placeId: 'ke-nakuru', lat: -0.2833, lng: 36.0667 },
];

export const PostListingForm: React.FC<Props> = ({ onClose, onSubmit, initialData }) => {
  const { colors } = useTheme();
  const [step, setStep] = useState(1);

  const [formData, setFormData] = useState({
    title: '',
    location: '',
    price: '',
    type: 'Apartment',
    beds: '',
    baths: '',
    phone: '+254',
    description: '',
    amenities: [] as string[],
    images: [] as string[],
    category: '',
    listing_purpose: 'rent' as 'rent' | 'sale' | 'offplan',
    completion_date: '',
    developer_name: '',
    units_total: '',
    units_available: '',
    coords: {
      latitude: -1.2921,
      longitude: 36.8219,
    }
  });

  const [customAmenity, setCustomAmenity] = useState('');
  const [placesStatusHint, setPlacesStatusHint] = useState<string | null>(null);
  const [isLocatingGps, setIsLocatingGps] = useState(false);
  const mapPickerRef = useRef<MapView>(null);

  const handleAddCustomAmenity = () => {
    if (customAmenity.trim() && !formData.amenities.includes(customAmenity.trim())) {
      toggleAmenity(customAmenity.trim());
      setCustomAmenity('');
    }
  };

  useEffect(() => {
    setStep(1);
    if (initialData) {
      const coords = initialData.latitude != null && initialData.longitude != null
        ? { latitude: Number(initialData.latitude), longitude: Number(initialData.longitude) }
        : { latitude: -1.2921, longitude: 36.8219 };
      setFormData({
        title: initialData.title || '',
        location: initialData.location || '',
        price: initialData.price?.toString() || '',
        type: initialData.property_type || initialData.type || 'Apartment',
        beds: initialData.beds?.toString() || '',
        baths: initialData.baths?.toString() || '',
        phone: initialData.phone || '+254',
        description: initialData.description || '',
        amenities: initialData.amenities || [],
        images: initialData.images || [],
        category: initialData.category || '',
        listing_purpose: initialData.listing_purpose || 'rent',
        completion_date: initialData.completion_date || initialData.completionDate || '',
        developer_name: initialData.developer_name || initialData.developerName || '',
        units_total: initialData.units_total?.toString() || initialData.unitsTotal?.toString() || '',
        units_available: initialData.units_available?.toString() || initialData.unitsAvailable?.toString() || '',
        coords,
      });
      setTimeout(() => {
        mapPickerRef.current?.animateToRegion({ ...coords, latitudeDelta: 0.015, longitudeDelta: 0.015 }, 400);
      }, 200);
    } else {
      setFormData({
        title: '',
        location: '',
        price: '',
        type: 'Apartment',
        beds: '',
        baths: '',
        phone: '+254',
        description: '',
        amenities: [],
        images: [],
        category: '',
        listing_purpose: 'rent',
        completion_date: '',
        developer_name: '',
        units_total: '',
        units_available: '',
        coords: { latitude: -1.2921, longitude: 36.8219 },
      });
    }
  }, [initialData]);

  const [showTypeDropdown, setShowTypeDropdown] = useState(false);
  const [suggestions, setSuggestions] = useState<{ description: string; placeId: string; lat?: number; lng?: number }[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isFetchingSuggestions, setIsFetchingSuggestions] = useState(false);
  const [isMapExpanded, setIsMapExpanded] = useState(false);
  const [isReverseGeocoding, setIsReverseGeocoding] = useState(false);
  const autocompleteTimer = useRef<any>(null);

  const [activePreviewIndex, setActivePreviewIndex] = useState(0);
  const onViewableItemsChanged = useRef(({ viewableItems }: any) => {
    if (viewableItems.length > 0) {
      setActivePreviewIndex(viewableItems[0].index || 0);
    }
  }).current;
  const viewabilityConfig = useRef({ viewAreaCoveragePercentThreshold: 50 }).current;

  // ── Google Places Autocomplete (with local Kenya fallback) ─────
  const applyLocalFallbackSuggestions = (text: string) => {
    const q = text.trim().toLowerCase();
    const matches = FALLBACK_KENYA_PLACES.filter(p => p.description.toLowerCase().includes(q)).slice(0, 6);
    setSuggestions(matches);
    setShowSuggestions(matches.length > 0);
  };

  const fetchPlaceSuggestions = async (text: string) => {
    if (text.trim().length < 2) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }
    if (!MAPS_API_KEY) {
      applyLocalFallbackSuggestions(text);
      return;
    }
    setIsFetchingSuggestions(true);
    try {
      const url = `https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${encodeURIComponent(text)}&key=${MAPS_API_KEY}&components=country:ke&language=en`;
      const res = await fetch(url);
      const json = await res.json();
      if (json.status === 'OK' && Array.isArray(json.predictions)) {
        setPlacesStatusHint(null);
        setSuggestions(json.predictions.map((p: any) => ({ description: p.description, placeId: p.place_id })));
        setShowSuggestions(true);
      } else if (json.status === 'ZERO_RESULTS') {
        setPlacesStatusHint(null);
        applyLocalFallbackSuggestions(text);
      } else {
        console.warn('Google Places status:', json.status, json.error_message);
        setPlacesStatusHint('Using offline Kenya areas — or tap the map below to pin exact location.');
        applyLocalFallbackSuggestions(text);
      }
    } catch (e) {
      console.warn('Autocomplete fetch error:', e);
      setPlacesStatusHint('Using offline Kenya areas — or tap the map below to pin exact location.');
      applyLocalFallbackSuggestions(text);
    } finally {
      setIsFetchingSuggestions(false);
    }
  };

  // ── Fetch place coords from placeId ──────────────────────────
  const fetchPlaceCoords = async (placeId: string): Promise<{ lat: number; lng: number } | null> => {
    try {
      const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&fields=geometry&key=${MAPS_API_KEY}`;
      const res = await fetch(url);
      const json = await res.json();
      const loc = json.result?.geometry?.location;
      if (loc) return { lat: loc.lat, lng: loc.lng };
      if (json.status && json.status !== 'OK') {
        console.warn('Place details status:', json.status, json.error_message);
      }
    } catch (e) {
      console.warn('Place details error:', e);
    }
    return null;
  };

  // ── Seamless Reverse Geocoding (Google -> Device -> Nominatim -> Kenya Fallback) ──
  const getNearestFallbackPlace = (lat: number, lng: number): string => {
    let closest = FALLBACK_KENYA_PLACES[0];
    let minDist = Infinity;
    for (const p of FALLBACK_KENYA_PLACES) {
      const dist = Math.pow(p.lat - lat, 2) + Math.pow(p.lng - lng, 2);
      if (dist < minDist) {
        minDist = dist;
        closest = p;
      }
    }
    return closest.description;
  };

  const getReverseGeocode = async (lat: number, lng: number): Promise<string> => {
    if (MAPS_API_KEY) {
      try {
        const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${MAPS_API_KEY}&language=en`;
        const res = await fetch(url);
        const json = await res.json();
        if (json.status === 'OK' && json.results && json.results.length > 0) {
          return json.results[0].formatted_address;
        }
      } catch (e) {
        console.warn('Google reverse geocode error:', e);
      }
    }
    // Try native device geocoder without prompting unnecessarily
    try {
      const res = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng });
      if (res && res.length > 0) {
        const loc = res[0];
        const parts = [
          loc.street || loc.name,
          loc.district || loc.subregion || loc.city || loc.region,
        ].filter(Boolean);
        const uniqueParts = Array.from(new Set(parts));
        if (uniqueParts.length > 0) return uniqueParts.join(', ');
      }
    } catch (e) {
      console.warn('Expo reverse geocode error:', e);
    }
    // Free OpenStreetMap Nominatim fallback (works without Google billing)
    try {
      const nomUrl = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=16&addressdetails=1`;
      const res = await fetch(nomUrl, {
        headers: { 'User-Agent': 'NestKenyaApp/1.0', Accept: 'application/json' },
      });
      if (res.ok) {
        const data = await res.json();
        const a = data?.address;
        if (a) {
          const area = a.neighbourhood || a.suburb || a.road || a.residential || a.town || a.village;
          const city = a.city || a.county || a.state_district || a.state;
          const label = Array.from(new Set([area, city].filter(Boolean))).join(', ');
          if (label) return label;
        }
        if (data?.display_name) {
          return String(data.display_name).split(',').slice(0, 3).map((s: string) => s.trim()).join(', ');
        }
      }
    } catch (e) {
      console.warn('Nominatim reverse geocode error:', e);
    }
    return getNearestFallbackPlace(lat, lng);
  };

  const handleLocationChange = (text: string) => {
    handleInputChange('location', text);
    if (autocompleteTimer.current) clearTimeout(autocompleteTimer.current);
    if (text.trim().length > 1) {
      autocompleteTimer.current = setTimeout(() => fetchPlaceSuggestions(text), 350);
    } else {
      setSuggestions([]);
      setShowSuggestions(false);
    }
  };

  const handleSelectSuggestion = async (item: { description: string; placeId: string; lat?: number; lng?: number }) => {
    handleInputChange('location', item.description);
    setShowSuggestions(false);
    setSuggestions([]);
    const coords = item.lat != null && item.lng != null
      ? { lat: item.lat, lng: item.lng }
      : await fetchPlaceCoords(item.placeId);
    if (coords) {
      const nextCoords = { latitude: coords.lat, longitude: coords.lng };
      setFormData(prev => ({
        ...prev,
        location: item.description,
        coords: nextCoords,
      }));
      mapPickerRef.current?.animateToRegion({ ...nextCoords, latitudeDelta: 0.012, longitudeDelta: 0.012 }, 500);
    }
  };

  const handleMapTap = async (e: any) => {
    const { latitude, longitude } = e.nativeEvent.coordinate;
    setShowSuggestions(false);
    setSuggestions([]);
    setIsReverseGeocoding(true);
    const previousLocation = formData.location;
    setFormData(prev => ({
      ...prev,
      coords: { latitude, longitude },
      location: 'Locating…',
    }));
    mapPickerRef.current?.animateToRegion({ latitude, longitude, latitudeDelta: 0.012, longitudeDelta: 0.012 }, 350);
    const name = await getReverseGeocode(latitude, longitude);
    setFormData(prev => ({
      ...prev,
      coords: { latitude, longitude },
      location: name || previousLocation,
    }));
    setIsReverseGeocoding(false);
  };

  const handleUseCurrentLocation = async () => {
    setShowSuggestions(false);
    setSuggestions([]);
    setIsLocatingGps(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Required', 'Allow location access to pin your current position.');
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const { latitude, longitude } = pos.coords;
      mapPickerRef.current?.animateToRegion({ latitude, longitude, latitudeDelta: 0.01, longitudeDelta: 0.01 }, 500);
      setIsReverseGeocoding(true);
      const name = await getReverseGeocode(latitude, longitude);
      setFormData(prev => ({
        ...prev,
        coords: { latitude, longitude },
        location: name || prev.location,
      }));
    } catch {
      Alert.alert('Location Error', 'Could not fetch current GPS location.');
    } finally {
      setIsLocatingGps(false);
      setIsReverseGeocoding(false);
    }
  };

  const validateStep = (targetStep: number): boolean => {
    if (targetStep === 1) {
      if (formData.title.trim().length < 3) {
        Alert.alert('Missing Title', 'Please enter a descriptive property title (at least 3 characters).');
        return false;
      }
      if (formData.location.trim().length < 2 || formData.location === 'Locating…') {
        Alert.alert('Missing Location', 'Please search for a location or tap the map to pin your property.');
        return false;
      }
      const parsedPrice = Number(formData.price);
      if (!formData.price.trim() || isNaN(parsedPrice) || parsedPrice <= 0) {
        Alert.alert('Invalid Price', 'Please enter a valid price greater than 0.');
        return false;
      }
    }
    if (targetStep === 2) {
      const digits = formData.phone.replace(/\D/g, '');
      if (digits.length < 9) {
        Alert.alert('Valid Phone Required', 'Please enter a valid contact phone number (e.g. +254712345678).');
        return false;
      }
      if (formData.description.trim().length < 10) {
        Alert.alert('Description Needed', 'Please add a short description (at least 10 characters) for tenants.');
        return false;
      }
      if (formData.images.length === 0) {
        Alert.alert('Photos Required', 'Please upload at least 1 photo or video of your property.');
        return false;
      }
    }
    return true;
  };

  const nextStep = () => {
    if (!validateStep(step)) return;
    setStep(s => Math.min(s + 1, 3));
  };
  const prevStep = () => setStep(s => Math.max(s - 1, 1));

  const handleInputChange = (key: string, value: any) => {
    setFormData(prev => ({ ...prev, [key]: value }));
  };

  // handleMapTap is defined above near handleSelectSuggestion

  const toggleAmenity = (amenity: string) => {
    setFormData(prev => {
      const amenities = prev.amenities.includes(amenity)
        ? prev.amenities.filter(a => a !== amenity)
        : [...prev.amenities, amenity];
      return { ...prev, amenities };
    });
  };

  const pickImages = async () => {
    if (formData.images.length >= 10) {
      Alert.alert('Limit Reached', 'You can upload up to 10 items.');
      return;
    }

    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Denied', 'We need access to your gallery to upload media.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images', 'videos'],
      allowsMultipleSelection: true,
      selectionLimit: 10 - formData.images.length,
      videoMaxDuration: 60,
      quality: 0.7,
    });

    if (!result.canceled) {
      const newMedia = result.assets.map(asset => {
        if (asset.type === 'video' && asset.duration && asset.duration > 60 * 1000) {
          Alert.alert(
            'Video Too Long',
            `"${asset.fileName || 'Selected video'}" exceeds the 1-minute limit. Please choose a shorter video.`
          );
          return null;
        }
        return asset.uri;
      }).filter(Boolean) as string[];

      setFormData(prev => ({
        ...prev,
        images: [...prev.images, ...newMedia].slice(0, 10)
      }));
    }
  };

  const removeImage = (index: number) => {
    setFormData(prev => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index)
    }));
  };

  const moveImage = (index: number, direction: 'left' | 'right') => {
    if ((direction === 'left' && index === 0) || (direction === 'right' && index === formData.images.length - 1)) return;
    setFormData(prev => {
      const newImages = [...prev.images];
      const swapIndex = direction === 'left' ? index - 1 : index + 1;
      [newImages[index], newImages[swapIndex]] = [newImages[swapIndex], newImages[index]];
      return { ...prev, images: newImages };
    });
  };

  const renderProgress = () => (
    <View style={styles.progressContainer}>
      {[1, 2, 3].map((s) => (
        <View key={s} style={styles.progressStep}>
          <View
            style={[
              styles.progressCircle,
              step >= s && styles.progressCircleActive,
              step > s && styles.progressCircleCompleted
            ]}
          >
            {step > s ? (
              <Ionicons name="checkmark" size={14} color={COLORS.white} />
            ) : (
              <Text
                variant="small"
                bold
                style={{
                  color: step >= s ? COLORS.white : 'rgba(255, 255, 255, 0.4)',
                  fontSize: 12
                }}
              >
                {s}
              </Text>
            )}
          </View>
          {s < 3 && (
            <View
              style={[
                styles.progressLine,
                step > s && styles.progressLineActive
              ]}
            />
          )}
        </View>
      ))}
    </View>
  );

  const renderFormButtons = () => (
    <View style={styles.formButtonsRow}>
      {step > 1 && (
        <TouchableOpacity
          style={styles.backBtnMinimal}
          onPress={prevStep}
        >
          <Ionicons name="arrow-back" size={20} color={COLORS.text} style={{ marginRight: 6 }} />
          <Text variant="body" bold>Back</Text>
        </TouchableOpacity>
      )}
      <TouchableOpacity
        style={styles.continueBtnMinimal}
        onPress={step === 3 ? () => { if (validateStep(1) && validateStep(2)) onSubmit(formData); } : nextStep}
      >
        <Text variant="body" bold color={COLORS.white}>
          {step === 3 ? (initialData ? "🚀 Update Listing" : "🚀 Post Listing") : "Continue"}
        </Text>
        {step < 3 && <Ionicons name="arrow-forward" size={20} color={COLORS.white} style={{ marginLeft: 6 }} />}
      </TouchableOpacity>
    </View>
  );

  const renderStep1 = () => (
    <View style={styles.formCard}>
      <Text variant="h2" style={{ marginBottom: SPACING.md, color: COLORS.brand }}>Basic Information</Text>

      <InputLabel label="Property Title" />
      <TextInput
        style={styles.input}
        placeholder="e.g. Modern Sunset Apartment"
        placeholderTextColor="#999"
        value={formData.title}
        onChangeText={(v) => handleInputChange('title', v)}
      />

      <InputLabel label="Location" />
      <View style={{ zIndex: 999 }}>
        <View style={styles.locationInputRow}>
          <Ionicons name="search-outline" size={16} color={COLORS.secondaryText} style={{ marginLeft: 12 }} />
          <TextInput
            style={styles.locationInput}
            placeholder="Search any location…"
            placeholderTextColor="#999"
            value={formData.location}
            onChangeText={handleLocationChange}
          />
          {isFetchingSuggestions && (
            <ActivityIndicator size="small" color={COLORS.brand} style={{ marginRight: 12 }} />
          )}
        </View>
        {showSuggestions && suggestions.length > 0 && (
          <View style={styles.suggestionsContainer}>
            {suggestions.map((item, idx) => (
              <TouchableOpacity
                key={idx}
                style={styles.suggestionRow}
                onPress={() => handleSelectSuggestion(item)}
              >
                <Ionicons name="location-outline" size={16} color={COLORS.brand} style={{ marginRight: 8 }} />
                <Text style={{ fontSize: 13, color: COLORS.secondaryText, flex: 1 }} numberOfLines={2}>{item.description}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
        {placesStatusHint && (
          <Text variant="small" color={COLORS.warning} style={{ marginTop: 4 }}>
            {placesStatusHint}
          </Text>
        )}
      </View>

      {/* ── Inline Map Picker ── */}
      <View style={[styles.mapPickerContainer, { height: isMapExpanded ? 420 : 200 }]}>
        <MapView
          ref={mapPickerRef}
          provider={PROVIDER_GOOGLE}
          style={styles.mapPicker}
          initialRegion={{
            latitude: formData.coords.latitude,
            longitude: formData.coords.longitude,
            latitudeDelta: 0.015,
            longitudeDelta: 0.015,
          }}
          onPress={handleMapTap}
        >
          <Marker
            coordinate={formData.coords}
            pinColor={COLORS.brand}
            draggable
            onDragEnd={handleMapTap}
          />
        </MapView>

        {/* GPS locate button */}
        <TouchableOpacity
          style={[styles.mapExpandBtn, { right: 112 }]}
          onPress={handleUseCurrentLocation}
          disabled={isLocatingGps}
        >
          {isLocatingGps ? (
            <ActivityIndicator size="small" color={COLORS.white} />
          ) : (
            <Ionicons name="locate" size={16} color={COLORS.white} />
          )}
          <Text style={{ color: COLORS.white, fontSize: 11, marginLeft: 4, fontWeight: '600' }}>
            GPS
          </Text>
        </TouchableOpacity>

        {/* Expand / Collapse button */}
        <TouchableOpacity
          style={styles.mapExpandBtn}
          onPress={() => setIsMapExpanded(v => !v)}
        >
          <Ionicons name={isMapExpanded ? 'contract-outline' : 'expand-outline'} size={18} color={COLORS.white} />
          <Text style={{ color: COLORS.white, fontSize: 11, marginLeft: 4, fontWeight: '600' }}>
            {isMapExpanded ? 'Collapse' : 'Expand Map'}
          </Text>
        </TouchableOpacity>

        {/* Reverse geocoding spinner */}
        {isReverseGeocoding && (
          <View style={styles.mapGeocodingOverlay}>
            <ActivityIndicator size="small" color={COLORS.brand} />
            <Text style={{ color: COLORS.white, fontSize: 12, marginLeft: 8 }}>Detecting location…</Text>
          </View>
        )}

        <View style={styles.mapPickerOverlay}>
          <Ionicons name="locate-outline" size={14} color={COLORS.brand} style={{ marginRight: 4 }} />
          <Text variant="small" color={COLORS.brand} bold>Tap the map to pin a location</Text>
        </View>
      </View>

      <View style={{ marginTop: SPACING.md }}>
        <InputLabel label="Listing Purpose" />
        <View style={{ flexDirection: 'row', gap: 6 }}>
          <TouchableOpacity 
            style={[styles.input, { flex: 1, paddingHorizontal: 4, justifyContent: 'center', backgroundColor: formData.listing_purpose === 'rent' ? COLORS.brand : COLORS.background }]}
            onPress={() => handleInputChange('listing_purpose', 'rent')}
          >
            <Text bold color={formData.listing_purpose === 'rent' ? COLORS.white : COLORS.text} style={{ textAlign: 'center', fontSize: 13 }}>For Rent</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.input, { flex: 1, paddingHorizontal: 4, justifyContent: 'center', backgroundColor: formData.listing_purpose === 'sale' ? COLORS.brand : COLORS.background }]}
            onPress={() => handleInputChange('listing_purpose', 'sale')}
          >
            <Text bold color={formData.listing_purpose === 'sale' ? COLORS.white : COLORS.text} style={{ textAlign: 'center', fontSize: 13 }}>For Sale</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.input, { flex: 1.5, paddingHorizontal: 4, justifyContent: 'center', backgroundColor: formData.listing_purpose === 'offplan' ? '#D97706' : COLORS.background }]}
            onPress={() => handleInputChange('listing_purpose', 'offplan')}
          >
            <Text bold color={formData.listing_purpose === 'offplan' ? COLORS.white : COLORS.text} style={{ textAlign: 'center', fontSize: 12 }}>Upcoming</Text>
          </TouchableOpacity>
        </View>
      </View>

      {formData.listing_purpose === 'offplan' && (
        <View style={{ marginTop: SPACING.md, backgroundColor: '#FFFBEB', padding: SPACING.md, borderRadius: RADIUS.md, borderWidth: 1, borderColor: '#FCD34D' }}>
          <Text variant="small" bold color="#92400E" style={{ marginBottom: SPACING.sm }}>
            Upcoming Property Details
          </Text>
          <View style={styles.row}>
            <View style={{ flex: 1, marginRight: SPACING.sm }}>
              <InputLabel label="Developer / Company Name" />
              <TextInput
                style={[styles.input, { backgroundColor: COLORS.card }]}
                placeholder="e.g. Apex Heights Ltd"
                placeholderTextColor="#999"
                value={formData.developer_name}
                onChangeText={(v) => handleInputChange('developer_name', v)}
              />
            </View>
            <View style={{ flex: 1 }}>
              <InputLabel label="Expected Completion" />
              <TextInput
                style={[styles.input, { backgroundColor: COLORS.card }]}
                placeholder="e.g. Q4 2026 / Dec 2026"
                placeholderTextColor="#999"
                value={formData.completion_date}
                onChangeText={(v) => handleInputChange('completion_date', v)}
              />
            </View>
          </View>
          <View style={[styles.row, { marginTop: SPACING.sm }]}>
            <View style={{ flex: 1, marginRight: SPACING.sm }}>
              <InputLabel label="Total Units" />
              <TextInput
                style={[styles.input, { backgroundColor: COLORS.card }]}
                placeholder="e.g. 60"
                placeholderTextColor="#999"
                keyboardType="numeric"
                value={formData.units_total}
                onChangeText={(v) => handleInputChange('units_total', v)}
              />
            </View>
            <View style={{ flex: 1 }}>
              <InputLabel label="Available Units" />
              <TextInput
                style={[styles.input, { backgroundColor: COLORS.card }]}
                placeholder="e.g. 15"
                placeholderTextColor="#999"
                keyboardType="numeric"
                value={formData.units_available}
                onChangeText={(v) => handleInputChange('units_available', v)}
              />
            </View>
          </View>
        </View>
      )}

      <View style={[styles.row, { zIndex: 100, marginTop: SPACING.md }]}>
        <View style={{ flex: 1, marginRight: SPACING.md }}>
          <InputLabel label={formData.listing_purpose === 'sale' ? "Sale Price (KSh)" : formData.listing_purpose === 'offplan' ? "Starting Price / From (KSh)" : "Rent (KSh / month)"} />
          <TextInput
            style={styles.input}
            placeholder="e.g. 85000"
            placeholderTextColor="#999"
            keyboardType="numeric"
            value={formData.price}
            onChangeText={(v) => handleInputChange('price', v)}
          />
        </View>
        <View style={{ flex: 1 }}>
          <InputLabel label="Property Type" />
          <TouchableOpacity
            style={[styles.input, { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }]}
            onPress={() => setShowTypeDropdown(!showTypeDropdown)}
          >
            <Text style={{ color: COLORS.text }}>{formData.type}</Text>
            <Ionicons name={showTypeDropdown ? "chevron-up" : "chevron-down"} size={18} color={COLORS.brand} />
          </TouchableOpacity>

          {showTypeDropdown && (
            <View style={styles.dropdownContainer}>
              {['Apartment', 'House', 'Studio', 'Villa', 'Bedsitter'].map((type) => (
                <TouchableOpacity
                  key={type}
                  style={styles.dropdownItem}
                  onPress={() => {
                    handleInputChange('type', type);
                    setShowTypeDropdown(false);
                  }}
                >
                  <Text style={{
                    color: formData.type === type ? COLORS.brand : COLORS.text,
                    fontWeight: formData.type === type ? 'bold' : 'normal',
                    fontSize: 14
                  }}>
                    {type}
                  </Text>
                  {formData.type === type && (
                    <Ionicons name="checkmark" size={16} color={COLORS.brand} />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>
      </View>

      {formData.type === 'Apartment' && (
        <View style={{ marginTop: SPACING.md }}>
          <InputLabel label="Apartment Category" />
          <View style={styles.amenitiesContainer}>
            {['Studio', '1 Bedroom', '2 Bedroom', '3 Bedroom', 'Penthouse'].map((cat) => (
              <TouchableOpacity
                key={cat}
                style={[
                  styles.amenityChip,
                  formData.category === cat && styles.amenityChipActive
                ]}
                onPress={() => handleInputChange('category', cat)}
              >
                <Text
                  variant="small"
                  bold
                  color={formData.category === cat ? COLORS.brand : COLORS.secondaryText}
                >
                  {cat}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      {renderFormButtons()}
    </View>
  );

  const renderStep2 = () => (
    <View style={styles.formCard}>
      <Text variant="h2" style={{ marginBottom: SPACING.md, color: COLORS.brand }}>Property Details</Text>

      <View style={styles.row}>
        <View style={{ flex: 1, marginRight: SPACING.md }}>
          <InputLabel label="Bedrooms" />
          <TextInput
            style={styles.input}
            placeholder="0"
            placeholderTextColor="#999"
            keyboardType="numeric"
            value={formData.beds}
            onChangeText={(v) => handleInputChange('beds', v)}
          />
        </View>
        <View style={{ flex: 1 }}>
          <InputLabel label="Bathrooms" />
          <TextInput
            style={styles.input}
            placeholder="0"
            placeholderTextColor="#999"
            keyboardType="numeric"
            value={formData.baths}
            onChangeText={(v) => handleInputChange('baths', v)}
          />
        </View>
      </View>

      <InputLabel label="Contact Phone Number" />
      <TextInput
        style={styles.input}
        placeholder="e.g. +254712345678"
        placeholderTextColor="#999"
        keyboardType="phone-pad"
        value={formData.phone}
        onChangeText={(v) => handleInputChange('phone', v)}
      />

      <InputLabel label="Description" />
      <TextInput
        style={[styles.input, styles.textArea]}
        placeholder="Describe your property details..."
        placeholderTextColor="#999"
        multiline
        numberOfLines={4}
        value={formData.description}
        onChangeText={(v) => handleInputChange('description', v)}
      />

      <InputLabel label="Images & Videos (Max 10, Videos max 1m)" />
      <View style={styles.imageGrid}>
        {formData.images.map((uri, index) => {
          const isVideo = isVideoUri(uri);
          return (
            <View key={index} style={styles.imageWrapper}>
              <Image source={{ uri }} style={styles.thumbnail} />
              {isVideo && (
                <View style={styles.videoBadgeOverlay}>
                  <Ionicons name="play-circle" size={24} color={COLORS.white} />
                </View>
              )}
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', position: 'absolute', bottom: -20, left: 0, right: 0 }}>
                <TouchableOpacity onPress={() => moveImage(index, 'left')} disabled={index === 0} style={{ opacity: index === 0 ? 0.3 : 1 }}>
                  <Ionicons name="arrow-back-circle" size={20} color={COLORS.brand} />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => moveImage(index, 'right')} disabled={index === formData.images.length - 1} style={{ opacity: index === formData.images.length - 1 ? 0.3 : 1 }}>
                  <Ionicons name="arrow-forward-circle" size={20} color={COLORS.brand} />
                </TouchableOpacity>
              </View>
              <TouchableOpacity
                style={styles.removeImageBtn}
                onPress={() => removeImage(index)}
              >
                <Ionicons name="close-circle" size={20} color={COLORS.brand} />
              </TouchableOpacity>
            </View>
          );
        })}
        {formData.images.length < 10 && (
          <TouchableOpacity style={styles.uploadBtn} onPress={pickImages}>
            <Ionicons name="camera-outline" size={32} color={COLORS.secondaryText} />
            <Text variant="caption" color={COLORS.secondaryText}>
              {formData.images.length}/10
            </Text>
          </TouchableOpacity>
        )}
      </View>

      <InputLabel label="Amenities" />
      <View style={styles.amenitiesContainer}>
        {Array.from(new Set(['WiFi', 'Parking', 'Gym', 'Pool', 'Security', 'Water 24/7', 'Generator', 'Garden', 'Furnished', ...formData.amenities])).map((amenity) => (
          <TouchableOpacity
            key={amenity}
            style={[
              styles.amenityChip,
              formData.amenities.includes(amenity) && styles.amenityChipActive
            ]}
            onPress={() => toggleAmenity(amenity)}
          >
            <Text
              variant="small"
              bold
              color={formData.amenities.includes(amenity) ? COLORS.brand : COLORS.secondaryText}
            >
              {amenity}
            </Text>
            {!['WiFi', 'Parking', 'Gym', 'Pool', 'Security', 'Water 24/7', 'Generator', 'Garden', 'Furnished'].includes(amenity) && formData.amenities.includes(amenity) && (
               <Ionicons name="close" size={14} color={COLORS.brand} style={{ marginLeft: 4 }} />
            )}
          </TouchableOpacity>
        ))}
      </View>
      <View style={{ flexDirection: 'row', marginTop: SPACING.sm, gap: SPACING.sm }}>
        <TextInput
          style={[styles.input, { flex: 1 }]}
          placeholder="Add custom amenity..."
          placeholderTextColor="#999"
          value={customAmenity}
          onChangeText={setCustomAmenity}
          onSubmitEditing={handleAddCustomAmenity}
        />
        <TouchableOpacity style={{ backgroundColor: COLORS.brand, justifyContent: 'center', paddingHorizontal: SPACING.md, borderRadius: RADIUS.lg }} onPress={handleAddCustomAmenity}>
          <Text bold color={COLORS.white}>Add</Text>
        </TouchableOpacity>
      </View>
      {renderFormButtons()}
    </View>
  );

  const renderStep3 = () => (
    <View style={styles.formCard}>
      <Text variant="h2" style={{ marginBottom: SPACING.md, color: COLORS.brand }}>Preview Listing</Text>

      <View style={styles.previewCard}>
        {formData.images.length > 0 ? (
          <View>
            <FlatList
              data={formData.images}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onViewableItemsChanged={onViewableItemsChanged}
              viewabilityConfig={viewabilityConfig}
              keyExtractor={(_, index) => index.toString()}
              renderItem={({ item }) => {
                const isVideo = isVideoUri(item);
                if (isVideo) {
                  return <VideoItem uri={item} style={styles.previewImage} />;
                }
                return <Image source={{ uri: item }} style={styles.previewImage} />;
              }}
              style={{ height: 200 }}
            />
            {formData.images.length > 1 && (
              <View style={styles.paginationContainer}>
                {formData.images.map((_, index) => (
                  <View
                    key={index}
                    style={[
                      styles.paginationDot,
                      index === activePreviewIndex && styles.paginationDotActive
                    ]}
                  />
                ))}
              </View>
            )}
          </View>
        ) : (
          <View style={styles.previewImagePlaceholder}>
            <Ionicons name="image-outline" size={48} color={COLORS.border} />
            <Text color={COLORS.secondaryText}>No image uploaded</Text>
          </View>
        )}
        <View style={{ padding: SPACING.md }}>
          <Text variant="h3">{formData.title || 'Property Title'}</Text>
          <Text color={COLORS.secondaryText}>{formData.location || 'Location'}</Text>
          <Text variant="h2" color={COLORS.brand} style={{ marginTop: SPACING.sm }}>
            KSh {Number(formData.price).toLocaleString() || '0'}
          </Text>
        </View>
      </View>

      <View style={styles.infoSection}>
        <Text variant="body" bold style={{ color: COLORS.brand }}>Ready to post?</Text>
        <Text variant="caption" style={{ marginTop: SPACING.xs, color: COLORS.secondaryText }}>
          Your listing will be visible to all tenants instantly. You can edit or remove it later from your profile.
        </Text>
      </View>
      {renderFormButtons()}
    </View>
  );

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{ flex: 1 }}
    >
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {renderProgress()}
        {step === 1 && renderStep1()}
        {step === 2 && renderStep2()}
        {step === 3 && renderStep3()}
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const InputLabel = ({ label }: { label: string }) => (
  <Text variant="small" bold style={{ marginBottom: SPACING.xs, marginTop: SPACING.md }}>
    {label}
  </Text>
);

const styles = StyleSheet.create({
  progressContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    marginBottom: SPACING.md,
    backgroundColor: 'transparent',
    alignSelf: 'center',
  },
  progressStep: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  progressCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  progressCircleActive: {
    backgroundColor: COLORS.brand,
    borderColor: COLORS.brand,
  },
  progressCircleCompleted: {
    backgroundColor: 'rgba(46, 125, 50, 0.2)',
    borderColor: '#4CAF50',
  },
  progressLine: {
    width: 60,
    height: 2,
    backgroundColor: COLORS.border,
    marginHorizontal: SPACING.xs,
  },
  progressLineActive: {
    backgroundColor: COLORS.brand,
  },
  content: {
    flex: 1,
    paddingHorizontal: SPACING.sm, // Shrinked padding to maximize card width on screen!
    paddingVertical: SPACING.md,
    backgroundColor: 'transparent',
  },
  formCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    shadowColor: COLORS.brand,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.03,
    shadowRadius: 20,
    elevation: 2,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.xl,
  },
  stepContainer: {
    flex: 1,
  },
  input: {
    height: 48,
    borderRadius: RADIUS.lg,
    paddingHorizontal: SPACING.md,
    backgroundColor: COLORS.background,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    color: COLORS.text,
    borderWidth: 1,
    borderColor: COLORS.border,
    fontSize: 14,
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
    paddingTop: SPACING.sm,
  },
  row: {
    flexDirection: 'row',
  },
  locationInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 48,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  locationInput: {
    flex: 1,
    height: '100%',
    paddingHorizontal: SPACING.sm,
    color: COLORS.text,
    fontSize: 14,
  },
  mapPickerContainer: {
    marginTop: SPACING.sm,
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
    position: 'relative',
  },
  mapPicker: {
    flex: 1,
  },
  mapExpandBtn: {
    position: 'absolute',
    top: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(24,14,9,0.85)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.brand,
  },
  mapGeocodingOverlay: {
    position: 'absolute',
    top: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(24,14,9,0.85)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
  },
  mapPickerOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(24, 14, 9, 0.85)',
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  imageGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginTop: SPACING.xs,
  },
  imageWrapper: {
    position: 'relative',
    marginBottom: 24,
  },
  thumbnail: {
    width: 80,
    height: 80,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.background,
  },
  removeImageBtn: {
    position: 'absolute',
    top: -6,
    right: -6,
    backgroundColor: COLORS.card,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  videoBadgeOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadBtn: {
    width: 80,
    height: 80,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.background,
  },
  amenitiesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  amenityChip: {
    paddingHorizontal: SPACING.md,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  amenityChipActive: {
    borderColor: COLORS.brand,
    backgroundColor: 'rgba(255, 111, 0, 0.15)',
  },
  previewCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    marginBottom: SPACING.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  previewImage: {
    width: SCREEN.width - SPACING.lg * 2 - SPACING.sm * 2,
    height: 200,
  },
  previewImagePlaceholder: {
    height: 200,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  infoSection: {
    backgroundColor: 'rgba(0,102,255,0.05)',
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: 'rgba(0,102,255,0.1)',
    marginBottom: SPACING.xl,
  },
  paginationContainer: {
    position: 'absolute',
    bottom: SPACING.sm,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  paginationDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
    marginHorizontal: 3,
  },
  paginationDotActive: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.white,
  },
  formButtonsRow: {
    flexDirection: 'row',
    marginTop: SPACING.xl,
    marginBottom: SPACING.xxl,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: SPACING.md,
  },
  backBtnMinimal: {
    flex: 1,
    height: 48,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  continueBtnMinimal: {
    flex: 2,
    height: 48,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.brand,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.brand,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
  suggestionsContainer: {
    position: 'absolute',
    top: 50,
    left: 0,
    right: 0,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    maxHeight: 180,
    zIndex: 9999,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 5,
  },
  suggestionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  dropdownContainer: {
    position: 'absolute',
    top: 52,
    left: 0,
    right: 0,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    zIndex: 9999,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 5,
  },
  dropdownItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
});
