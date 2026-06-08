import { useEffect } from 'react';

import { usePremium } from '@/contexts/premium-context';
import { initializeAds, preloadInterstitialAd } from '@/services/ads';

export function AdsBootstrap() {
  const { isPremium } = usePremium();

  useEffect(() => {
    initializeAds().then(() => {
      if (!isPremium) {
        preloadInterstitialAd();
      }
    });
  }, [isPremium]);

  return null;
}
