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
import { storage } from '@/utils/storage';

interface PremiumContextValue {
  isPremium: boolean;
  isLoading: boolean;
  subscribe: () => Promise<void>;
  refreshPremiumStatus: () => Promise<void>;
}

const PremiumContext = createContext<PremiumContextValue | null>(null);

export function PremiumProvider({ children }: { children: React.ReactNode }) {
  const getTranslations = useCallback(async () => {
    const language: Language = await storage.getLanguage();
    return translations[language];
  }, []);
  const [isPremium, setIsPremium] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const refreshPremiumStatus = useCallback(async () => {
    const premium = await storage.getPremium();
    setIsPremium(premium);
  }, []);

  useEffect(() => {
    refreshPremiumStatus().finally(() => setIsLoading(false));
  }, [refreshPremiumStatus]);

  const subscribe = useCallback(async () => {
    const t = await getTranslations();
    Alert.alert(t.premiumSubscribeTitle, t.premiumSubscribeConfirm, [
      { text: t.cancel, style: 'cancel' },
      {
        text: t.premiumSubscribeAction,
        onPress: async () => {
          // TODO: integrar Google Play Billing / App Store / backend
          await storage.setPremium(true);
          setIsPremium(true);
          Alert.alert(t.premiumActiveTitle, t.premiumActiveMessage);
        },
      },
    ]);
  }, [getTranslations]);

  const value = useMemo(
    () => ({ isPremium, isLoading, subscribe, refreshPremiumStatus }),
    [isPremium, isLoading, subscribe, refreshPremiumStatus]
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
