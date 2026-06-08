// Sistema de Niveles Estructurado - Geometry Dash Style

export type Difficulty = 'fácil' | 'normal' | 'difícil' | 'demonio';
export type GameMode = 'cube' | 'ship' | 'ball' | 'ufo' | 'wave';

export interface LevelTheme {
  backgroundColor: string;
  neonColor: string;
  obstacleColor: string;
  spikeColor: string;
  name: string;
}

export interface LevelConfig {
  id: number;
  name: string;
  difficulty: Difficulty;
  speed: number;             // Velocidad inicial específica para este nivel
  mode: GameMode;            // Modo con el que arranca
  theme: LevelTheme;
  lengthInBlocks: number;    // Cuántos bloques mide el nivel en total
  map: string[];             // El "plano" exacto del mapa
}

// Mapeo de caracteres a tipos de obstáculos:
// 'B' = Block (piso normal)
// 'G' = Gap (hueco de 1 bloque)
// 'GG' = Gap largo (2 bloques)
// 'S' = Spike (pincho)
// 'SS' = Doble spike
// 'P' = Slot/Platform (plataforma flotante a 2 bloques de altura)
// '-' = Espacio libre (piso continuo, sin obstáculos)

export const LEVELS: LevelConfig[] = [
  {
    id: 1,
    name: "Neon Genesis",
    difficulty: "fácil",
    speed: 220,
    mode: "cube",
    theme: {
      name: "Cyan Dream",
      backgroundColor: "#020208",
      neonColor: "#00FFD1",
      obstacleColor: "#005577",
      spikeColor: "#FF0080"
    },
    lengthInBlocks: 150,
    // Nivel inicial tutorializado: ritmo suave, huecos predecibles
    map: [
      // Inicio seguro (15 bloques)
      'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B',
      
      // Sección 1: Introducción a pinchos (20 bloques)
      'S', 'B', 'B', 'B', 'B', '-', '-', '-', '-', 'B',
      'B', 'B', 'S', 'B', 'B', 'B', 'B', '-', '-', 'B',
      
      // Sección 2: Primer hueco + slot (25 bloques)
      'B', 'B', 'B', 'B', 'G', 'P', 'G', 'B', 'B', 'B',
      'B', 'B', 'B', '-', '-', '-', '-', 'B', 'B', 'B',
      'B', 'S', 'B', 'B', 'B',
      
      // Sección 3: Ritmo de pinchos (30 bloques)
      'S', 'B', 'B', 'B', 'S', 'B', 'B', 'B', '-', '-',
      '-', '-', 'B', 'B', 'S', 'B', 'B', 'B', 'B', 'B',
      'S', 'B', 'B', 'B', '-', '-', '-', '-', 'B', 'B',
      
      // Sección 4: Desafío con slots (30 bloques)
      'B', 'B', 'GG', 'P', 'GG', 'B', 'B', 'B', 'S', 'B',
      'B', 'B', 'B', 'G', 'P', 'G', 'B', 'B', '-', '-',
      '-', '-', 'B', 'B', 'B', 'S', 'B', 'B', 'B', 'B',
      
      // Final seguro (30 bloques)
      'B', 'B', 'B', 'B', 'B', '-', '-', '-', '-', 'B',
      'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B',
      'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B'
    ]
  },
  
  {
    id: 2,
    name: "Pink Overdrive",
    difficulty: "normal",
    speed: 300,
    mode: "cube",
    theme: {
      name: "Magenta Rush",
      backgroundColor: "#0f020c",
      neonColor: "#FF0080",
      obstacleColor: "#550033",
      spikeColor: "#FFD700"
    },
    lengthInBlocks: 180,
    // Nivel medio: más velocidad, patrones más complejos
    map: [
      // Inicio rápido (10 bloques)
      'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B',
      
      // Sección 1: Escalera de pinchos (25 bloques)
      'S', 'B', 'B', 'S', 'B', 'B', 'S', 'B', 'B', '-',
      '-', '-', '-', 'B', 'B', 'SS', 'B', 'B', 'B', 'B',
      'G', 'P', 'G', 'B', 'B',
      
      // Sección 2: Doble salto forzado (30 bloques)
      'B', 'B', 'GG', 'P', 'GG', 'B', 'S', 'B', 'B', 'B',
      'G', 'P', 'G', 'B', 'B', 'S', 'B', 'B', '-', '-',
      '-', '-', 'B', 'B', 'SS', 'B', 'B', 'B', 'B', 'B',
      
      // Sección 3: Zona de slots múltiples (35 bloques)
      'GG', 'P', 'GG', 'B', 'B', 'G', 'P', 'G', 'B', 'B',
      'GG', 'P', 'GG', 'B', 'S', 'B', 'B', 'B', '-', '-',
      '-', '-', 'B', 'B', 'B', 'G', 'P', 'G', 'B', 'B',
      'B', 'S', 'B', 'B', 'B',
      
      // Sección 4: Caos de pinchos (40 bloques)
      'S', 'B', 'S', 'B', 'B', 'B', 'S', 'B', 'S', 'B',
      'B', '-', '-', '-', '-', 'B', 'B', 'SS', 'B', 'B',
      'B', 'G', 'P', 'G', 'B', 'S', 'B', 'B', 'B', 'B',
      'B', 'B', 'S', 'B', 'B', 'B', 'B', '-', '-', 'B',
      
      // Final (40 bloques)
      'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B',
      'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B',
      'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B',
      'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B'
    ]
  },
  
  {
    id: 3,
    name: "Cyber Storm",
    difficulty: "difícil",
    speed: 380,
    mode: "cube",
    theme: {
      name: "Electric Blue",
      backgroundColor: "#000a15",
      neonColor: "#00D4FF",
      obstacleColor: "#003355",
      spikeColor: "#FF3300"
    },
    lengthInBlocks: 220,
    // Nivel difícil: velocidad alta, patrones precisos, timing estricto
    map: [
      // Inicio mínimo (5 bloques)
      'B', 'B', 'B', 'B', 'B',
      
      // Sección 1: Test inmediato (30 bloques)
      'S', 'B', 'S', 'B', 'G', 'P', 'G', 'B', 'S', 'B',
      'B', 'SS', 'B', 'B', 'GG', 'P', 'GG', 'B', 'S', 'B',
      'S', 'B', 'B', '-', '-', '-', '-', 'B', 'B', 'B',
      
      // Sección 2: Slots en cadena (40 bloques)
      'G', 'P', 'G', 'B', 'G', 'P', 'G', 'B', 'G', 'P',
      'G', 'B', 'B', 'S', 'B', 'B', 'B', '-', '-', '-',
      '-', 'B', 'B', 'GG', 'P', 'GG', 'B', 'S', 'B', 'S',
      'B', 'B', 'B', 'G', 'P', 'G', 'B', 'B', 'B', 'B',
      
      // Sección 3: Infierno de pinchos (45 bloques)
      'S', 'B', 'S', 'B', 'S', 'B', 'B', 'B', 'SS', 'B',
      'B', 'B', 'S', 'B', 'S', 'B', '-', '-', '-', '-',
      'B', 'B', 'S', 'B', 'S', 'B', 'S', 'B', 'B', 'B',
      'GG', 'P', 'GG', 'B', 'S', 'B', 'B', 'B', 'B', 'B',
      'S', 'B', 'S', 'B', 'B',
      
      // Sección 4: Precisión extrema (50 bloques)
      'G', 'P', 'G', 'B', 'S', 'B', 'G', 'P', 'G', 'B',
      'S', 'B', 'B', 'B', 'GG', 'P', 'GG', 'B', 'S', 'B',
      'S', 'B', 'B', '-', '-', '-', '-', 'B', 'B', 'SS',
      'B', 'B', 'B', 'G', 'P', 'G', 'B', 'S', 'B', 'S',
      'B', 'B', 'B', 'B', 'B', 'S', 'B', 'B', 'B', 'B',
      
      // Final seguro (50 bloques)
      'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B',
      'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B',
      'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B',
      'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B',
      'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B'
    ]
  }
];

// Helper para obtener el emoji de dificultad
export function getDifficultyEmoji(difficulty: Difficulty): string {
  switch (difficulty) {
    case 'fácil': return '⭐';
    case 'normal': return '⭐⭐';
    case 'difícil': return '⭐⭐⭐';
    case 'demonio': return '😈';
  }
}

// Helper para obtener color de dificultad
export function getDifficultyColor(difficulty: Difficulty): string {
  switch (difficulty) {
    case 'fácil': return '#00FF88';
    case 'normal': return '#FFD700';
    case 'difícil': return '#FF6600';
    case 'demonio': return '#FF0033';
  }
}
