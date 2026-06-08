import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    FlatList,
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
import { Colors } from '@/constants/theme';
import { getGlobalLeaderboard, getLevelLeaderboard, type LeaderboardEntry } from '@/services/api';
import { storage } from '@/utils/storage';

type LeaderboardTab = 'global' | 'level';

export default function LeaderboardScreen() {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'unspecified' ? 'light' : scheme];

  const [activeTab, setActiveTab] = useState<LeaderboardTab>('global');
  const [selectedLevel, setSelectedLevel] = useState(1);
  const [rankings, setRankings] = useState<LeaderboardEntry[]>([]);
  const [userRank, setUserRank] = useState<number>(0);
  const [totalPlayers, setTotalPlayers] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string>('');

  const fetchLeaderboard = async (isRefreshing = false) => {
    if (!isRefreshing) setLoading(true);
    setError('');

    try {
      const token = await storage.getToken();
      if (!token) {
        setError('Sesión no válida. Inicia sesión nuevamente.');
        return;
      }

      let response;
      if (activeTab === 'global') {
        response = await getGlobalLeaderboard(token, 50, 0);
      } else {
        response = await getLevelLeaderboard(selectedLevel, token, 50, 0);
      }

      setRankings(response.rankings);
      setUserRank(response.user_rank);
      setTotalPlayers(response.total_players);
    } catch (err: any) {
      console.error('Error al cargar leaderboard:', err);
      setError(err.message || 'Error al cargar la clasificación');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchLeaderboard();
  }, [activeTab, selectedLevel]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchLeaderboard(true);
  };

  const getRankEmoji = (rank: number): string => {
    if (rank === 1) return '🥇';
    if (rank === 2) return '🥈';
    if (rank === 3) return '🥉';
    return `#${rank}`;
  };

  const renderRankingItem = ({ item }: { item: LeaderboardEntry }) => (
    <View
      style={[
        styles.rankItem,
        { backgroundColor: colors.backgroundElement },
        item.rank <= 3 && styles.topRankItem,
      ]}>
      <View style={styles.rankLeft}>
        <Text style={[styles.rankNumber, { color: colors.text }]}>
          {getRankEmoji(item.rank)}
        </Text>
        <View style={styles.playerInfo}>
          <Text style={[styles.playerName, { color: colors.text }]} numberOfLines={1}>
            {item.user_name}
          </Text>
        </View>
      </View>
      <Text style={[styles.score, { color: '#00d4ff' }]}>{item.total_score}m</Text>
    </View>
  );

  const renderLevelSelector = () => {
    if (activeTab !== 'level') return null;

    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.levelSelector}
        contentContainerStyle={styles.levelSelectorContent}>
        {[1, 2, 3, 4, 5, 6].map((level) => (
          <Pressable
            key={level}
            style={[
              styles.levelButton,
              { backgroundColor: colors.backgroundElement },
              selectedLevel === level && { backgroundColor: '#00d4ff' },
            ]}
            onPress={() => setSelectedLevel(level)}>
            <Text
              style={[
                styles.levelButtonText,
                { color: colors.text },
                selectedLevel === level && { color: '#000' },
              ]}>
              Nivel {level}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
    );
  };

  return (
    <ScreenWithAds>
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>🏆 Clasificación</Text>
        {totalPlayers > 0 && (
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            {totalPlayers.toLocaleString()} jugadores
          </Text>
        )}
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        <Pressable
          style={[
            styles.tab,
            { borderBottomColor: colors.backgroundElement },
            activeTab === 'global' && { borderBottomColor: '#00d4ff' },
          ]}
          onPress={() => setActiveTab('global')}>
          <Text
            style={[
              styles.tabText,
              { color: colors.textSecondary },
              activeTab === 'global' && { color: '#00d4ff', fontWeight: 'bold' },
            ]}>
            Global
          </Text>
        </Pressable>
        <Pressable
          style={[
            styles.tab,
            { borderBottomColor: colors.backgroundElement },
            activeTab === 'level' && { borderBottomColor: '#00d4ff' },
          ]}
          onPress={() => setActiveTab('level')}>
          <Text
            style={[
              styles.tabText,
              { color: colors.textSecondary },
              activeTab === 'level' && { color: '#00d4ff', fontWeight: 'bold' },
            ]}>
            Por Nivel
          </Text>
        </Pressable>
      </View>

      {/* Level Selector */}
      {renderLevelSelector()}

      {/* User Rank Badge */}
      {userRank > 0 && !loading && (
        <View style={[styles.userRankBadge, { backgroundColor: colors.backgroundSelected }]}>
          <Text style={[styles.userRankText, { color: colors.text }]}>
            Tu posición: <Text style={styles.userRankNumber}>#{userRank}</Text>
          </Text>
        </View>
      )}

      {/* Content */}
      {loading ? (
        <View style={styles.centerContent}>
          <ActivityIndicator size="large" color="#00d4ff" />
          <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
            Cargando clasificación...
          </Text>
        </View>
      ) : error ? (
        <View style={styles.centerContent}>
          <Text style={styles.errorEmoji}>😕</Text>
          <Text style={[styles.errorText, { color: colors.text }]}>{error}</Text>
          <Pressable style={styles.retryButton} onPress={() => fetchLeaderboard()}>
            <Text style={styles.retryButtonText}>Reintentar</Text>
          </Pressable>
        </View>
      ) : rankings.length === 0 ? (
        <View style={styles.centerContent}>
          <Text style={styles.emptyEmoji}>🎮</Text>
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
            Aún no hay clasificaciones.{'\n'}¡Sé el primero en jugar!
          </Text>
        </View>
      ) : (
        <FlatList
          data={rankings}
          renderItem={renderRankingItem}
          keyExtractor={(item) => `${item.rank}-${item.user_name}`}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor="#00d4ff"
              colors={['#00d4ff']}
            />
          }
        />
      )}
    </View>
    </ScreenWithAds>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: 20,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
  },
  tabs: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    borderBottomWidth: 3,
    alignItems: 'center',
  },
  tabText: {
    fontSize: 16,
  },
  levelSelector: {
    maxHeight: 60,
    marginBottom: 12,
  },
  levelSelectorContent: {
    paddingHorizontal: 20,
    gap: 8,
  },
  levelButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    marginRight: 8,
  },
  levelButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  userRankBadge: {
    marginHorizontal: 20,
    marginBottom: 12,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  userRankText: {
    fontSize: 14,
  },
  userRankNumber: {
    fontWeight: 'bold',
    color: '#00d4ff',
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  rankItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
  },
  topRankItem: {
    borderWidth: 2,
    borderColor: '#FFD700',
  },
  rankLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  rankNumber: {
    fontSize: 18,
    fontWeight: 'bold',
    minWidth: 40,
  },
  playerInfo: {
    flex: 1,
    marginLeft: 12,
  },
  playerName: {
    fontSize: 16,
    fontWeight: '600',
  },
  score: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 14,
  },
  errorEmoji: {
    fontSize: 64,
    marginBottom: 16,
  },
  errorText: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 20,
  },
  retryButton: {
    backgroundColor: '#00d4ff',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  emptyEmoji: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
  },
});
