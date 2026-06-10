import { useRouter } from 'expo-router';
import { openBrowserAsync, WebBrowserPresentationStyle } from 'expo-web-browser';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useColorScheme,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

import { ScreenWithAds } from '@/components/screen-with-ads';
import { useLanguage } from '@/contexts/language-context';
import { usePremium } from '@/contexts/premium-context';
import { APPLE_STANDARD_EULA_URL, PRIVACY_POLICY_URL } from '@/constants/legal';
import { Colors } from '@/constants/theme';
import { translations } from '@/constants/translations';
import { allowsDeferredLogin } from '@/utils/auth-policy';
import { storage } from '@/utils/storage';

async function openLegalLink(url: string) {
  await openBrowserAsync(url, {
    presentationStyle: WebBrowserPresentationStyle.AUTOMATIC,
  });
}

export default function SettingsScreen() {
  const router = useRouter();
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'unspecified' ? 'light' : scheme];
  const { language, setLanguage } = useLanguage();
  const {
    isPremium,
    plans,
    plansLoading,
    purchasingPlan,
    isRestoring,
    purchasePlan,
    restore,
  } = usePremium();
  const t = translations[language];

  const [userName, setUserName] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [userId, setUserId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [isGuestSession, setIsGuestSession] = useState(false);

  const loadUserInfo = useCallback(async () => {
    setLoading(true);
    try {
      const token = await storage.getToken();
      if (!token) {
        if (allowsDeferredLogin()) {
          setIsGuestSession(true);
          setUserName('');
          setUserEmail('');
          setUserId(null);
          return;
        }
        router.replace('/login');
        return;
      }

      setIsGuestSession(false);
      const user = await storage.getUser();
      if (user) {
        setUserName(`${user.name} ${user.surname}`.trim());
        setUserEmail(user.email);
        setUserId(user.id);
      }
    } finally {
      setLoading(false);
    }
  }, [router]);

  useFocusEffect(
    useCallback(() => {
      loadUserInfo();
    }, [loadUserInfo])
  );

  if (loading) {
    return (
      <View style={[styles.container, styles.centerContent, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color="#00d4ff" />
      </View>
    );
  }

  return (
    <ScreenWithAds>
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.scrollContent}
    >
      <Text style={[styles.screenTitle, { color: colors.text }]}>⚙️ {t.settings}</Text>

      {/* Premium */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>⭐ {t.premiumSection}</Text>
        <Text style={[styles.sectionDescription, { color: colors.textSecondary }]}>
          {t.premiumDescription}
        </Text>

        <View style={[styles.card, styles.premiumCard]}>
          <Text style={styles.premiumTitle}>{t.premiumTitle}</Text>

          <Text style={styles.premiumBenefit}>✓ {t.premiumBenefit1}</Text>
          <Text style={styles.premiumBenefit}>✓ {t.premiumBenefit2}</Text>
          <Text style={styles.premiumBenefit}>✓ {t.premiumBenefit3}</Text>

          <View style={styles.premiumStatusBox}>
            {isPremium ? (
              <>
                <Text style={styles.premiumStatusActive}>👑 {t.premiumActive}</Text>
                <Text style={styles.premiumStatusDesc}>{t.premiumActiveDesc}</Text>
              </>
            ) : (
              <>
                <Text style={styles.premiumStatusFree}>📺 {t.premiumFreePlan}</Text>
                <Text style={styles.premiumStatusDesc}>{t.premiumFreePlanDesc}</Text>
              </>
            )}
          </View>

          {!isPremium && (
            <>
              <Text style={styles.premiumChoosePlan}>{t.premiumChoosePlan}</Text>

              {plansLoading ? (
                <View style={styles.plansLoading}>
                  <ActivityIndicator color="#FFD700" />
                  <Text style={styles.plansLoadingText}>{t.premiumLoadingPlans}</Text>
                </View>
              ) : (
                <View style={styles.planRow}>
                  {(['monthly', 'annual'] as const).map((planType) => {
                    const plan = plans.find((entry) => entry.plan === planType);
                    const isPurchasing = purchasingPlan === planType;
                    const isDisabled = purchasingPlan !== null || isRestoring || !plan;

                    return (
                      <Pressable
                        key={planType}
                        style={[
                          styles.planCard,
                          planType === 'annual' && styles.planCardAnnual,
                          isDisabled && styles.planCardDisabled,
                        ]}
                        onPress={() => purchasePlan(planType)}
                        disabled={isDisabled}>
                        {planType === 'annual' && (
                          <Text style={styles.planBadge}>{t.premiumBestValue}</Text>
                        )}
                        <Text style={styles.planLabel}>
                          {planType === 'monthly' ? t.premiumMonthly : t.premiumAnnual}
                        </Text>
                        <Text style={styles.planPrice}>
                          {isPurchasing ? '...' : plan?.priceString ?? '—'}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              )}

              {!plansLoading && plans.length === 0 && (
                <Text style={styles.premiumNoPlans}>{t.premiumNoPlans}</Text>
              )}

              <Pressable
                style={styles.restoreButton}
                onPress={restore}
                disabled={purchasingPlan !== null || isRestoring}>
                {isRestoring ? (
                  <ActivityIndicator color="#00d4ff" size="small" />
                ) : (
                  <Text style={styles.restoreButtonText}>{t.premiumRestore}</Text>
                )}
              </Pressable>
            </>
          )}

          {Platform.OS === 'ios' && (
            <View style={styles.legalLinks}>
              <Pressable
                style={styles.legalLinkButton}
                onPress={() => openLegalLink(APPLE_STANDARD_EULA_URL)}>
                <Text style={styles.legalLinkText}>{t.premiumTermsOfUse}</Text>
              </Pressable>
              <Pressable
                style={styles.legalLinkButton}
                onPress={() => openLegalLink(PRIVACY_POLICY_URL)}>
                <Text style={styles.legalLinkText}>{t.premiumPrivacyPolicy}</Text>
              </Pressable>
            </View>
          )}
        </View>
      </View>

      {/* Cuenta */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>{t.accountSection}</Text>
        <Text style={[styles.sectionDescription, { color: colors.textSecondary }]}>
          {t.accountDescription}
        </Text>

        <View style={[styles.card, { backgroundColor: colors.backgroundElement }]}>
          <View style={styles.avatarRow}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {(userName.charAt(0) || '?').toUpperCase()}
              </Text>
            </View>
            <View style={styles.avatarInfo}>
              <Text style={[styles.userName, { color: colors.text }]} numberOfLines={1}>
                {isGuestSession ? t.guestUser : userName || t.notAvailable}
              </Text>
              <Text style={[styles.userEmail, { color: colors.textSecondary }]} numberOfLines={1}>
                {isGuestSession ? t.guestUserDesc : userEmail || t.notAvailable}
              </Text>
            </View>
          </View>

          {isGuestSession && allowsDeferredLogin() && (
            <Pressable
              style={styles.guestLoginButton}
              onPress={() => router.push('/login')}>
              <Text style={styles.guestLoginButtonText}>{t.guestLoginButton}</Text>
            </Pressable>
          )}

          <View style={styles.divider} />

          <View style={styles.infoRow}>
            <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>{t.fullName}</Text>
            <Text style={[styles.infoValue, { color: colors.text }]}>
              {userName || t.notAvailable}
            </Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>{t.email}</Text>
            <Text style={[styles.infoValue, { color: colors.text }]}>
              {userEmail || t.notAvailable}
            </Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>{t.userId}</Text>
            <Text style={[styles.infoValue, { color: colors.text }]}>
              {userId ? `#${userId}` : t.notAvailable}
            </Text>
          </View>
        </View>
      </View>

      {/* Idioma */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>🌐 {t.languageSection}</Text>
        <Text style={[styles.sectionDescription, { color: colors.textSecondary }]}>
          {t.languageDescription}
        </Text>

        <View style={[styles.card, { backgroundColor: colors.backgroundElement }]}>
          <View style={styles.languageButtons}>
            <Pressable
              style={[
                styles.languageButton,
                language === 'es' && styles.languageButtonActive,
              ]}
              onPress={() => setLanguage('es')}
            >
              <Text
                style={[
                  styles.languageButtonText,
                  { color: language === 'es' ? '#00d4ff' : colors.textSecondary },
                ]}
              >
                🇪🇸 {t.spanish}
              </Text>
            </Pressable>

            <Pressable
              style={[
                styles.languageButton,
                language === 'en' && styles.languageButtonActive,
              ]}
              onPress={() => setLanguage('en')}
            >
              <Text
                style={[
                  styles.languageButtonText,
                  { color: language === 'en' ? '#00d4ff' : colors.textSecondary },
                ]}
              >
                🇺🇸 {t.english}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>

      <View style={{ height: 40 }} />
    </ScrollView>
    </ScreenWithAds>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centerContent: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingBottom: 20,
  },
  screenTitle: {
    fontSize: 28,
    fontWeight: '900',
    marginBottom: 28,
  },
  section: {
    marginBottom: 28,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 6,
  },
  sectionDescription: {
    fontSize: 13,
    marginBottom: 14,
    lineHeight: 18,
  },
  card: {
    borderRadius: 14,
    padding: 18,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#00d4ff',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  avatarText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#000',
  },
  avatarInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  userEmail: {
    fontSize: 14,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: 14,
  },
  infoRow: {
    marginBottom: 12,
  },
  infoLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  infoValue: {
    fontSize: 15,
    fontWeight: '500',
  },
  languageButtons: {
    gap: 10,
  },
  languageButton: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    backgroundColor: 'rgba(0, 0, 0, 0.15)',
  },
  languageButtonActive: {
    borderColor: '#00d4ff',
    backgroundColor: 'rgba(0, 212, 255, 0.12)',
  },
  languageButtonText: {
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  premiumCard: {
    borderWidth: 1,
    borderColor: 'rgba(255, 215, 0, 0.35)',
    backgroundColor: 'rgba(255, 215, 0, 0.08)',
  },
  premiumTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#FFD700',
    marginBottom: 12,
  },
  premiumBenefit: {
    fontSize: 14,
    color: '#E8E8F0',
    marginBottom: 8,
    lineHeight: 20,
  },
  premiumStatusBox: {
    marginTop: 14,
    marginBottom: 4,
    padding: 12,
    borderRadius: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.25)',
  },
  premiumStatusActive: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFD700',
    marginBottom: 4,
  },
  premiumStatusFree: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#00d4ff',
    marginBottom: 4,
  },
  premiumStatusDesc: {
    fontSize: 13,
    color: '#B8B8CC',
    lineHeight: 18,
  },
  premiumChoosePlan: {
    marginTop: 16,
    marginBottom: 10,
    fontSize: 14,
    fontWeight: '700',
    color: '#FFD700',
    textAlign: 'center',
  },
  plansLoading: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 16,
  },
  plansLoadingText: {
    color: '#B8B8CC',
    fontSize: 13,
  },
  planRow: {
    flexDirection: 'row',
    gap: 10,
  },
  planCard: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
    borderWidth: 2,
    borderColor: 'rgba(255, 215, 0, 0.45)',
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 10,
    alignItems: 'center',
    position: 'relative',
  },
  planCardAnnual: {
    borderColor: '#FFD700',
    backgroundColor: 'rgba(255, 215, 0, 0.12)',
  },
  planCardDisabled: {
    opacity: 0.55,
  },
  planBadge: {
    position: 'absolute',
    top: -10,
    backgroundColor: '#FF0080',
    color: '#FFF',
    fontSize: 10,
    fontWeight: '900',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    overflow: 'hidden',
  },
  planLabel: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 6,
    marginTop: 4,
  },
  planPrice: {
    color: '#FFD700',
    fontSize: 18,
    fontWeight: '900',
  },
  premiumNoPlans: {
    marginTop: 10,
    color: '#B8B8CC',
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
  },
  restoreButton: {
    marginTop: 14,
    paddingVertical: 10,
    alignItems: 'center',
  },
  restoreButtonText: {
    color: '#00d4ff',
    fontSize: 14,
    fontWeight: '700',
  },
  legalLinks: {
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
    gap: 10,
  },
  legalLinkButton: {
    paddingVertical: 8,
    alignItems: 'center',
  },
  legalLinkText: {
    color: '#00d4ff',
    fontSize: 14,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  guestLoginButton: {
    marginBottom: 14,
    backgroundColor: 'rgba(0, 212, 255, 0.15)',
    borderWidth: 2,
    borderColor: '#00d4ff',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  guestLoginButtonText: {
    color: '#00d4ff',
    fontSize: 15,
    fontWeight: '800',
  },
});
