import { useEffect, useState, useCallback } from 'react';
import { Appearance, ColorSchemeName } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLightColors, getDarkColors, ColorPalette, TYPOGRAPHY, SPACING, RADIUS, FONT } from '../constants/theme';

const STORAGE_KEY = '@nest_color_scheme';

export type ThemeMode = 'light' | 'dark' | 'system';

interface ThemeContext {
  colors: ColorPalette;
  mode: ThemeMode;
  isDark: boolean;
  setMode: (mode: ThemeMode) => Promise<void>;
  typography: typeof TYPOGRAPHY;
  spacing: typeof SPACING;
  radius: typeof RADIUS;
  font: typeof FONT;
}

function resolveScheme(mode: ThemeMode): NonNullable<ColorSchemeName> {
  if (mode === 'system') return Appearance.getColorScheme() ?? 'light';
  return mode;
}

export function useTheme(): ThemeContext {
  const [mode, setModeState] = useState<ThemeMode>('light');
  const [systemScheme, setSystemScheme] = useState<NonNullable<ColorSchemeName>>(
    Appearance.getColorScheme() ?? 'light'
  );

  // Load persisted preference
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((stored) => {
      if (stored === 'light' || stored === 'dark' || stored === 'system') {
        setModeState(stored);
      }
    });
  }, []);

  // Listen for system appearance changes (only matters when mode === 'system')
  useEffect(() => {
    const sub = Appearance.addChangeListener(({ colorScheme }) => {
      setSystemScheme(colorScheme);
    });
    return () => sub.remove();
  }, []);

  const setMode = useCallback(async (newMode: ThemeMode) => {
    setModeState(newMode);
    await AsyncStorage.setItem(STORAGE_KEY, newMode);
  }, []);

  const scheme = resolveScheme(mode) ?? 'light';
  const isDark = scheme === 'dark';
  const colors = isDark ? getDarkColors() : getLightColors();

  return {
    colors,
    mode,
    isDark,
    setMode,
    typography: TYPOGRAPHY,
    spacing: SPACING,
    radius: RADIUS,
    font: FONT,
  };
}
