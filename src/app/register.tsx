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
import { registerUser, type RegisterData } from '@/services/api';
import { authStyles } from '@/styles/auth.styles';

export default function RegisterScreen() {
  const router = useRouter();

  const [formData, setFormData] = useState<RegisterData>({
    name: '',
    surname: '',
    email: '',
    password: '',
    acepted_terms: 'true',
  });
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = 'El nombre es obligatorio';
    }

    if (!formData.surname.trim()) {
      newErrors.surname = 'El apellido es obligatorio';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'El correo electrónico es obligatorio';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'El correo electrónico no es válido';
    }

    if (!formData.password) {
      newErrors.password = 'La contraseña es obligatoria';
    } else if (formData.password.length < 6) {
      newErrors.password = 'La contraseña debe tener al menos 6 caracteres';
    }

    if (formData.password !== confirmPassword) {
      newErrors.confirmPassword = 'Las contraseñas no coinciden';
    }

    if (!acceptedTerms) {
      newErrors.terms = 'Debe aceptar los términos y condiciones';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleRegister = async () => {
    if (!validateForm()) {
      return;
    }

    setLoading(true);
    try {
      const response = await registerUser(formData);
      console.log('[REGISTER] Response:', response);

      Alert.alert(
        '¡Registro exitoso!',
        response.message || 'Tu cuenta ha sido creada correctamente. Inicia sesión para continuar.',
        [
          {
            text: 'OK',
            onPress: () => router.replace('/login'),
          },
        ]
      );
    } catch (error: any) {
      console.error('Error en registro:', error);

      let errorMessage = 'Ocurrió un error al registrarse. Por favor, intenta nuevamente.';

      if (error.message) {
        errorMessage = error.message;
      }

      if (error.errors) {
        const serverErrors: Record<string, string> = {};
        Object.keys(error.errors).forEach((key) => {
          serverErrors[key] = error.errors[key][0];
        });
        setErrors(serverErrors);
      }

      Alert.alert('Error', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const updateField = (field: keyof RegisterData, value: string) => {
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
    <AuthScreenLayout
      title="Crear Cuenta"
      subtitle="Completa el formulario para registrarte">
      <View style={authStyles.inputContainer}>
        <Text style={authStyles.label}>Nombre</Text>
        <TextInput
          style={[authStyles.input, errors.name && authStyles.inputError]}
          placeholder="Ingresa tu nombre"
          placeholderTextColor="#666677"
          value={formData.name}
          onChangeText={(value) => updateField('name', value)}
          editable={!loading}
        />
        {errors.name && <Text style={authStyles.errorText}>{errors.name}</Text>}
      </View>

      <View style={authStyles.inputContainer}>
        <Text style={authStyles.label}>Apellido</Text>
        <TextInput
          style={[authStyles.input, errors.surname && authStyles.inputError]}
          placeholder="Ingresa tu apellido"
          placeholderTextColor="#666677"
          value={formData.surname}
          onChangeText={(value) => updateField('surname', value)}
          editable={!loading}
        />
        {errors.surname && <Text style={authStyles.errorText}>{errors.surname}</Text>}
      </View>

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
        />
        {errors.email && <Text style={authStyles.errorText}>{errors.email}</Text>}
      </View>

      <View style={authStyles.inputContainer}>
        <Text style={authStyles.label}>Contraseña</Text>
        <TextInput
          style={[authStyles.input, errors.password && authStyles.inputError]}
          placeholder="Mínimo 6 caracteres"
          placeholderTextColor="#666677"
          value={formData.password}
          onChangeText={(value) => updateField('password', value)}
          secureTextEntry
          editable={!loading}
        />
        {errors.password && <Text style={authStyles.errorText}>{errors.password}</Text>}
      </View>

      <View style={authStyles.inputContainer}>
        <Text style={authStyles.label}>Confirmar Contraseña</Text>
        <TextInput
          style={[authStyles.input, errors.confirmPassword && authStyles.inputError]}
          placeholder="Repite tu contraseña"
          placeholderTextColor="#666677"
          value={confirmPassword}
          onChangeText={(value) => {
            setConfirmPassword(value);
            if (errors.confirmPassword) {
              setErrors((prev) => {
                const newErrors = { ...prev };
                delete newErrors.confirmPassword;
                return newErrors;
              });
            }
          }}
          secureTextEntry
          editable={!loading}
        />
        {errors.confirmPassword && (
          <Text style={authStyles.errorText}>{errors.confirmPassword}</Text>
        )}
      </View>

      <Pressable
        style={authStyles.checkboxContainer}
        onPress={() => {
          setAcceptedTerms(!acceptedTerms);
          if (errors.terms) {
            setErrors((prev) => {
              const newErrors = { ...prev };
              delete newErrors.terms;
              return newErrors;
            });
          }
        }}
        disabled={loading}>
        <View style={[authStyles.checkbox, acceptedTerms && authStyles.checkboxChecked]}>
          {acceptedTerms && <Text style={authStyles.checkmark}>✓</Text>}
        </View>
        <Text style={authStyles.checkboxLabel}>Acepto los términos y condiciones</Text>
      </Pressable>
      {errors.terms && <Text style={authStyles.errorText}>{errors.terms}</Text>}

      <Pressable
        style={[authStyles.button, loading && authStyles.buttonDisabled]}
        onPress={handleRegister}
        disabled={loading}>
        {loading ? (
          <ActivityIndicator color="#ffffff" />
        ) : (
          <Text style={authStyles.buttonText}>Registrarse</Text>
        )}
      </Pressable>

      <Pressable style={authStyles.linkContainer} onPress={() => router.back()}>
        <Text style={authStyles.linkText}>
          ¿Ya tienes una cuenta? <Text style={authStyles.linkTextBold}>Inicia sesión</Text>
        </Text>
      </Pressable>
    </AuthScreenLayout>
  );
}
