import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '../../hooks/useTheme';
import { RADIUS, SPACING } from '../../constants/theme';
import { Text } from './Typography';

export type VerificationStatusType = 'unverified' | 'pending' | 'verified' | 'rejected';

interface Props {
  status: VerificationStatusType;
  size?: 'sm' | 'md';
}

export const VerificationBadge: React.FC<Props> = ({ status, size = 'md' }) => {
  const { colors } = useTheme();
  const isSmall = size === 'sm';

  const statusConfig = {
    unverified: {
      label: 'Not Verified',
      icon: 'shield-outline' as const,
      bg: colors.surfaceAlt,
      color: colors.mutedText,
      border: colors.hairline,
    },
    pending: {
      label: 'Under Review',
      icon: 'time-outline' as const,
      bg: colors.warningLight,
      color: colors.warning,
      border: colors.warningBorder,
    },
    verified: {
      label: 'ID Verified',
      icon: 'checkmark-circle' as const,
      bg: '#E8F4FD',
      color: '#1877F2',
      border: '#B3D9F8',
    },
    rejected: {
      label: 'Rejected',
      icon: 'close-circle-outline' as const,
      bg: colors.errorLight,
      color: colors.error,
      border: colors.errorBorder,
    },
  };

  const config = statusConfig[status] ?? statusConfig.unverified;

  return (
    <View style={[
      styles.badge,
      {
        backgroundColor: config.bg,
        borderColor: config.border,
        paddingHorizontal: isSmall ? SPACING.sm : SPACING.md,
        paddingVertical: isSmall ? 3 : 6,
      }
    ]}>
      {status === 'verified' ? (
        <VerifiedCheckmark size={isSmall ? 13 : 15} />
      ) : (
        <Ionicons name={config.icon} size={isSmall ? 12 : 14} color={config.color} />
      )}
      <Text variant="small" bold color={config.color} style={{ fontSize: isSmall ? 11 : 12 }}>
        {config.label}
      </Text>
    </View>
  );
};

// ── Inline verified checkmark for next to landlord names (like LinkedIn/FB) ──
interface CheckmarkProps {
  size?: number;
  color?: string;
}

export const VerifiedCheckmark: React.FC<CheckmarkProps> = ({ size = 16, color = '#1877F2' }) => {
  return (
    <View style={{ marginLeft: 4, width: size, height: size, justifyContent: 'center', alignItems: 'center' }}>
      <Svg width={size} height={size} viewBox="0 0 24 24">
        {/* Scalloped badge background */}
        <Path 
          d="M22.5 12.5c0-1.58-.875-2.95-2.148-3.6.154-.435.238-.905.238-1.4 0-2.21-1.79-4-4-4-.495 0-.965.084-1.4.238C14.55 2.475 13.18 1.6 11.6 1.6s-2.95.875-3.6 2.148c-.435-.154-.905-.238-1.4-.238-2.21 0-4 1.79-4 4 0 .495.084.965.238 1.4C1.575 9.55.7 10.92.7 12.5s.875 2.95 2.148 3.6c-.154.435-.238.905-.238 1.4 0 2.21 1.79 4 4 4 .495 0 .965-.084 1.4-.238 1.05 1.273 2.42 2.148 4 2.148s2.95-.875 3.6-2.148c.435.154.905.238 1.4.238 2.21 0 4-1.79 4-4 0-.495-.084-.965-.238-1.4 1.273-.65 2.148-2.02 2.148-3.6z" 
          fill={color} 
        />
        {/* Checkmark path */}
        <Path 
          d="M9.8 16.3l-3.9-3.9 1.4-1.4 2.5 2.5 6.7-6.7 1.4 1.4-8.1 8.1z" 
          fill="#FFFFFF" 
        />
      </Svg>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
});
