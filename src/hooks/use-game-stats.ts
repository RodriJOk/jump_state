import { useEffect, useRef } from 'react';

import { saveProgress, saveScore, type SaveProgressData, type SaveScoreData } from '@/services/api';
import { storage } from '@/utils/storage';

interface UseGameStatsProps {
  levelId: number;
  mode: string;
  practiceMode: boolean;
}

export function useGameStats({ levelId, mode, practiceMode }: UseGameStatsProps) {
  const sessionStartTime = useRef<number>(Date.now());
  const sessionAttempts = useRef<number>(0);

  // Guardar puntuación cuando se completa o muere
  const saveGameScore = async (score: number, completed: boolean) => {
    try {
      const token = await storage.getToken();
      if (!token || practiceMode) return; // No guardar en modo práctica

      sessionAttempts.current += 1;

      const scoreData: SaveScoreData = {
        score,
        attempts: sessionAttempts.current,
        mode,
        practice_mode: practiceMode,
      };

      const progressData: SaveProgressData = {
        completed,
        score,
        attempts: sessionAttempts.current,
        time_played: Math.floor((Date.now() - sessionStartTime.current) / 1000),
        difficulty: getDifficulty(levelId),
      };

      // Guardar en paralelo
      await Promise.all([
        saveScore(levelId, scoreData, token),
        saveProgress(levelId, progressData, token),
      ]);

      console.log('Puntuación guardada exitosamente');
    } catch (error) {
      console.error('Error al guardar puntuación:', error);
      // No mostrar error al usuario para no interrumpir el juego
    }
  };

  // Resetear contadores cuando cambia el nivel
  useEffect(() => {
    sessionStartTime.current = Date.now();
    sessionAttempts.current = 0;
  }, [levelId]);

  return {
    saveGameScore,
  };
}

// Helper para obtener la dificultad según el nivel
function getDifficulty(levelId: number): string {
  const difficulties: Record<number, string> = {
    1: 'fácil',
    2: 'normal',
    3: 'normal',
    4: 'difícil',
    5: 'difícil',
    6: 'demonio',
  };
  return difficulties[levelId] || 'normal';
}
