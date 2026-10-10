import React from 'react';
import {
  TouchableOpacity,
  TouchableOpacityProps,
  StyleSheet,
  ActivityIndicator,
  View,
} from 'react-native';
import { useTheme } from '../../hooks/useTheme';
import { RADIUS, SPACING } from '../../constants/theme';
import { Text } from './Typography';

interface Props extends TouchableOpacityProps {
  label: string;
  variant?: 'primary' | 'secondary' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  icon?: React.ReactNode;
}

export const Button: React.FC<Props> = ({
  label,
  variant = 'primary',
  size = 'md',
  loading,
  icon,
  style,
  disabled,
  ...props
}) => {
  const { colors } = useTheme();

  const bgColor = () => {
    if (disabled) return colors.hairline;
    switch (variant) {
      case 'secondary': return colors.surfaceAlt;
      case 'ghost':     return 'transparent';
      default:          return colors.accent;
    }
  };

  const borderColor = () => {
    switch (variant) {
      case 'ghost': return colors.accent;
      default:      return 'transparent';
    }
  };

  const labelColor = () => {
    if (disabled) return colors.mutedText;
    switch (variant) {
      case 'secondary': return colors.text;
      case 'ghost':     return colors.accent;
      default:          return colors.white;
    }
  };

  const heights: Record<string, number> = { sm: 36, md: 48, lg: 56 };
  const pxs: Record<string, number>     = { sm: SPACING.md, md: SPACING.lg, lg: SPACING.xl };

  return (
    <TouchableOpacity
      activeOpacity={0.75}
      disabled={disabled || loading}
      style={[
        styles.base,
        {
          backgroundColor: bgColor(),
          borderColor: borderColor(),
          borderWidth: variant === 'ghost' ? 1 : 0,
          height: heights[size],
          paddingHorizontal: pxs[size],
        },
        style,
      ]}
      {...props}
    >
      {loading ? (
        <ActivityIndicator color={labelColor()} />
      ) : (
        <View style={styles.content}>
          {icon && <View style={styles.iconGap}>{icon}</View>}
          <Text
            variant={size === 'sm' ? 'small' : 'body'}
            bold
            color={labelColor()}
          >
            {label}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  base: {
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconGap: {
    marginRight: SPACING.sm,
  },
});
