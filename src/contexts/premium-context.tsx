import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Alert } from 'react-native';

import { Language, translations } from '@/constants/translations';
import type { SubscriptionPlan } from '@/config/revenuecat';
import {
  checkPremiumEntitlement,
  configureRevenueCat,
  fetchSubscriptionPlans,
  isPurchaseCancelledError,
  isRevenueCatConfigured,
  listenToPremiumChanges,
  logoutRevenueCatUser,
  purchaseSubscriptionPlan,
  restorePurchases,
  syncRevenueCatUser,
  type PlanOffering,
} from '@/services/revenuecat';
import { storage } from '@/utils/storage';

interface PremiumContextValue {
  isPremium: boolean;
  isLoading: boolean;
  plans: PlanOffering[];
  plansLoading: boolean;
  purchasingPlan: SubscriptionPlan | null;
  isRestoring: boolean;
  purchasePlan: (plan: SubscriptionPlan) => Promise<void>;
  restore: () => Promise<void>;
  refreshPremiumStatus: () => Promise<void>;
}

const PremiumContext = createContext<PremiumContextValue | null>(null);

export function PremiumProvider({ children }: { children: React.ReactNode }) {
  const [isPremium, setIsPremium] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [plans, setPlans] = useState<PlanOffering[]>([]);
  const [plansLoading, setPlansLoading] = useState(false);
  const [purchasingPlan, setPurchasingPlan] = useState<SubscriptionPlan | null>(null);
  const [isRestoring, setIsRestoring] = useState(false);

  const getTranslations = useCallback(async () => {
    const language: Language = await storage.getLanguage();
    return translations[language];
  }, []);

  const applyPremiumState = useCallback(async (premium: boolean) => {
    await storage.setPremium(premium);
    setIsPremium(premium);
  }, []);

  const refreshPremiumStatus = useCallback(async () => {
    if (isRevenueCatConfigured()) {
      const premium = await checkPremiumEntitlement();
      await applyPremiumState(premium);
      return;
    }
    const premium = await storage.getPremium();
    setIsPremium(premium);
  }, [applyPremiumState]);

  const loadPlans = useCallback(async () => {
    if (!isRevenueCatConfigured()) {
      setPlans([]);
      return;
    }
    setPlansLoading(true);
    try {
      const offerings = await fetchSubscriptionPlans();
      setPlans(offerings);
    } finally {
      setPlansLoading(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    (async () => {
      const user = await storage.getUser();
      await configureRevenueCat(user?.id?.toString() ?? null);

      if (!mounted) return;

      await refreshPremiumStatus();
      await loadPlans();

      if (mounted) {
        setIsLoading(false);
      }
    })();

    listenToPremiumChanges((premium) => {
      void applyPremiumState(premium);
    });

    return () => {
      mounted = false;
    };
  }, [applyPremiumState, loadPlans, refreshPremiumStatus]);

  const purchasePlan = useCallback(
    async (plan: SubscriptionPlan) => {
      const t = await getTranslations();
      setPurchasingPlan(plan);

      try {
        const success = await purchaseSubscriptionPlan(plan);
        if (success) {
          await applyPremiumState(true);
          Alert.alert(t.premiumActiveTitle, t.premiumActiveMessage);
        }
      } catch (error) {
        if (isPurchaseCancelledError(error)) return;

        if ((error as Error).message === 'REVENUECAT_NOT_CONFIGURED') {
          Alert.alert(t.premiumPurchaseError, t.premiumNotConfigured);
          return;
        }
        if ((error as Error).message === 'PLAN_NOT_FOUND') {
          Alert.alert(t.premiumPurchaseError, t.premiumNoPlans);
          return;
        }

        console.warn('[PREMIUM] Error en compra:', error);
        Alert.alert(t.premiumPurchaseError, t.premiumPurchaseErrorDesc);
      } finally {
        setPurchasingPlan(null);
      }
    },
    [applyPremiumState, getTranslations]
  );

  const restore = useCallback(async () => {
    const t = await getTranslations();
    setIsRestoring(true);

    try {
      const success = await restorePurchases();
      if (success) {
        await applyPremiumState(true);
        Alert.alert(t.premiumRestoreSuccessTitle, t.premiumActiveMessage);
      } else {
        Alert.alert(t.premiumRestoreErrorTitle, t.premiumRestoreErrorDesc);
      }
    } catch (error) {
      if ((error as Error).message === 'REVENUECAT_NOT_CONFIGURED') {
        Alert.alert(t.premiumRestoreErrorTitle, t.premiumNotConfigured);
        return;
      }
      console.warn('[PREMIUM] Error al restaurar:', error);
      Alert.alert(t.premiumRestoreErrorTitle, t.premiumRestoreErrorDesc);
    } finally {
      setIsRestoring(false);
    }
  }, [applyPremiumState, getTranslations]);

  const value = useMemo(
    () => ({
      isPremium,
      isLoading,
      plans,
      plansLoading,
      purchasingPlan,
      isRestoring,
      purchasePlan,
      restore,
      refreshPremiumStatus,
    }),
    [
      isPremium,
      isLoading,
      plans,
      plansLoading,
      purchasingPlan,
      isRestoring,
      purchasePlan,
      restore,
      refreshPremiumStatus,
    ]
  );

  return <PremiumContext.Provider value={value}>{children}</PremiumContext.Provider>;
}

export function usePremium() {
  const context = useContext(PremiumContext);
  if (!context) {
    throw new Error('usePremium debe usarse dentro de PremiumProvider');
  }
  return context;
}

/** Vincula la cuenta de RevenueCat al iniciar sesión */
export async function linkRevenueCatAfterLogin(userId: number): Promise<void> {
  await syncRevenueCatUser(String(userId));
  const premium = await checkPremiumEntitlement();
  await storage.setPremium(premium);
}

/** Desvincula RevenueCat al cerrar sesión */
export async function unlinkRevenueCatOnLogout(): Promise<void> {
  await logoutRevenueCatUser();
  await storage.setPremium(false);
}
