import React from 'react';
import { Text as RNText, TextProps } from 'react-native';
import { useTheme } from '../../hooks/useTheme';
import { FONT } from '../../constants/theme';

type TypographyVariant = 'h1' | 'h2' | 'h3' | 'body' | 'caption' | 'small' | 'price';

interface Props extends TextProps {
  variant?: TypographyVariant;
  color?: string;
  align?: 'left' | 'center' | 'right';
  bold?: boolean;
}

export const Text: React.FC<Props> = ({
  variant = 'body',
  color,
  align = 'left',
  bold,
  style,
  children,
  ...props
}) => {
  const { typography } = useTheme();
  const base = typography[variant];

  return (
    <RNText
      style={[
        base,
        { textAlign: align, fontFamily: bold ? FONT.bold : base.fontFamily },
        color ? { color } : undefined,
        style,
      ]}
      {...props}
    >
      {children}
    </RNText>
  );
};
