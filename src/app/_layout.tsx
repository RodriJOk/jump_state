import { Slot, useRouter, useSegments } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View, useColorScheme } from 'react-native';

import { LanguageProvider } from '@/contexts/language-context';
import { Colors } from '@/constants/theme';
import { allowsDeferredLogin, isMainAppRoute } from '@/utils/auth-policy';
import { storage } from '@/utils/storage';

const PUBLIC_ROUTES = new Set(['login', 'register', 'forgot-password']);

export default function RootLayout() {
  const router = useRouter();
  const segments = useSegments();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme === 'unspecified' ? 'light' : colorScheme];

  const [isLoading, setIsLoading] = useState(true);
  const [isSignedIn, setIsSignedIn] = useState(false);

  useEffect(() => {
    (async () => {
      console.log('[LAYOUT] Verificando autenticacion...');
      try {
        const token = await storage.getToken();
        console.log('[LAYOUT] Token:', token ? 'encontrado' : 'no encontrado');
        setIsSignedIn(!!token);
      } catch (error) {
        console.error('[LAYOUT] Error:', error);
        setIsSignedIn(false);
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (isLoading) return;

    const currentRoute = segments[0] as string | undefined;
    const onPublicRoute = PUBLIC_ROUTES.has(currentRoute ?? '');

    console.log('[LAYOUT] Auth resuelto:', { isSignedIn, currentRoute });

    if (!isSignedIn && !onPublicRoute) {
      if (allowsDeferredLogin() && isMainAppRoute(currentRoute)) {
        console.log('[LAYOUT] iOS: acceso invitado al menú principal');
        return;
      }
      console.log('[LAYOUT] Redirigiendo a /login');
      router.replace('/login');
    }
  }, [isLoading, isSignedIn, segments, router]);

  if (isLoading) {
    return (
      <LanguageProvider>
        <View
          style={{
            flex: 1,
            backgroundColor: colors.background,
            justifyContent: 'center',
            alignItems: 'center',
          }}>
          <ActivityIndicator size="large" color="#00d4ff" />
        </View>
      </LanguageProvider>
    );
  }

  return (
    <LanguageProvider>
      <Slot />
    </LanguageProvider>
  );
}
