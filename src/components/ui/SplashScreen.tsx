import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Easing, Dimensions } from 'react-native';
import Svg, { Path, Rect, G } from 'react-native-svg';
import { Text } from './Typography';

const { width } = Dimensions.get('window');

const BG_CREAM = '#F5F7F2';
const FOREST = '#11382B';
const AMBER = '#F6B93B';
const WINDOW_MUTED = '#476258';

function NestBrandMark() {
  return (
    <Svg width={92} height={74} viewBox="0 0 92 74" fill="none">
      {/* House roof */}
      <Path
        d="M17 37L46 13L75 37"
        stroke={FOREST}
        strokeWidth={6.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* House walls */}
      <Path
        d="M27 32V50C27 52.2 28.8 54 31 54H61C63.2 54 65 52.2 65 50V32"
        stroke={FOREST}
        strokeWidth={6.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Warm amber door / window */}
      <Rect x={40} y={37} width={12} height={15} rx={3} fill={AMBER} />
      {/* Golden nest cradle arc */}
      <Path
        d="M11 54C20 67.5 72 67.5 81 54"
        stroke={AMBER}
        strokeWidth={7.5}
        strokeLinecap="round"
      />
    </Svg>
  );
}

function CitySkyline() {
  return (
    <Svg
      width={width}
      height={128}
      viewBox="0 0 390 128"
      preserveAspectRatio="none"
    >
      {/* Solid ground strip */}
      <Rect x={0} y={108} width={390} height={22} fill={FOREST} />

      {/* Left cottage */}
      <G>
        <Path d="M34 110V72L58 53L82 72V110Z" fill={FOREST} />
        <Rect x={52} y={82} width={12} height={17} rx={2.5} fill={AMBER} />
      </G>

      {/* Mid-left apartment building */}
      <G>
        <Rect x={104} y={48} width={44} height={62} rx={1.5} fill={FOREST} />
        <Rect x={113} y={59} width={10} height={11} rx={2} fill={AMBER} />
        <Rect x={129} y={59} width={10} height={11} rx={2} fill={WINDOW_MUTED} />
        <Rect x={113} y={76} width={10} height={11} rx={2} fill={WINDOW_MUTED} />
        <Rect x={129} y={76} width={10} height={11} rx={2} fill={AMBER} />
      </G>

      {/* Center low house */}
      <Path d="M167 110V80L195 59L223 80V110Z" fill={FOREST} />

      {/* Tall apartment tower */}
      <G>
        <Rect x={262} y={12} width={14} height={18} rx={1} fill={FOREST} />
        <Rect x={235} y={24} width={65} height={86} rx={1.5} fill={FOREST} />
        <Rect x={246} y={40} width={11} height={12} rx={2} fill={WINDOW_MUTED} />
        <Rect x={278} y={40} width={11} height={12} rx={2} fill={AMBER} />
        <Rect x={246} y={62} width={11} height={12} rx={2} fill={AMBER} />
        <Rect x={278} y={62} width={11} height={12} rx={2} fill={WINDOW_MUTED} />
      </G>

      {/* Right cottage */}
      <G>
        <Path d="M316 110V69L343 49L370 69V110Z" fill={FOREST} />
        <Rect x={337} y={79} width={12} height={16} rx={2.5} fill={WINDOW_MUTED} />
      </G>
    </Svg>
  );
}

export default function SplashScreen() {
  const containerOpacity = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.92)).current;
  const barTranslateX = useRef(new Animated.Value(-45)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(containerOpacity, {
        toValue: 1,
        duration: 380,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.timing(logoScale, {
        toValue: 1,
        duration: 700,
        easing: Easing.out(Easing.back(1.15)),
        useNativeDriver: true,
      }),
    ]).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(barTranslateX, {
          toValue: 45,
          duration: 1100,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(barTranslateX, {
          toValue: -45,
          duration: 1100,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.centerContent, { opacity: containerOpacity }]}>
        <Animated.View style={{ transform: [{ scale: logoScale }], alignItems: 'center' }}>
          <NestBrandMark />
          <Text style={styles.wordmark}>nest</Text>
          <Text style={styles.subtitle}>
            Homes across Kenya, straight{'\n'}from the landlord.
          </Text>
        </Animated.View>

        <View style={styles.barTrack}>
          <Animated.View
            style={[
              styles.barFill,
              { transform: [{ translateX: barTranslateX }] },
            ]}
          />
        </View>
      </Animated.View>

      <View style={styles.bottomSection}>
        <CitySkyline />
        <View style={styles.footerBar}>
          <Text style={styles.footerText}>No agent fees · Chat directly in-app</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BG_CREAM,
    justifyContent: 'space-between',
  },
  centerContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingTop: 48,
  },
  wordmark: {
    fontSize: 44,
    lineHeight: 50,
    fontWeight: '800',
    color: FOREST,
    letterSpacing: -1.2,
    marginTop: 12,
  },
  subtitle: {
    fontSize: 16,
    lineHeight: 23,
    color: '#4F5E57',
    textAlign: 'center',
    marginTop: 12,
  },
  barTrack: {
    width: 120,
    height: 3.5,
    borderRadius: 2,
    backgroundColor: '#DCE2DA',
    overflow: 'hidden',
    marginTop: 40,
  },
  barFill: {
    width: 44,
    height: 3.5,
    borderRadius: 2,
    backgroundColor: FOREST,
  },
  bottomSection: {
    width: '100%',
  },
  footerBar: {
    backgroundColor: FOREST,
    paddingTop: 8,
    paddingBottom: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerText: {
    color: '#D9E5DF',
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
});
