import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { useTheme } from '../../hooks/useTheme';
import { RADIUS, SPACING } from '../../constants/theme';
import { Text } from './Typography';

interface Props {
  label: string;
  variant?: 'primary' | 'success' | 'warning' | 'error' | 'neutral' | 'info';
  style?: ViewStyle;
}

export const Badge: React.FC<Props> = ({ label, variant = 'primary', style }) => {
  const { colors } = useTheme();

  const getColors = () => {
    switch (variant) {
      case 'success': return { bg: colors.successLight, border: colors.successBorder, text: colors.success };
      case 'error':   return { bg: colors.errorLight,   border: colors.errorBorder,   text: colors.error };
      case 'warning': return { bg: colors.warningLight, border: colors.warningBorder, text: colors.warning };
      case 'neutral': return { bg: 'transparent',       border: colors.hairline,      text: colors.mutedText };
      case 'info':
      default:        return { bg: colors.accentLight,  border: colors.accentBorder,  text: colors.accent };
    }
  };

  const c = getColors();

  return (
    <View style={[styles.badge, { backgroundColor: c.bg, borderColor: c.border }, style]}>
      <Text variant="small" bold color={c.text}>{label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
});
