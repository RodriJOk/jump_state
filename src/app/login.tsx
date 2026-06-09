import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';

import { AuthScreenLayout } from '@/components/auth-screen-layout';
import { linkRevenueCatAfterLogin } from '@/contexts/premium-context';
import { formatAuthorizationHeader, loginUser, type LoginData } from '@/services/api';
import { authStyles } from '@/styles/auth.styles';
import { storage } from '@/utils/storage';

export default function LoginScreen() {
  const router = useRouter();

  const [formData, setFormData] = useState<LoginData>({
    email: '',
    password: '',
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.email.trim()) {
      newErrors.email = 'El correo electrónico es obligatorio';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'El correo electrónico no es válido';
    }

    if (!formData.password) {
      newErrors.password = 'La contraseña es obligatoria';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleLogin = async () => {
    const handleLoginStartTime = performance.now();
    console.log('[LOGIN] Iniciando handleLogin', {
      timestamp: new Date().toISOString(),
      email: formData.email,
      memoryBefore: (performance as any).memory?.usedJSHeapSize,
    });

    console.log('[LOGIN] Validando formulario');
    if (!validateForm()) {
      console.warn('[LOGIN] Validación de formulario fallida');
      return;
    }
    console.log('[LOGIN] Formulario validado exitosamente');

    setLoading(true);
    try {
      const loginUserStartTime = performance.now();
      console.log('[LOGIN] Llamando a loginUser en api.ts');

      const response = await loginUser(formData);

      const loginUserEndTime = performance.now();
      console.log('[LOGIN] loginUser retornó', {
        duration: `${(loginUserEndTime - loginUserStartTime).toFixed(2)}ms`,
        userId: response.user.id,
        hasToken: !!response.access_token,
      });

      console.log('[LOGIN] Guardando token');
      const setTokenStartTime = performance.now();
      await storage.setToken(
        formatAuthorizationHeader(response.access_token, response.token_type)
      );
      const setTokenEndTime = performance.now();
      console.log('[LOGIN] Token guardado', {
        duration: `${(setTokenEndTime - setTokenStartTime).toFixed(2)}ms`,
      });

      console.log('[LOGIN] Guardando datos del usuario');
      const setUserStartTime = performance.now();
      await storage.setUser({
        id: response.user.id,
        name: response.user.name,
        surname: response.user.surname,
        email: response.user.email,
      });
      const setUserEndTime = performance.now();
      console.log('[LOGIN] Datos del usuario guardados', {
        duration: `${(setUserEndTime - setUserStartTime).toFixed(2)}ms`,
        userId: response.user.id,
      });

      try {
        await linkRevenueCatAfterLogin(response.user.id);
      } catch (rcError) {
        console.warn('[LOGIN] RevenueCat link error:', rcError);
      }

      console.log('[LOGIN] Navegando a pantalla principal');
      const routerStartTime = performance.now();
      router.replace('/');
      const routerEndTime = performance.now();
      console.log('[LOGIN] Router.replace ejecutado', {
        duration: `${(routerEndTime - routerStartTime).toFixed(2)}ms`,
      });

      const handleLoginEndTime = performance.now();
      console.log('[LOGIN] handleLogin completado exitosamente', {
        totalDuration: `${(handleLoginEndTime - handleLoginStartTime).toFixed(2)}ms`,
        memoryAfter: (performance as any).memory?.usedJSHeapSize,
      });
    } catch (error: any) {
      console.error('[LOGIN] Error en handleLogin:', {
        timestamp: new Date().toISOString(),
        message: error.message,
        status: error.status,
        errors: error.errors,
        stack: error.stack,
      });

      let errorMessage = 'Ocurrió un error al iniciar sesión. Por favor, intenta nuevamente.';

      if (error.message) {
        errorMessage = error.message;
      }

      Alert.alert('Error', errorMessage);
    } finally {
      setLoading(false);
      const handleLoginEndTime = performance.now();
      console.log('[LOGIN] handleLogin finalizado (finally)', {
        totalDuration: `${(handleLoginEndTime - handleLoginStartTime).toFixed(2)}ms`,
      });
    }
  };

  const updateField = (field: keyof LoginData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  return (
    <AuthScreenLayout subtitle="Ingresa tus credenciales para continuar">
      <View style={authStyles.inputContainer}>
        <Text style={authStyles.label}>Correo Electrónico</Text>
        <TextInput
          style={[authStyles.input, errors.email && authStyles.inputError]}
          placeholder="correo@ejemplo.com"
          placeholderTextColor="#666677"
          value={formData.email}
          onChangeText={(value) => updateField('email', value.toLowerCase())}
          keyboardType="email-address"
          autoCapitalize="none"
          editable={!loading}
          autoComplete="email"
        />
        {errors.email && <Text style={authStyles.errorText}>{errors.email}</Text>}
      </View>

      <View style={authStyles.inputContainer}>
        <Text style={authStyles.label}>Contraseña</Text>
        <TextInput
          style={[authStyles.input, errors.password && authStyles.inputError]}
          placeholder="Ingresa tu contraseña"
          placeholderTextColor="#666677"
          value={formData.password}
          onChangeText={(value) => updateField('password', value)}
          secureTextEntry
          editable={!loading}
          autoComplete="password"
        />
        {errors.password && <Text style={authStyles.errorText}>{errors.password}</Text>}
      </View>

      <Pressable
        style={authStyles.forgotPasswordContainer}
        onPress={() => router.push('/forgot-password')}
        disabled={loading}>
        <Text style={authStyles.forgotPasswordText}>¿Olvidaste tu contraseña?</Text>
      </Pressable>

      <Pressable
        style={[authStyles.button, loading && authStyles.buttonDisabled]}
        onPress={handleLogin}
        disabled={loading}>
        {loading ? (
          <ActivityIndicator color="#ffffff" />
        ) : (
          <Text style={authStyles.buttonText}>Iniciar Sesión</Text>
        )}
      </Pressable>

      <Pressable
        style={authStyles.linkContainer}
        onPress={() => router.push('/register')}
        disabled={loading}>
        <Text style={authStyles.linkText}>
          ¿No tienes una cuenta? <Text style={authStyles.linkTextBold}>Regístrate</Text>
        </Text>
      </Pressable>
    </AuthScreenLayout>
  );
}
