import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, ViewStyle, DimensionValue } from 'react-native';
import { useTheme } from '../../hooks/useTheme';
import { RADIUS, SPACING } from '../../constants/theme';

// ─── Generic shimmer block ─────────────────────────────────────────────────

interface ShimmerProps {
  width?: DimensionValue;
  height?: DimensionValue;
  borderRadius?: number;
  style?: ViewStyle;
}

export const Skeleton: React.FC<ShimmerProps> = ({
  width = '100%',
  height = 20,
  borderRadius = RADIUS.sm,
  style,
}) => {
  const { colors } = useTheme();
  const opacity = useRef(new Animated.Value(0.35)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.85, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.35, duration: 700, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  return (
    <Animated.View
      style={[{ width, height, borderRadius, backgroundColor: colors.hairline, opacity }, style]}
    />
  );
};

// Alias for backward compat
export const LoadingSkeleton = Skeleton;

// ─── Card skeleton — matches the Instagram-feed ListingCard shape ──────────

export const ListingCardSkeleton: React.FC = () => {
  const { colors } = useTheme();
  const opacity = useRef(new Animated.Value(0.35)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.85, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.35, duration: 700, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  return (
    <Animated.View style={[{ opacity, backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.hairline }]}>
      {/* Header row */}
      <View style={{ flexDirection: 'row', alignItems: 'center', padding: SPACING.md, gap: SPACING.sm }}>
        <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: colors.hairline }} />
        <View style={{ gap: 6 }}>
          <View style={{ width: 120, height: 13, borderRadius: RADIUS.sm, backgroundColor: colors.hairline }} />
          <View style={{ width: 80,  height: 11, borderRadius: RADIUS.sm, backgroundColor: colors.hairline }} />
        </View>
      </View>
      {/* Image */}
      <View style={{ width: '100%', aspectRatio: 1 / 1.15, backgroundColor: colors.hairline }} />
      {/* Caption */}
      <View style={{ padding: SPACING.md, gap: SPACING.sm }}>
        <View style={{ width: '40%', height: 18, borderRadius: RADIUS.sm, backgroundColor: colors.hairline }} />
        <View style={{ width: '80%', height: 13, borderRadius: RADIUS.sm, backgroundColor: colors.hairline }} />
        <View style={{ width: '55%', height: 11, borderRadius: RADIUS.sm, backgroundColor: colors.hairline }} />
      </View>
    </Animated.View>
  );
};

// ─── Row skeleton — matches the Dashboard ListingRow shape ─────────────────

export const ListingRowSkeleton: React.FC = () => {
  const { colors } = useTheme();
  const opacity = useRef(new Animated.Value(0.35)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.85, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.35, duration: 700, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  return (
    <Animated.View style={[styles.rowCard, { opacity, backgroundColor: colors.surface, borderColor: colors.hairline }]}>
      <View style={styles.rowTop}>
        <View style={{ flex: 1, gap: 8, marginRight: SPACING.sm }}>
          <View style={[styles.bar, { width: '70%', height: 14, backgroundColor: colors.hairline }]} />
          <View style={[styles.bar, { width: '45%', height: 11, backgroundColor: colors.hairline }]} />
          <View style={[styles.bar, { width: '35%', height: 13, backgroundColor: colors.hairline }]} />
        </View>
        <View style={{ width: 72, height: 24, borderRadius: RADIUS.full, backgroundColor: colors.hairline }} />
      </View>
      <View style={[styles.divider, { backgroundColor: colors.hairline }]} />
      <View style={styles.rowActions}>
        {[100, 60, 72].map((w, i) => (
          <View key={i} style={{ width: w, height: 30, borderRadius: RADIUS.sm, backgroundColor: colors.hairline }} />
        ))}
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  rowCard: {
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
  },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  bar:    { borderRadius: RADIUS.sm },
  divider: { height: 1, marginVertical: SPACING.sm },
  rowActions: { flexDirection: 'row', gap: SPACING.sm },
});
