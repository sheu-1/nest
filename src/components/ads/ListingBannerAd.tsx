import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { useTheme } from '../../hooks/useTheme';
import { SPACING, RADIUS } from '../../constants/theme';
import { Text } from '../ui/Typography';

let BannerAd: any = null;
let BannerAdSize: any = null;
let TestIds: any = null;

try {
  const ads = require('react-native-google-mobile-ads');
  BannerAd = ads.BannerAd;
  BannerAdSize = ads.BannerAdSize;
  TestIds = ads.TestIds;
} catch {
  // Native AdMob module unavailable (e.g. Expo Go or web)
}

const PRODUCTION_BANNER_UNIT_ID = process.env.EXPO_PUBLIC_ADMOB_BANNER_UNIT_ID;

export const ListingBannerAd: React.FC = () => {
  const { colors } = useTheme();
  const [failed, setFailed] = useState(false);

  if (!BannerAd || !BannerAdSize || failed) {
    return null;
  }

  const unitId = !__DEV__ && PRODUCTION_BANNER_UNIT_ID
    ? PRODUCTION_BANNER_UNIT_ID
    : TestIds?.BANNER;

  if (!unitId) return null;

  return (
    <View style={[styles.container, { backgroundColor: colors.surface, borderColor: colors.hairline }]}>
      <Text variant="small" color={colors.mutedText} style={styles.label}>
        Sponsored
      </Text>
      <BannerAd
        unitId={unitId}
        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
        requestOptions={{ requestNonPersonalizedAdsOnly: true }}
        onAdFailedToLoad={() => setFailed(true)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderRadius: RADIUS.sm,
  },
  label: {
    fontSize: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 4,
  },
});
