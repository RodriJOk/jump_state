import { Platform } from 'react-native';

/**
 * IDs de unidades publicitarias de AdMob.
 * Configúralos en `.env` (copia desde `.env.example`).
 */
export const ADMOB_UNITS = {
  bannerAndroid:
    process.env.EXPO_PUBLIC_ADMOB_BANNER_ANDROID ??
    'ca-app-pub-3940256099942544/6300978111',
  bannerIos:
    process.env.EXPO_PUBLIC_ADMOB_BANNER_IOS ??
    'ca-app-pub-3940256099942544/2934735716',
  interstitialAndroid:
    process.env.EXPO_PUBLIC_ADMOB_INTERSTITIAL_ANDROID ??
    'ca-app-pub-3940256099942544/1033173712',
  interstitialIos:
    process.env.EXPO_PUBLIC_ADMOB_INTERSTITIAL_IOS ??
    'ca-app-pub-3940256099942544/4411468910',
} as const;

export function getBannerAdUnitId(): string {
  return Platform.OS === 'ios' ? ADMOB_UNITS.bannerIos : ADMOB_UNITS.bannerAndroid;
}

export function getInterstitialAdUnitId(): string {
  return Platform.OS === 'ios'
    ? ADMOB_UNITS.interstitialIos
    : ADMOB_UNITS.interstitialAndroid;
}

export const isNativeAdPlatform = Platform.OS === 'android' || Platform.OS === 'ios';
