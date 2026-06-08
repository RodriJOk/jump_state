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
import { forgotPassword, type ForgotPasswordData } from '@/services/api';
import { authStyles } from '@/styles/auth.styles';

export default function ForgotPasswordScreen() {
  const router = useRouter();

  const [formData, setFormData] = useState<ForgotPasswordData>({
    email: '',
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [successMessage, setSuccessMessage] = useState<string>('');

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.email.trim()) {
      newErrors.email = 'El correo electrónico es obligatorio';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'El correo electrónico no es válido';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleForgotPassword = async () => {
    setSuccessMessage('');

    if (!validateForm()) {
      return;
    }

    setLoading(true);
    try {
      const response = await forgotPassword(formData);

      setSuccessMessage(response.message);
      setFormData({ email: '' });

      Alert.alert(
        'Correo enviado',
        response.message,
        [
          {
            text: 'Volver al login',
            onPress: () => router.back(),
          },
          {
            text: 'OK',
            style: 'cancel',
          },
        ]
      );
    } catch (error: any) {
      console.error('Error en recuperación de contraseña:', error);

      let errorMessage = 'Ocurrió un error al enviar el correo. Por favor, intenta nuevamente.';

      if (error.message) {
        errorMessage = error.message;
      }

      Alert.alert('Error', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const updateEmail = (value: string) => {
    setFormData({ email: value });
    setSuccessMessage('');
    if (errors.email) {
      setErrors({});
    }
  };

  return (
    <AuthScreenLayout
      title="Recuperar Contraseña"
      subtitle="Ingresa tu correo y te enviaremos un enlace para restablecerla">
      {successMessage ? (
        <View style={authStyles.successContainer}>
          <Text style={authStyles.successText}>✓ {successMessage}</Text>
        </View>
      ) : null}

      <View style={authStyles.inputContainer}>
        <Text style={authStyles.label}>Correo Electrónico</Text>
        <TextInput
          style={[authStyles.input, errors.email && authStyles.inputError]}
          placeholder="correo@ejemplo.com"
          placeholderTextColor="#666677"
          value={formData.email}
          onChangeText={updateEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          editable={!loading}
          autoComplete="email"
        />
        {errors.email && <Text style={authStyles.errorText}>{errors.email}</Text>}
      </View>

      <Pressable
        style={[authStyles.button, loading && authStyles.buttonDisabled]}
        onPress={handleForgotPassword}
        disabled={loading}>
        {loading ? (
          <ActivityIndicator color="#ffffff" />
        ) : (
          <Text style={authStyles.buttonText}>Enviar correo de recuperación</Text>
        )}
      </Pressable>

      <Pressable
        style={authStyles.linkContainer}
        onPress={() => router.back()}
        disabled={loading}>
        <Text style={authStyles.linkText}>
          ¿Recordaste tu contraseña? <Text style={authStyles.linkTextBold}>Volver al login</Text>
        </Text>
      </Pressable>
    </AuthScreenLayout>
  );
}
