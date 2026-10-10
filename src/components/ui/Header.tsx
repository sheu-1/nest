/**
 * Header — sticky screen title bar with optional back button and right action.
 * Keeps all screen headers visually consistent.
 */
import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTheme } from '../../hooks/useTheme';
import { SPACING } from '../../constants/theme';
import { Text } from './Typography';

interface Props {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  onBack?: () => void;
  right?: React.ReactNode;
}

export const Header: React.FC<Props> = ({
  title,
  subtitle,
  showBack,
  onBack,
  right,
}) => {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const handleBack = onBack ?? (() => router.back());

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.background,
          borderBottomColor: colors.hairline,
          paddingTop: insets.top + SPACING.sm,
        },
      ]}
    >
      <View style={styles.row}>
        {/* Left: back button or spacer */}
        <View style={styles.side}>
          {showBack && (
            <TouchableOpacity
              onPress={handleBack}
              hitSlop={{ top: 8, right: 8, bottom: 8, left: 8 }}
              style={[styles.backBtn, { backgroundColor: colors.surfaceAlt }]}
            >
              <Ionicons name="arrow-back" size={20} color={colors.text} />
            </TouchableOpacity>
          )}
        </View>

        {/* Centre: title */}
        <View style={styles.centre}>
          <Text variant="h3" bold align="center" numberOfLines={1}>
            {title}
          </Text>
          {subtitle && (
            <Text variant="small" align="center" color={colors.mutedText}>
              {subtitle}
            </Text>
          )}
        </View>

        {/* Right: action slot */}
        <View style={[styles.side, styles.rightSide]}>
          {right}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderBottomWidth: 1,
    paddingBottom: SPACING.sm,
    paddingHorizontal: SPACING.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
  },
  side: {
    width: 44,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  rightSide: {
    alignItems: 'flex-end',
  },
  centre: {
    flex: 1,
    alignItems: 'center',
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
