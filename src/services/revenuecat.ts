import Purchases, {
  LOG_LEVEL,
  PACKAGE_TYPE,
  PURCHASES_ERROR_CODE,
  type CustomerInfo,
  type PurchasesError,
  type PurchasesPackage,
} from 'react-native-purchases';

import {
  REVENUECAT_ENTITLEMENT_ID,
  REVENUECAT_OFFERING_ID,
  REVENUECAT_PACKAGE_IDS,
  getRevenueCatApiKey,
  isRevenueCatPlatform,
  type SubscriptionPlan,
} from '@/config/revenuecat';

export interface PlanOffering {
  plan: SubscriptionPlan;
  priceString: string;
  title: string;
  package: PurchasesPackage;
}

let configured = false;
let offeringsCache: PlanOffering[] = [];

function hasPremiumEntitlement(info: CustomerInfo): boolean {
  return info.entitlements.active[REVENUECAT_ENTITLEMENT_ID] !== undefined;
}

export function isRevenueCatConfigured(): boolean {
  return configured;
}

export function isPurchaseCancelledError(error: unknown): boolean {
  const purchasesError = error as PurchasesError;
  return purchasesError?.code === PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR;
}

export async function configureRevenueCat(appUserId?: string | null): Promise<boolean> {
  if (!isRevenueCatPlatform) return false;
  if (configured) return true;

  const apiKey = getRevenueCatApiKey();
  if (!apiKey) {
    console.warn('[REVENUECAT] API key no configurada. Ver .env.example');
    return false;
  }

  try {
    if (__DEV__) {
      Purchases.setLogLevel(LOG_LEVEL.VERBOSE);
    }

    Purchases.configure({
      apiKey,
      appUserID: appUserId ?? undefined,
    });

    configured = true;
    console.log('[REVENUECAT] SDK configurado');
    return true;
  } catch (error) {
    console.warn('[REVENUECAT] Error al configurar:', error);
    return false;
  }
}

export async function syncRevenueCatUser(appUserId: string): Promise<void> {
  if (!configured) return;
  try {
    await Purchases.logIn(appUserId);
  } catch (error) {
    console.warn('[REVENUECAT] logIn error:', error);
  }
}

export async function logoutRevenueCatUser(): Promise<void> {
  if (!configured) return;
  try {
    await Purchases.logOut();
  } catch (error) {
    console.warn('[REVENUECAT] logOut error:', error);
  }
}

export async function checkPremiumEntitlement(): Promise<boolean> {
  if (!configured) return false;
  try {
    const info = await Purchases.getCustomerInfo();
    return hasPremiumEntitlement(info);
  } catch (error) {
    console.warn('[REVENUECAT] getCustomerInfo error:', error);
    return false;
  }
}

function findPackage(
  packages: PurchasesPackage[],
  plan: SubscriptionPlan
): PurchasesPackage | undefined {
  const targetId = REVENUECAT_PACKAGE_IDS[plan];
  const byId = packages.find((pkg) => pkg.identifier === targetId);
  if (byId) return byId;

  const fallbackType = plan === 'monthly' ? PACKAGE_TYPE.MONTHLY : PACKAGE_TYPE.ANNUAL;
  return packages.find((pkg) => pkg.packageType === fallbackType);
}

function resolveActiveOffering(
  offerings: Awaited<ReturnType<typeof Purchases.getOfferings>>
) {
  if (REVENUECAT_OFFERING_ID && offerings.all[REVENUECAT_OFFERING_ID]) {
    return offerings.all[REVENUECAT_OFFERING_ID];
  }
  return offerings.current ?? null;
}

export async function fetchSubscriptionPlans(): Promise<PlanOffering[]> {
  if (!configured) {
    offeringsCache = [];
    return [];
  }

  try {
    const offerings = await Purchases.getOfferings();
    const activeOffering = resolveActiveOffering(offerings);
    if (!activeOffering) {
      console.warn('[REVENUECAT] Offering no encontrado:', REVENUECAT_OFFERING_ID);
      offeringsCache = [];
      return [];
    }

    const plans: PlanOffering[] = [];

    const monthly = findPackage(activeOffering.availablePackages, 'monthly');
    if (monthly) {
      plans.push({
        plan: 'monthly',
        priceString: monthly.product.priceString,
        title: monthly.product.title,
        package: monthly,
      });
    }

    const annual = findPackage(activeOffering.availablePackages, 'annual');
    if (annual) {
      plans.push({
        plan: 'annual',
        priceString: annual.product.priceString,
        title: annual.product.title,
        package: annual,
      });
    }

    offeringsCache = plans;
    return plans;
  } catch (error) {
    console.warn('[REVENUECAT] getOfferings error:', error);
    offeringsCache = [];
    return [];
  }
}

export async function purchaseSubscriptionPlan(plan: SubscriptionPlan): Promise<boolean> {
  if (!configured) {
    throw new Error('REVENUECAT_NOT_CONFIGURED');
  }

  let pkg = offeringsCache.find((entry) => entry.plan === plan)?.package;
  if (!pkg) {
    const plans = await fetchSubscriptionPlans();
    pkg = plans.find((entry) => entry.plan === plan)?.package;
  }
  if (!pkg) {
    throw new Error('PLAN_NOT_FOUND');
  }

  const { customerInfo } = await Purchases.purchasePackage(pkg);
  return hasPremiumEntitlement(customerInfo);
}

export async function restorePurchases(): Promise<boolean> {
  if (!configured) {
    throw new Error('REVENUECAT_NOT_CONFIGURED');
  }
  const info = await Purchases.restorePurchases();
  return hasPremiumEntitlement(info);
}

export function listenToPremiumChanges(listener: (isPremium: boolean) => void): void {
  if (!configured) return;

  Purchases.addCustomerInfoUpdateListener((info) => {
    listener(hasPremiumEntitlement(info));
  });
}
