import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { Appearance } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  getLightColors,
  getDarkColors,
  ColorPalette,
  getTypography,
  SPACING,
  RADIUS,
  FONT,
  updateActiveColors,
} from '../constants/theme';

const STORAGE_KEY = '@nest_color_scheme';

export type ThemeMode = 'light' | 'dark' | 'system';

export interface ThemeContextValue {
  colors: ColorPalette;
  mode: ThemeMode;
  isDark: boolean;
  setMode: (mode: ThemeMode) => Promise<void>;
  typography: ReturnType<typeof getTypography>;
  spacing: typeof SPACING;
  radius: typeof RADIUS;
  font: typeof FONT;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mode, setModeState] = useState<ThemeMode>('light');
  const [systemScheme, setSystemScheme] = useState<'light' | 'dark'>(() => {
    const scheme = Appearance.getColorScheme();
    return scheme === 'dark' ? 'dark' : 'light';
  });

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((stored) => {
      if (stored === 'light' || stored === 'dark' || stored === 'system') {
        setModeState(stored as ThemeMode);
      }
    });
  }, []);

  useEffect(() => {
    const sub = Appearance.addChangeListener(({ colorScheme }) => {
      if (colorScheme === 'light' || colorScheme === 'dark') {
        setSystemScheme(colorScheme);
      }
    });
    return () => sub.remove();
  }, []);

  const setMode = useCallback(async (newMode: ThemeMode) => {
    setModeState(newMode);
    await AsyncStorage.setItem(STORAGE_KEY, newMode);
    try {
      if (typeof Appearance.setColorScheme === 'function') {
        Appearance.setColorScheme(newMode === 'system' ? 'unspecified' : newMode);
      }
    } catch (_) {
      // Ignore if not supported on platform
    }
  }, []);

  const isDark = (mode === 'system' ? systemScheme : mode) === 'dark';
  const colors = isDark ? getDarkColors() : getLightColors();
  const typography = useMemo(() => getTypography(colors), [colors]);

  // Keep static COLORS synced in case any component or utility reads COLORS directly
  useEffect(() => {
    updateActiveColors(colors);
  }, [colors]);

  const value = useMemo(
    () => ({
      colors,
      mode,
      isDark,
      setMode,
      typography,
      spacing: SPACING,
      radius: RADIUS,
      font: FONT,
    }),
    [colors, mode, isDark, setMode, typography]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) {
    const isDark = (Appearance.getColorScheme() ?? 'light') === 'dark';
    const colors = isDark ? getDarkColors() : getLightColors();
    return {
      colors,
      mode: 'light',
      isDark,
      setMode: async () => {},
      typography: getTypography(colors),
      spacing: SPACING,
      radius: RADIUS,
      font: FONT,
    };
  }
  return context;
}
