/**
 * Pill / Chip — small removable or selectable tag.
 * Used for filter chips on the Browse screen and amenity pills.
 */
import React from 'react';
import { TouchableOpacity, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../hooks/useTheme';
import { RADIUS, SPACING } from '../../constants/theme';
import { Text } from './Typography';

interface Props {
  label: string;
  active?: boolean;
  removable?: boolean;
  onPress?: () => void;
  onRemove?: () => void;
}

export const Pill: React.FC<Props> = ({ label, active, removable, onPress, onRemove }) => {
  const { colors } = useTheme();

  const bg     = active ? colors.accent      : colors.surface;
  const border = active ? colors.accent      : colors.hairline;
  const text   = active ? colors.white       : colors.text;

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.7}
      style={[styles.pill, { backgroundColor: bg, borderColor: border }]}
    >
      <Text variant="small" bold color={text} style={styles.label}>
        {label}
      </Text>
      {removable && (
        <TouchableOpacity
          onPress={onRemove}
          hitSlop={{ top: 8, right: 8, bottom: 8, left: 4 }}
          style={styles.remove}
        >
          <Ionicons name="close" size={12} color={text} />
        </TouchableOpacity>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.sm,
    height: 32,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  label: {
    fontSize: 13,
  },
  remove: {
    marginLeft: 4,
  },
});
