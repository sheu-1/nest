import { Appearance } from 'react-native';

// ─── Color Palettes ───────────────────────────────────────────────────────────

const light = {
  background:    '#FBF7EF',
  surface:       '#FFFFFF',
  card:          '#FFFFFF',
  surfaceAlt:    '#F1EEE6',
  text:          '#16231E',
  secondaryText: '#5B6B64',
  mutedText:     '#5B6B64',
  hairline:      '#E6DFD0',
  border:        '#E6DFD0',
  accent:        '#0B6B4F',
  brand:         '#0B6B4F',
  accentLight:   '#DCE9E2',
  accentBorder:  '#B2D4C6',
  error:         '#D32F2F',
  errorLight:    'rgba(211,47,47,0.10)',
  errorBorder:   'rgba(211,47,47,0.25)',
  success:       '#0B6B4F',
  successLight:  '#DCE9E2',
  successBorder: '#B2D4C6',
  warning:       '#C84B00',
  warningLight:  'rgba(200,75,0,0.10)',
  warningBorder: 'rgba(200,75,0,0.25)',
  whatsapp:      '#25D366',
  saved:         '#E53935',
  white:         '#FFFFFF',
  black:         '#000000',
};

const dark = {
  background:    '#0F0F0D',
  surface:       '#1A1A18',
  card:          '#1A1A18',
  surfaceAlt:    '#252522',
  text:          '#F0EFE9',
  secondaryText: '#8A8A80',
  mutedText:     '#8A8A80',
  hairline:      '#2C2C28',
  border:        '#2C2C28',
  accent:        '#34C48A',
  brand:         '#34C48A',
  accentLight:   'rgba(52,196,138,0.12)',
  accentBorder:  'rgba(52,196,138,0.28)',
  error:         '#EF5350',
  errorLight:    'rgba(239,83,80,0.12)',
  errorBorder:   'rgba(239,83,80,0.28)',
  success:       '#4CAF80',
  successLight:  'rgba(76,175,128,0.12)',
  successBorder: 'rgba(76,175,128,0.28)',
  warning:       '#FF8A50',
  warningLight:  'rgba(255,138,80,0.12)',
  warningBorder: 'rgba(255,138,80,0.28)',
  whatsapp:      '#25D366',
  saved:         '#EF5350',
  white:         '#FFFFFF',
  black:         '#000000',
};

export type ColorPalette = typeof light;

export const getLightColors = (): ColorPalette => light;
export const getDarkColors  = (): ColorPalette => dark;

/** Active palette — resolved at module load; refreshed via useTheme() hook */
export const COLORS: ColorPalette =
  Appearance.getColorScheme() === 'dark' ? dark : light;

export const updateActiveColors = (palette: ColorPalette) => {
  Object.assign(COLORS, palette);
};

// ─── Spacing — 8pt grid ───────────────────────────────────────────────────────

export const SPACING = {
  xs:  4,
  sm:  8,
  md:  16,
  lg:  24,
  xl:  32,
  xxl: 48,
} as const;

// ─── Border Radius ────────────────────────────────────────────────────────────

export const RADIUS = {
  sm:   8,
  md:   12,
  lg:   16,
  xl:   20,
  full: 9999,
} as const;

// ─── Typography ───────────────────────────────────────────────────────────────

export const FONT = {
  regular:  'Inter_400Regular',
  semibold: 'Inter_600SemiBold',
  bold:     'Inter_700Bold',
} as const;

export const getTypography = (colors: ColorPalette) => ({
  h1:      { fontSize: 28, lineHeight: 34, fontFamily: FONT.bold,     color: colors.text },
  h2:      { fontSize: 22, lineHeight: 28, fontFamily: FONT.bold,     color: colors.text },
  h3:      { fontSize: 18, lineHeight: 24, fontFamily: FONT.semibold, color: colors.text },
  body:    { fontSize: 16, lineHeight: 22, fontFamily: FONT.regular,  color: colors.text },
  caption: { fontSize: 14, lineHeight: 20, fontFamily: FONT.regular,  color: colors.mutedText },
  small:   { fontSize: 12, lineHeight: 16, fontFamily: FONT.regular,  color: colors.mutedText },
  /** Price — bold, used on listing cards as the dominant element */
  price:   { fontSize: 22, lineHeight: 26, fontFamily: FONT.bold,     color: colors.text },
});

export const TYPOGRAPHY = getTypography(COLORS);

// ─── Layout constants ─────────────────────────────────────────────────────────

export const TAB_BAR_HEIGHT         = 72;
export const TAB_BAR_BOTTOM         = 16;
/** Bottom padding to clear the floating tab bar in all scroll views */
export const CONTENT_BOTTOM_PADDING = TAB_BAR_HEIGHT + TAB_BAR_BOTTOM + SPACING.md;
