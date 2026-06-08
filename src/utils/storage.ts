import type { Language } from '@/constants/translations';

// Utilidad simple para almacenar el token de autenticación y datos del usuario
// Para persistencia entre sesiones, considera instalar @react-native-async-storage/async-storage
// o expo-secure-store para un almacenamiento más seguro

interface UserData {
  id: number;
  name: string;
  surname: string;
  email: string;
}

// Valor completo del header Authorization, ej: "Bearer 7|8gabCFJS5..."
let authToken: string | null = null;
let userData: UserData | null = null;
let appLanguage: Language = 'es';
let isPremiumAccount = false;

export const storage = {
  setToken: async (token: string): Promise<void> => {
    const startTime = performance.now();
    console.log('[STORAGE] Guardando token', {
      timestamp: new Date().toISOString(),
      tokenLength: token.length,
      memoryBefore: (performance as any).memory?.usedJSHeapSize,
    });
    
    authToken = token;
    
    const endTime = performance.now();
    console.log('[STORAGE] Token guardado exitosamente', {
      duration: `${(endTime - startTime).toFixed(2)}ms`,
      memoryAfter: (performance as any).memory?.usedJSHeapSize,
    });
    // TODO: Si deseas persistencia, implementa AsyncStorage o SecureStore aquí
    // await AsyncStorage.setItem('auth_token', token);
  },

  getToken: async (): Promise<string | null> => {
    console.log('[STORAGE] Obteniendo token', {
      timestamp: new Date().toISOString(),
      tokenExists: authToken !== null,
    });
    const token = authToken;
    console.log('[STORAGE] Token obtenido', {
      hasToken: token !== null,
    });
    return token;
    // TODO: Si deseas persistencia, implementa AsyncStorage o SecureStore aquí
    // return await AsyncStorage.getItem('auth_token');
  },

  removeToken: async (): Promise<void> => {
    console.log('[STORAGE] Removiendo token');
    authToken = null;
    console.log('[STORAGE] Token removido');
    // TODO: Si deseas persistencia, implementa AsyncStorage o SecureStore aquí
    // await AsyncStorage.removeItem('auth_token');
  },

  setUser: async (user: UserData): Promise<void> => {
    const startTime = performance.now();
    console.log('[STORAGE] Guardando datos del usuario', {
      timestamp: new Date().toISOString(),
      userId: user.id,
      email: user.email,
      dataSize: JSON.stringify(user).length,
      memoryBefore: (performance as any).memory?.usedJSHeapSize,
    });
    
    userData = user;
    
    const endTime = performance.now();
    console.log('[STORAGE] Datos del usuario guardados exitosamente', {
      duration: `${(endTime - startTime).toFixed(2)}ms`,
      userId: user.id,
      memoryAfter: (performance as any).memory?.usedJSHeapSize,
    });
    // TODO: Si deseas persistencia, implementa AsyncStorage o SecureStore aquí
    // await AsyncStorage.setItem('user_data', JSON.stringify(user));
  },

  getUser: async (): Promise<UserData | null> => {
    console.log('[STORAGE] Obteniendo datos del usuario', {
      timestamp: new Date().toISOString(),
      userExists: userData !== null,
    });
    const user = userData;
    console.log('[STORAGE] Datos del usuario obtenidos', {
      hasUser: user !== null,
      userId: user?.id,
    });
    return user;
    // TODO: Si deseas persistencia, implementa AsyncStorage o SecureStore aquí
    // const data = await AsyncStorage.getItem('user_data');
    // return data ? JSON.parse(data) : null;
  },

  removeUser: async (): Promise<void> => {
    console.log('[STORAGE] Removiendo datos del usuario');
    userData = null;
    console.log('[STORAGE] Datos del usuario removidos');
    // TODO: Si deseas persistencia, implementa AsyncStorage o SecureStore aquí
    // await AsyncStorage.removeItem('user_data');
  },

  logout: async (): Promise<void> => {
    console.log('[STORAGE] Ejecutando logout');
    await storage.removeToken();
    await storage.removeUser();
    isPremiumAccount = false;
    console.log('[STORAGE] Logout completado');
  },

  setPremium: async (premium: boolean): Promise<void> => {
    isPremiumAccount = premium;
  },

  getPremium: async (): Promise<boolean> => {
    return isPremiumAccount;
  },

  isAuthenticated: async (): Promise<boolean> => {
    console.log('[STORAGE] Verificando autenticación');
    const token = await storage.getToken();
    const isAuth = token !== null;
    console.log('[STORAGE] Estado de autenticación:', {
      isAuthenticated: isAuth,
    });
    return isAuth;
  },

  setLanguage: async (language: Language): Promise<void> => {
    appLanguage = language;
  },

  getLanguage: async (): Promise<Language> => {
    return appLanguage;
  },
};
