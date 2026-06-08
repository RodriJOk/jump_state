import React from 'react';
import { StyleSheet, View } from 'react-native';

import { AdBanner } from '@/components/ads/ad-banner';

export function ScreenWithAds({ children }: { children: React.ReactNode }) {
  return (
    <View style={styles.container}>
      <View style={styles.content}>{children}</View>
      <AdBanner />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
});
