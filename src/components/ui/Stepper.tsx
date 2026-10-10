/**
 * Stepper — step indicator for multi-step forms (Post Listing flow).
 * Shows step X of N with a segmented progress bar.
 */
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useTheme } from '../../hooks/useTheme';
import { SPACING, RADIUS } from '../../constants/theme';
import { Text } from './Typography';

interface Props {
  current: number;   // 1-based
  total: number;
}

export const Stepper: React.FC<Props> = ({ current, total }) => {
  const { colors } = useTheme();

  return (
    <View style={styles.container}>
      {/* Segmented bar */}
      <View style={styles.segments}>
        {Array.from({ length: total }).map((_, i) => (
          <View
            key={i}
            style={[
              styles.segment,
              {
                backgroundColor: i < current ? colors.accent : colors.hairline,
                flex: 1,
                marginHorizontal: 2,
              },
            ]}
          />
        ))}
      </View>

      <Text variant="small" color={colors.mutedText} style={styles.label}>
        Step {current} of {total}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: SPACING.xs,
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.sm,
  },
  segments: {
    flexDirection: 'row',
    height: 4,
  },
  segment: {
    borderRadius: RADIUS.full,
  },
  label: {
    textAlign: 'right',
  },
});
