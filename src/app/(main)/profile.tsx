import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Platform,
    Pressable,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    View,
    useColorScheme,
} from 'react-native';

import { ScreenWithAds } from '@/components/screen-with-ads';
import { unlinkRevenueCatOnLogout } from '@/contexts/premium-context';
import { Colors } from '@/constants/theme';
import { getUserProgress, getUserScores, type UserProgress, type UserScores } from '@/services/api';
import { allowsDeferredLogin } from '@/utils/auth-policy';
import { storage } from '@/utils/storage';

export default function ProfileScreen() {
  const router = useRouter();
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'unspecified' ? 'light' : scheme];

  const [userName, setUserName] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [progress, setProgress] = useState<UserProgress | null>(null);
  const [scores, setScores] = useState<UserScores | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string>('');
  const [isGuestSession, setIsGuestSession] = useState(false);

  const loadUserData = async () => {
    const user = await storage.getUser();
    if (user) {
      setUserName(`${user.name} ${user.surname}`);
      setUserEmail(user.email);
    }
  };

  const fetchData = async (isRefreshing = false) => {
    if (!isRefreshing) setLoading(true);
    setError('');

    try {
      const token = await storage.getToken();
      if (!token) {
        if (allowsDeferredLogin()) {
          setIsGuestSession(true);
          setProgress(null);
          setScores(null);
          return;
        }
        router.replace('/login');
        return;
      }

      setIsGuestSession(false);

      const [progressData, scoresData] = await Promise.all([
        getUserProgress(token),
        getUserScores(token),
      ]);

      setProgress(progressData);
      setScores(scoresData);
    } catch (err: any) {
      console.error('Error al cargar datos:', err);
      setError(err.message || 'Error al cargar tus estadísticas');
      
      // Si el token es inválido, redirigir al login
      if (err.status === 401) {
        await unlinkRevenueCatOnLogout();
        await storage.logout();
        router.replace('/login');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadUserData();
    fetchData();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchData(true);
  };

  const handleLogout = () => {
    Alert.alert(
      'Cerrar Sesión',
      '¿Estás seguro que deseas cerrar sesión?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Cerrar Sesión',
          style: 'destructive',
          onPress: async () => {
            await unlinkRevenueCatOnLogout();
            await storage.logout();
            router.replace('/login');
          },
        },
      ]
    );
  };

  const calculateTotalScore = (): number => {
    if (!scores) return 0;
    return Object.values(scores).reduce((total, level) => total + level.best_score, 0);
  };

  const getCompletionPercentage = (): number => {
    if (!progress) return 0;
    const totalLevels = 6; // Ajusta según la cantidad de niveles
    return Math.round((progress.levels_completed.length / totalLevels) * 100);
  };

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.centerContent}>
          <ActivityIndicator size="large" color="#00d4ff" />
          <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
            Cargando perfil...
          </Text>
        </View>
      </View>
    );
  }

  if (isGuestSession && allowsDeferredLogin()) {
    return (
      <ScreenWithAds>
        <View style={[styles.container, styles.centerContent, { backgroundColor: colors.background }]}>
          <Text style={[styles.sectionTitle, { color: colors.text, textAlign: 'center', marginBottom: 12 }]}>
            👤 Perfil
          </Text>
          <Text style={[styles.loadingText, { color: colors.textSecondary, textAlign: 'center', paddingHorizontal: 32 }]}>
            Inicia sesión para ver tu perfil y guardar tu progreso.
          </Text>
          <Pressable
            style={[styles.logoutButton, { backgroundColor: '#00d4ff', marginTop: 24, minWidth: 200 }]}
            onPress={() => router.push('/login')}>
            <Text style={[styles.logoutButtonText, { color: '#000' }]}>Iniciar sesión</Text>
          </Pressable>
        </View>
      </ScreenWithAds>
    );
  }

  return (
    <ScreenWithAds>
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.scrollContent}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor="#00d4ff"
          colors={['#00d4ff']}
        />
      }>
      {/* Header con info del usuario */}
      <View style={styles.header}>
        <View style={styles.avatarContainer}>
          <Text style={styles.avatarText}>
            {userName.charAt(0).toUpperCase()}
          </Text>
        </View>
        <Text style={[styles.userName, { color: colors.text }]}>{userName}</Text>
        <Text style={[styles.userEmail, { color: colors.textSecondary }]}>{userEmail}</Text>
      </View>

      {/* Estadísticas Principales */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>📊 Estadísticas</Text>
        
        <View style={styles.statsGrid}>
          <View style={[styles.statCard, { backgroundColor: colors.backgroundElement }]}>
            <Text style={styles.statValue}>{calculateTotalScore()}m</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
              Puntuación Total
            </Text>
          </View>

          <View style={[styles.statCard, { backgroundColor: colors.backgroundElement }]}>
            <Text style={styles.statValue}>{progress?.levels_completed.length || 0}</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
              Niveles Completados
            </Text>
          </View>

          <View style={[styles.statCard, { backgroundColor: colors.backgroundElement }]}>
            <Text style={styles.statValue}>{progress?.total_attempts || 0}</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
              Intentos Totales
            </Text>
          </View>

          <View style={[styles.statCard, { backgroundColor: colors.backgroundElement }]}>
            <Text style={styles.statValue}>{progress?.total_distance || 0}m</Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
              Distancia Total
            </Text>
          </View>
        </View>

        {/* Barra de progreso */}
        <View style={[styles.progressContainer, { backgroundColor: colors.backgroundElement }]}>
          <View style={styles.progressHeader}>
            <Text style={[styles.progressLabel, { color: colors.text }]}>
              Progreso General
            </Text>
            <Text style={[styles.progressPercentage, { color: '#00d4ff' }]}>
              {getCompletionPercentage()}%
            </Text>
          </View>
          <View style={styles.progressBarBg}>
            <View
              style={[
                styles.progressBarFill,
                { width: `${getCompletionPercentage()}%` },
              ]}
            />
          </View>
        </View>
      </View>

      {/* Mejores Puntuaciones por Nivel */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>🏆 Mejores Puntuaciones</Text>
        
        {scores && Object.keys(scores).length > 0 ? (
          Object.entries(scores).map(([levelKey, levelData]) => {
            const levelNum = levelKey.replace('level_', '');
            return (
              <View
                key={levelKey}
                style={[styles.levelScoreCard, { backgroundColor: colors.backgroundElement }]}>
                <View style={styles.levelScoreLeft}>
                  <Text style={[styles.levelNumber, { color: colors.text }]}>
                    Nivel {levelNum}
                  </Text>
                  <Text style={[styles.levelAttempts, { color: colors.textSecondary }]}>
                    {levelData.attempts} intentos
                  </Text>
                </View>
                <View style={styles.levelScoreRight}>
                  <Text style={[styles.levelScore, { color: '#00d4ff' }]}>
                    {levelData.best_score}m
                  </Text>
                  {levelData.completed && <Text style={styles.completedBadge}>✓</Text>}
                </View>
              </View>
            );
          })
        ) : (
          <View style={[styles.emptyCard, { backgroundColor: colors.backgroundElement }]}>
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              Aún no has jugado ningún nivel
            </Text>
          </View>
        )}
      </View>

      {/* Botones de Acción */}
      <View style={styles.section}>
        <Pressable
          style={[styles.actionButton, { backgroundColor: colors.backgroundElement }]}
          onPress={() => router.push('/leaderboard')}>
          <Text style={[styles.actionButtonText, { color: colors.text }]}>
            🏆 Ver Clasificación
          </Text>
        </Pressable>

        <Pressable
          style={[styles.actionButton, { backgroundColor: colors.backgroundElement }]}
          onPress={() => router.push('/settings')}>
          <Text style={[styles.actionButtonText, { color: colors.text }]}>
            ⚙️ Configuración
          </Text>
        </Pressable>

        <Pressable
          style={[styles.logoutButton, { backgroundColor: '#ff4444' }]}
          onPress={handleLogout}>
          <Text style={styles.logoutButtonText}>Cerrar Sesión</Text>
        </Pressable>
      </View>

      {/* Espaciado inferior para tabs */}
      <View style={{ height: 40 }} />
    </ScrollView>
    </ScreenWithAds>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 20,
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 14,
  },
  header: {
    alignItems: 'center',
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingBottom: 30,
  },
  avatarContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#00d4ff',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatarText: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#000',
  },
  userName: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
  },
  section: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 16,
  },
  statCard: {
    flex: 1,
    minWidth: '47%',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#00d4ff',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    textAlign: 'center',
  },
  progressContainer: {
    padding: 16,
    borderRadius: 12,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  progressLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  progressPercentage: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  progressBarBg: {
    height: 8,
    backgroundColor: 'rgba(0, 212, 255, 0.2)',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#00d4ff',
    borderRadius: 4,
  },
  levelScoreCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
  },
  levelScoreLeft: {
    flex: 1,
  },
  levelNumber: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  levelAttempts: {
    fontSize: 12,
  },
  levelScoreRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  levelScore: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  completedBadge: {
    fontSize: 20,
    color: '#4caf50',
  },
  emptyCard: {
    padding: 24,
    borderRadius: 12,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
  },
  actionButton: {
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  logoutButton: {
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  logoutButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
