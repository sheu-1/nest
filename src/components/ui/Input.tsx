/**
 * Input — single-line and multi-line themed text input with label,
 * optional left/right icons, and error message support.
 */
import React, { useState } from 'react';
import {
  View,
  TextInput,
  TextInputProps,
  StyleSheet,
  TouchableOpacity,
  ViewStyle,
} from 'react-native';
import { useTheme } from '../../hooks/useTheme';
import { RADIUS, SPACING, FONT } from '../../constants/theme';
import { Text } from './Typography';

interface Props extends TextInputProps {
  label?: string;
  error?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  onRightIconPress?: () => void;
  containerStyle?: ViewStyle;
  multiline?: boolean;
}

export const Input: React.FC<Props> = ({
  label,
  error,
  leftIcon,
  rightIcon,
  onRightIconPress,
  containerStyle,
  style,
  multiline,
  ...props
}) => {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);

  const borderColor = error
    ? colors.error
    : focused
    ? colors.accent
    : colors.hairline;

  return (
    <View style={containerStyle}>
      {label && (
        <Text variant="caption" bold color={colors.text} style={styles.label}>
          {label}
        </Text>
      )}

      <View
        style={[
          styles.row,
          {
            borderColor,
            backgroundColor: colors.surface,
            minHeight: multiline ? 96 : 52,
            alignItems: multiline ? 'flex-start' : 'center',
          },
        ]}
      >
        {leftIcon && <View style={styles.leftIcon}>{leftIcon}</View>}

        <TextInput
          style={[
            styles.input,
            {
              color: colors.text,
              fontFamily: FONT.regular,
              paddingTop: multiline ? SPACING.sm : 0,
            },
            style,
          ]}
          placeholderTextColor={colors.mutedText}
          multiline={multiline}
          textAlignVertical={multiline ? 'top' : 'center'}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          {...props}
        />

        {rightIcon && (
          <TouchableOpacity
            onPress={onRightIconPress}
            style={styles.rightIcon}
            hitSlop={{ top: 10, right: 10, bottom: 10, left: 10 }}
          >
            {rightIcon}
          </TouchableOpacity>
        )}
      </View>

      {error && (
        <Text variant="small" color={colors.error} style={styles.errorText}>
          {error}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  label: {
    marginBottom: SPACING.xs,
  },
  row: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
  },
  input: {
    flex: 1,
    fontSize: 16,
    paddingVertical: SPACING.sm,
  },
  leftIcon: {
    marginRight: SPACING.sm,
    justifyContent: 'center',
  },
  rightIcon: {
    marginLeft: SPACING.sm,
    justifyContent: 'center',
  },
  errorText: {
    marginTop: SPACING.xs,
  },
});
