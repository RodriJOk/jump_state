import React, { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { usePremium } from '@/contexts/premium-context';
import { getBannerAdUnitId, isNativeAdPlatform } from '@/config/admob';
import { isAdMobReady } from '@/services/ads';

export function AdBanner() {
  const { isPremium, isLoading } = usePremium();
  const [failed, setFailed] = useState(false);

  if (isLoading || isPremium || !isNativeAdPlatform || !isAdMobReady() || failed) {
    return null;
  }

  try {
    const { BannerAd, BannerAdSize, TestIds } = require('react-native-google-mobile-ads');
    const unitId = __DEV__ ? TestIds.ADAPTIVE_BANNER : getBannerAdUnitId();

    return (
      <View style={styles.container}>
        <BannerAd
          unitId={unitId}
          size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
          onAdFailedToLoad={() => setFailed(true)}
        />
      </View>
    );
  } catch {
    return null;
  }
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    backgroundColor: '#020208',
    paddingBottom: Platform.OS === 'ios' ? 4 : 0,
  },
});
