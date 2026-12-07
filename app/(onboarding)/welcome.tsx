import React, { useState, useRef } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Svg, {
  Ellipse,
  Circle,
  Path,
  Rect,
  G,
} from 'react-native-svg';
import { Image } from 'expo-image';
import { Text } from '../../src/components/ui/Typography';
import { COLORS, SPACING, RADIUS } from '../../src/constants/theme';

const { width } = Dimensions.get('window');

// Illustration style inspired by Storyset (storyset.com) — Flat/Isometric Scene style
// Palette: Green #0B6B4F | Cream #FBF7EF | Tint #DCE9E2 | Ink #16231E | Muted #5B6B64

// ── SVG Illustration 1: Person with phone finding a home pin on a map ──
function ArtSearch() {
  return (
    <Image 
      source={require('../../assets/location-review-animate.svg')}
      style={{ width: 260, height: 260 }}
      contentFit="contain"
    />
  );
}

// ── SVG Illustration 2: Two people chatting via in-app messages ──
function ArtChat() {
  return (
    <Image 
      source={require('../../assets/chat-animate.svg.svg')}
      style={{ width: 260, height: 260 }}
      contentFit="contain"
    />
  );
}

// ── SVG Illustration 3: Landlord posting a property with verified badge ──
function ArtLandlord() {
  return (
    <Image 
      source={require('../../assets/house-animate.svg.svg')}
      style={{ width: 260, height: 260 }}
      contentFit="contain"
    />
  );
}

const ONBOARDING_SLIDES = [
  {
    id: '1',
    title: 'Find homes, zero agent fees',
    description: 'Browse authentic rentals posted directly by the owners.',
    Art: ArtSearch,
  },
  {
    id: '2',
    title: 'Chat directly',
    description: 'Message landlords directly in the app. No phone numbers needed.',
    Art: ArtChat,
  },
  {
    id: '3',
    title: 'List in minutes',
    description: 'Add photos and set rent to instantly reach verified renters.',
    Art: ArtLandlord,
  },
];

import { useAuth } from '../../src/context/AuthContext';

export default function WelcomeScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [activeIndex, setActiveIndex] = useState(0);
  const flatListRef = useRef<FlatList>(null);

  if (user) {
    return null;
  }

  const handleNext = () => {
    if (activeIndex < ONBOARDING_SLIDES.length - 1) {
      const nextIndex = activeIndex + 1;
      setActiveIndex(nextIndex);
      flatListRef.current?.scrollToIndex({ index: nextIndex, animated: true });
    } else {
      router.push('/(onboarding)/role-select');
    }
  };

  const handleSkip = () => {
    router.push('/(onboarding)/role-select');
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Top Header */}
      <View style={styles.topHeader}>
        <TouchableOpacity onPress={handleSkip}>
          <Text style={styles.skipText}>Skip</Text>
        </TouchableOpacity>
      </View>

      {/* Main Slide Carousel */}
      <FlatList
        ref={flatListRef}
        data={ONBOARDING_SLIDES}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => item.id}
        onScroll={(e) => {
          const offsetX = e.nativeEvent.contentOffset.x;
          const idx = Math.round(offsetX / width);
          if (idx !== activeIndex) {
            setActiveIndex(idx);
          }
        }}
        scrollEventThrottle={16}
        renderItem={({ item }) => {
          const ArtComponent = item.Art;
          return (
            <View style={styles.slide}>
              <View style={styles.artContainer}>
                <ArtComponent />
              </View>
              <View style={styles.textContainer}>
                <Text style={styles.title}>{item.title}</Text>
                <Text style={styles.description}>{item.description}</Text>
              </View>
            </View>
          );
        }}
      />

      {/* Footer Controls */}
      <View style={styles.footer}>
        {/* Page Indicator Dots */}
        <View style={styles.dotsRow}>
          {ONBOARDING_SLIDES.map((_, i) => (
            <View
              key={i}
              style={[
                styles.dot,
                i === activeIndex && styles.activeDot,
              ]}
            />
          ))}
        </View>

        {/* Action Button */}
        <TouchableOpacity style={styles.primaryButton} onPress={handleNext}>
          <Text style={styles.primaryButtonText}>
            {activeIndex === ONBOARDING_SLIDES.length - 1 ? 'Get started' : 'Next'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => router.push('/(auth)/sign-in')} style={{ marginTop: 12 }}>
          <Text style={styles.signInLink}>Already have an account? <Text style={{ color: '#0B6B4F', fontWeight: '600' }}>Sign in</Text></Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FBF7EF', // Cream background from master spec
  },
  topHeader: {
    height: 44,
    paddingHorizontal: 26,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  skipText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#5B6B64',
  },
  slide: {
    width: width,
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 26,
  },
  artContainer: {
    height: 280,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  textContainer: {
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: '600',
    fontFamily: 'Poppins',
    color: '#16231E',
    textAlign: 'center',
    marginBottom: 8,
    letterSpacing: -0.4,
  },
  description: {
    fontSize: 14,
    lineHeight: 22,
    color: '#5B6B64',
    textAlign: 'center',
    maxWidth: 280,
  },
  footer: {
    paddingHorizontal: 26,
    paddingBottom: 32,
    alignItems: 'center',
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 20,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#E6DFD0',
  },
  activeDot: {
    width: 20,
    backgroundColor: '#0B6B4F',
  },
  primaryButton: {
    width: '100%',
    height: 50,
    borderRadius: RADIUS.md,
    backgroundColor: '#0B6B4F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    color: '#FBF7EF',
    fontSize: 15,
    fontWeight: '600',
  },
  signInLink: {
    fontSize: 13,
    color: '#5B6B64',
  },
});
