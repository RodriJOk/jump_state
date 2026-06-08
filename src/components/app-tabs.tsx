import { NativeTabs } from 'expo-router/unstable-native-tabs';
import React from 'react';
import { useColorScheme } from 'react-native';

import { Colors } from '@/constants/theme';
import { translations } from '@/constants/translations';
import { useLanguage } from '@/contexts/language-context';

const TAB_ACCENT = '#00d4ff';

const TAB_ICONS = {
  index: {
    sf: { default: 'gamecontroller', selected: 'gamecontroller.fill' },
    md: 'sports_esports',
  },
  leaderboard: {
    sf: { default: 'trophy', selected: 'trophy.fill' },
    md: 'leaderboard',
  },
  profile: {
    sf: { default: 'person.circle', selected: 'person.circle.fill' },
    md: 'account_circle',
  },
  settings: {
    sf: { default: 'gearshape', selected: 'gearshape.fill' },
    md: 'settings',
  },
} as const;

export default function AppTabs() {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'unspecified' ? 'light' : scheme];
  const { language } = useLanguage();
  const t = translations[language];

  return (
    <NativeTabs
      backgroundColor={colors.background}
      indicatorColor={colors.backgroundElement}
      tintColor={TAB_ACCENT}
      labelStyle={{
        default: { color: colors.textSecondary },
        selected: { color: TAB_ACCENT },
      }}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Icon {...TAB_ICONS.index} />
        <NativeTabs.Trigger.Label>{t.tabGame}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="leaderboard">
        <NativeTabs.Trigger.Icon {...TAB_ICONS.leaderboard} />
        <NativeTabs.Trigger.Label>{t.tabLeaderboard}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="profile">
        <NativeTabs.Trigger.Icon {...TAB_ICONS.profile} />
        <NativeTabs.Trigger.Label>{t.tabProfile}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="settings">
        <NativeTabs.Trigger.Icon {...TAB_ICONS.settings} />
        <NativeTabs.Trigger.Label>{t.settings}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
