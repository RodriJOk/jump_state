import { Ionicons } from '@expo/vector-icons';
import {
  Tabs,
  TabList,
  TabTrigger,
  TabSlot,
  TabTriggerSlotProps,
} from 'expo-router/ui';
import React from 'react';
import { Pressable, StyleSheet, Text, View, useColorScheme } from 'react-native';

import { Colors } from '@/constants/theme';
import { translations } from '@/constants/translations';
import { useLanguage } from '@/contexts/language-context';

const TAB_ACCENT = '#00d4ff';

type TabRoute = 'index' | 'leaderboard' | 'profile' | 'settings';

const TAB_CONFIG: {
  name: TabRoute;
  href: string;
  icon: keyof typeof Ionicons.glyphMap;
  iconFocused: keyof typeof Ionicons.glyphMap;
  labelKey: 'tabGame' | 'tabLeaderboard' | 'tabProfile' | 'settings';
}[] = [
  { name: 'index', href: '/', icon: 'game-controller-outline', iconFocused: 'game-controller', labelKey: 'tabGame' },
  { name: 'leaderboard', href: '/leaderboard', icon: 'trophy-outline', iconFocused: 'trophy', labelKey: 'tabLeaderboard' },
  { name: 'profile', href: '/profile', icon: 'person-circle-outline', iconFocused: 'person-circle', labelKey: 'tabProfile' },
  { name: 'settings', href: '/settings', icon: 'settings-outline', iconFocused: 'settings', labelKey: 'settings' },
];

export default function AppTabs() {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'unspecified' ? 'light' : scheme];
  const { language } = useLanguage();
  const t = translations[language];

  return (
    <Tabs>
      <TabSlot style={{ height: '100%' }} />
      <TabList asChild>
        <View style={[styles.tabBar, { backgroundColor: colors.background, borderTopColor: colors.backgroundElement }]}>
          {TAB_CONFIG.map((tab) => (
            <TabTrigger key={tab.name} name={tab.name} href={tab.href} asChild>
              <TabButton
                label={t[tab.labelKey]}
                icon={tab.icon}
                iconFocused={tab.iconFocused}
                inactiveColor={colors.textSecondary}
              />
            </TabTrigger>
          ))}
        </View>
      </TabList>
    </Tabs>
  );
}

function TabButton({
  label,
  icon,
  iconFocused,
  inactiveColor,
  isFocused,
  ...props
}: TabTriggerSlotProps & {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  iconFocused: keyof typeof Ionicons.glyphMap;
  inactiveColor: string;
}) {
  const color = isFocused ? TAB_ACCENT : inactiveColor;

  return (
    <Pressable {...props} style={styles.tabButton}>
      <Ionicons name={isFocused ? iconFocused : icon} size={24} color={color} />
      <Text style={[styles.tabLabel, { color }]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingBottom: 8,
    paddingTop: 8,
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 4,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
});
