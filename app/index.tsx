import React from 'react';
import { View } from 'react-native';
import { useTheme } from '../src/hooks/useTheme';

export default function IndexScreen() {
  const { colors } = useTheme();
  return <View style={{ flex: 1, backgroundColor: colors.background }} />;
}
