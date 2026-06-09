import { Platform } from 'react-native';

/** Entitlement configurado en RevenueCat → Entitlements */
export const REVENUECAT_ENTITLEMENT_ID =
  process.env.EXPO_PUBLIC_REVENUECAT_ENTITLEMENT_ID ?? 'premium';

/** Offering en RevenueCat (ej. jump_state_pro). Si está vacío, usa el offering "current". */
export const REVENUECAT_OFFERING_ID =
  process.env.EXPO_PUBLIC_REVENUECAT_OFFERING_ID ?? 'jump_state_pro';

/**
 * Package identifiers del offering (RevenueCat usa $rc_monthly / $rc_annual por defecto).
 */
export const REVENUECAT_PACKAGE_IDS = {
  monthly: process.env.EXPO_PUBLIC_REVENUECAT_PACKAGE_MONTHLY ?? '$rc_monthly',
  annual: process.env.EXPO_PUBLIC_REVENUECAT_PACKAGE_ANNUAL ?? '$rc_annual',
} as const;

export type SubscriptionPlan = keyof typeof REVENUECAT_PACKAGE_IDS;

export function getRevenueCatApiKey(): string | null {
  if (Platform.OS === 'ios') {
    return process.env.EXPO_PUBLIC_REVENUECAT_IOS_API_KEY ?? null;
  }
  if (Platform.OS === 'android') {
    return process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_API_KEY ?? null;
  }
  return null;
}

export const isRevenueCatPlatform = Platform.OS === 'ios' || Platform.OS === 'android';
