import { Image } from 'expo-image';
import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  View,
} from 'react-native';

import { authStyles } from '@/styles/auth.styles';

type AuthScreenLayoutProps = {
  title?: string;
  subtitle: string;
  children: React.ReactNode;
};

export function AuthScreenLayout({ title, subtitle, children }: AuthScreenLayoutProps) {
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={authStyles.container}>
      <ScrollView
        contentContainerStyle={authStyles.scrollContent}
        keyboardShouldPersistTaps="handled">
        <View style={authStyles.iconContainer}>
          <Image
            source={require('@/assets/images/icon.png')}
            style={authStyles.icon}
            contentFit="contain"
          />
        </View>
        {title ? <Text style={authStyles.title}>{title}</Text> : null}
        <Text style={authStyles.subtitle}>{subtitle}</Text>
        <View style={authStyles.formCard}>{children}</View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
