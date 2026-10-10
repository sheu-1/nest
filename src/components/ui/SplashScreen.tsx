import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Easing } from 'react-native';
import NestLogo from './NestLogo';
import { Text } from './Typography';

export default function SplashScreen() {
  const containerOpacity = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.9)).current;
  const barTranslateX = useRef(new Animated.Value(-50)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(containerOpacity, {
        toValue: 1,
        duration: 400,
        easing: Easing.in(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.timing(logoScale, {
        toValue: 1.0,
        duration: 800,
        easing: Easing.out(Easing.back(1.2)),
        useNativeDriver: true,
      }),
    ]).start();

    // Loading bar pulse loop
    Animated.loop(
      Animated.sequence([
        Animated.timing(barTranslateX, {
          toValue: 50,
          duration: 1200,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(barTranslateX, {
          toValue: -50,
          duration: 1200,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.content, { opacity: containerOpacity }]}>
        <Animated.View style={{ transform: [{ scale: logoScale }], alignItems: 'center' }}>
          <NestLogo
            width={180}
            textColor="#FBF7EF"
            markColor="#FBF7EF"
            cutColor="#0B6B4F"
            layout="stacked"
            showText={true}
            centered
          />
        </Animated.View>
      </Animated.View>

      {/* Footer loading bar + tagline */}
      <View style={styles.footer}>
        <View style={styles.barTrack}>
          <Animated.View
            style={[
              styles.barFill,
              {
                transform: [{ translateX: barTranslateX }],
              },
            ]}
          />
        </View>
        <Text style={styles.tagline}>Homes, direct from landlords</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0B6B4F', // Solid brand green
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flex: 1,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  footer: {
    paddingBottom: 48,
    alignItems: 'center',
  },
  barTrack: {
    width: 44,
    height: 3,
    borderRadius: 2,
    backgroundColor: 'rgba(251, 247, 239, 0.25)',
    overflow: 'hidden',
    marginBottom: 14,
  },
  barFill: {
    width: 20,
    height: 3,
    borderRadius: 2,
    backgroundColor: '#FBF7EF',
  },
  tagline: {
    color: '#FBF7EF',
    fontSize: 13,
    fontWeight: '400',
    letterSpacing: 0.4,
    opacity: 0.85,
  },
});
