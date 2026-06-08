import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import React from 'react';
import { useColorScheme } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import AppTabs from '@/components/app-tabs';
import { AdsBootstrap } from '@/components/ads-bootstrap';
import { PremiumProvider } from '@/contexts/premium-context';

export default function MainLayout() {
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <PremiumProvider>
        <AdsBootstrap />
        <AnimatedSplashOverlay />
        <AppTabs />
      </PremiumProvider>
    </ThemeProvider>
  );
}
