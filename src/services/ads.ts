import { getInterstitialAdUnitId, isNativeAdPlatform } from '@/config/admob';

let adsInitialized = false;
let adsModuleAvailable = false;

type AdsModule = typeof import('react-native-google-mobile-ads');

function getAdsModule(): AdsModule | null {
  if (!isNativeAdPlatform) return null;
  try {
    return require('react-native-google-mobile-ads') as AdsModule;
  } catch {
    return null;
  }
}

export function isAdMobReady(): boolean {
  return adsInitialized && adsModuleAvailable;
}

export async function initializeAds(): Promise<void> {
  if (!isNativeAdPlatform || adsInitialized) return;

  const module = getAdsModule();
  if (!module) {
    console.warn('[ADS] AdMob no disponible. Usa un development build (no Expo Go).');
    adsInitialized = true;
    return;
  }

  try {
    await module.MobileAds().initialize();
    adsModuleAvailable = true;
    console.log('[ADS] AdMob inicializado');
  } catch (error) {
    console.warn('[ADS] Error al inicializar AdMob:', error);
  } finally {
    adsInitialized = true;
  }
}

let interstitialAd: import('react-native-google-mobile-ads').InterstitialAd | null = null;
let interstitialLoaded = false;

function getInterstitialAd() {
  const module = getAdsModule();
  if (!module) return null;

  if (!interstitialAd) {
    const { InterstitialAd, AdEventType, TestIds } = module;
    const unitId = __DEV__ ? TestIds.INTERSTITIAL : getInterstitialAdUnitId();

    interstitialAd = InterstitialAd.createForAdRequest(unitId);
    interstitialAd.addAdEventListener(AdEventType.LOADED, () => {
      interstitialLoaded = true;
    });
    interstitialAd.addAdEventListener(AdEventType.CLOSED, () => {
      interstitialLoaded = false;
      interstitialAd?.load();
    });
    interstitialAd.load();
  }

  return interstitialAd;
}

export function preloadInterstitialAd(): void {
  if (!isAdMobReady()) return;
  getInterstitialAd();
}

export async function showInterstitialAd(): Promise<void> {
  if (!isAdMobReady()) return;

  const ad = getInterstitialAd();
  if (!ad) return;

  if (!interstitialLoaded) {
    ad.load();
    return;
  }

  try {
    await ad.show();
  } catch (error) {
    console.warn('[ADS] No se pudo mostrar interstitial:', error);
    interstitialLoaded = false;
    ad.load();
  }
}
