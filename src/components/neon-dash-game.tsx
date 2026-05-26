import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  ImageBackground,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  Vibration,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LEVELS, getDifficultyColor, getDifficultyEmoji } from '../constants/levels';
import { Language, translations } from '../constants/translations';
import { styles } from './neon-dash-game.styles';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// Constantes de diseño y físicas optimizadas con Delta Time
const PLAYER_SIZE = Math.min(SCREEN_HEIGHT * 0.08, 45);
const BLOCK_SIZE = PLAYER_SIZE;
const SPIKE_SIZE = PLAYER_SIZE * 0.6;
const PORTAL_WIDTH = BLOCK_SIZE * 0.8;
const PORTAL_HEIGHT = BLOCK_SIZE * 3;
const GRAVITY = 55; // Ajustado para trabajar con Delta Time por segundo
const INITIAL_GAME_SPEED = 220; // Pixeles por segundo
const MAX_GAME_SPEED = 480; 
const SPEED_INCREASE_RATE = 10; 
const GROUND_HEIGHT = SCREEN_HEIGHT * 0.3;

const JUMP_FORCES = {
  cube: -950, // Ajustado para impulsos basados en tiempo
  ship: -45,
  ball: -1000,
  ufo: -750,
  wave: 30,
};

type GameMode = 'cube' | 'ship' | 'ball' | 'ufo' | 'wave';
type ObstacleType = 'spike' | 'block' | 'platform' | 'portal' | 'gap' | 'slot';
type PortalType = 'ship' | 'ball' | 'ufo' | 'wave' | 'cube';
type GameScreen = 'MENU_PRINCIPAL' | 'SELECCION_NIVEL' | 'JUGANDO' | 'VICTORIA' | 'GAME_OVER';

interface GameObject {
  x: number;
  y: number;
  width: number;
  height: number;
  type: ObstacleType;
  portalMode?: PortalType;
  passed?: boolean;
}

interface Particle {
  id: number;
  x: Animated.Value;
  y: Animated.Value;
  opacity: Animated.Value;
}

// HUD Memoizado para evitar re-renders innecesarios
const GameHUD = React.memo(({ score, attempt, bestScore, attemptText, bestScoreText }: {
  score: number;
  attempt: number;
  bestScore: number;
  attemptText: string;
  bestScoreText: string;
}) => (
  <View style={styles.hud}>
    <Text style={styles.scoreText}>{score}m</Text>
    <Text style={styles.attemptText}>{attemptText} {attempt}</Text>
    {bestScore > 0 && (
      <Text style={styles.bestScoreHUD}>🏆 {bestScore}m</Text>
    )}
  </View>
));

export function NeonDashGame() {
  // Estados de navegación y nivel
  const [currentScreen, setCurrentScreen] = useState<GameScreen>('MENU_PRINCIPAL');
  const [currentLevelIndex, setCurrentLevelIndex] = useState(0);
  const activeLevel = LEVELS[currentLevelIndex];
  
  const [showOnboarding, setShowOnboarding] = useState(false); // Cambiado a false para pruebas directas
  const [onboardingStep, setOnboardingStep] = useState(0);
  const [gameStarted, setGameStarted] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0); // Solo para UI, se actualiza cada 5 puntos
  const [bestScore, setBestScore] = useState(0);
  const [newRecord, setNewRecord] = useState(false);
  const [practiceMode, setPracticeMode] = useState(false);
  const [currentMode, setCurrentMode] = useState<GameMode>('cube');
  const [attempt, setAttempt] = useState(0);
  const [showControls, setShowControls] = useState(true);
  const [language, setLanguage] = useState<Language>('es');
  const [visibleObjects, setVisibleObjects] = useState<GameObject[]>([]); // Solo objetos visibles

  // Refs de Estado Físico síncronos (Evitan congelamientos a 60fps)
  const playerX = useRef(SCREEN_WIDTH * 0.2);
  const playerYRaw = useRef(0);
  const playerVelocityY = useRef(0);
  const isOnGround = useRef(true);
  const isFlipped = useRef(false);
  const gameObjects = useRef<GameObject[]>([]);
  const checkpoints = useRef([]);
  const cameraOffsetX = useRef(0);
  const isPressing = useRef(false);
  const gameOverRef = useRef(false);
  const jumpCount = useRef(0);
  const currentSpeed = useRef(INITIAL_GAME_SPEED);
  const rotationAngle = useRef(0);
  const lastTime = useRef(0);
  const animationFrameId = useRef<number | undefined>(undefined);
  
  // OPTIMIZACIÓN: Score en ref para evitar re-renders
  const scoreRef = useRef(0);
  const lastScoreUpdate = useRef(0);

  // OPTIMIZACIÓN: Pool fijo de partículas (6 partículas reutilizables)
  const particlePool = useRef(
    Array.from({ length: 6 }).map(() => ({
      x: new Animated.Value(0),
      y: new Animated.Value(0),
      opacity: new Animated.Value(0),
      active: false,
    }))
  ).current;

  // Animaciones Nativas
  const playerY = useRef(new Animated.Value(0)).current;
  const playerRotation = useRef(new Animated.Value(0)).current;
  const playerScaleX = useRef(new Animated.Value(1)).current;
  const playerScaleY = useRef(new Animated.Value(1)).current;
  const backgroundScroll = useRef(new Animated.Value(0)).current;
  const gameOverOpacity = useRef(new Animated.Value(0)).current;
  const gameOverScale = useRef(new Animated.Value(0.8)).current;
  const onboardingOpacity = useRef(new Animated.Value(1)).current;
  const onboardingSlideAnim = useRef(new Animated.Value(0)).current;
  
  // OPTIMIZACIÓN: Offset de cámara animado nativamente para mover todo el mapa
  const cameraOffsetXAnimated = useRef(new Animated.Value(0)).current;

  const onboardingSlides = [
    { icon: '🎮', titleKey: 'onboardingTitle1', descKey: 'onboardingDesc1' },
    { icon: '👆', titleKey: 'onboardingTitle2', descKey: 'onboardingDesc2' },
    { icon: '🔺', titleKey: 'onboardingTitle3', descKey: 'onboardingDesc3' },
    { icon: '🏆', titleKey: 'onboardingTitle4', descKey: 'onboardingDesc4' },
  ];

  const nextOnboardingStep = () => {
    if (onboardingStep < onboardingSlides.length - 1) {
      Animated.sequence([
        Animated.timing(onboardingSlideAnim, {
          toValue: -50,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.timing(onboardingSlideAnim, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
        Animated.spring(onboardingSlideAnim, {
          toValue: 0,
          tension: 80,
          friction: 8,
          useNativeDriver: true,
        }),
      ]).start();
      setOnboardingStep(prev => prev + 1);
    } else {
      finishOnboarding();
    }
  };

  const skipOnboarding = () => {
    finishOnboarding();
  };

  const finishOnboarding = () => {
    Animated.timing(onboardingOpacity, {
      toValue: 0,
      duration: 300,
      useNativeDriver: true,
    }).start(() => {
      setShowOnboarding(false);
    });
  };

  const generateLevel = () => {
    const objects: GameObject[] = [];
    const level = activeLevel;
    let currentX = 0;

    // Procesar el mapa del nivel carácter por carácter
    for (let i = 0; i < level.map.length; i++) {
      const tile = level.map[i];
      
      switch (tile) {
        case 'B': // Block (piso normal)
          objects.push({
            x: currentX,
            y: SCREEN_HEIGHT - GROUND_HEIGHT,
            width: BLOCK_SIZE,
            height: BLOCK_SIZE,
            type: 'block',
          });
          currentX += BLOCK_SIZE;
          break;
          
        case 'G': // Gap (hueco de 1 bloque)
          objects.push({
            x: currentX,
            y: SCREEN_HEIGHT - GROUND_HEIGHT,
            width: BLOCK_SIZE,
            height: BLOCK_SIZE,
            type: 'gap',
          });
          currentX += BLOCK_SIZE;
          break;
          
        case 'GG': // Gap largo (2 bloques)
          objects.push({
            x: currentX,
            y: SCREEN_HEIGHT - GROUND_HEIGHT,
            width: BLOCK_SIZE * 2,
            height: BLOCK_SIZE,
            type: 'gap',
          });
          currentX += BLOCK_SIZE * 2;
          break;
          
        case 'S': // Spike (pincho)
          // Primero el bloque base
          objects.push({
            x: currentX,
            y: SCREEN_HEIGHT - GROUND_HEIGHT,
            width: BLOCK_SIZE,
            height: BLOCK_SIZE,
            type: 'block',
          });
          // Luego el spike encima
          objects.push({
            x: currentX,
            y: SCREEN_HEIGHT - GROUND_HEIGHT - SPIKE_SIZE,
            width: SPIKE_SIZE,
            height: SPIKE_SIZE,
            type: 'spike',
          });
          currentX += BLOCK_SIZE;
          break;
          
        case 'SS': // Doble spike
          // Bloque base
          objects.push({
            x: currentX,
            y: SCREEN_HEIGHT - GROUND_HEIGHT,
            width: BLOCK_SIZE,
            height: BLOCK_SIZE,
            type: 'block',
          });
          // Dos spikes juntos
          objects.push({
            x: currentX,
            y: SCREEN_HEIGHT - GROUND_HEIGHT - SPIKE_SIZE,
            width: SPIKE_SIZE,
            height: SPIKE_SIZE,
            type: 'spike',
          });
          objects.push({
            x: currentX + SPIKE_SIZE,
            y: SCREEN_HEIGHT - GROUND_HEIGHT - SPIKE_SIZE,
            width: SPIKE_SIZE,
            height: SPIKE_SIZE,
            type: 'spike',
          });
          currentX += BLOCK_SIZE;
          break;
          
        case 'P': // Platform/Slot (plataforma flotante)
          objects.push({
            x: currentX,
            y: SCREEN_HEIGHT - GROUND_HEIGHT - (BLOCK_SIZE * 2),
            width: BLOCK_SIZE,
            height: BLOCK_SIZE,
            type: 'slot',
          });
          currentX += BLOCK_SIZE;
          break;
          
        case '-': // Espacio vacío (sin obstáculos ni piso)
          currentX += BLOCK_SIZE;
          break;
          
        default:
          // Si no reconoce el carácter, poner un bloque por defecto
          objects.push({
            x: currentX,
            y: SCREEN_HEIGHT - GROUND_HEIGHT,
            width: BLOCK_SIZE,
            height: BLOCK_SIZE,
            type: 'block',
          });
          currentX += BLOCK_SIZE;
      }
    }

    // Portal final de victoria (marcador visual del final del nivel)
    objects.push({
      x: currentX + BLOCK_SIZE,
      y: SCREEN_HEIGHT - GROUND_HEIGHT - (BLOCK_SIZE * 2),
      width: BLOCK_SIZE,
      height: BLOCK_SIZE * 2,
      type: 'portal',
      portalMode: 'cube',
    });
    
    gameObjects.current = objects;
  };

  // OPTIMIZACIÓN: Trigger partículas usando el pool pre-asignado
  const triggerParticles = () => {
    const pY = SCREEN_HEIGHT - GROUND_HEIGHT - PLAYER_SIZE + playerYRaw.current + PLAYER_SIZE / 2;
    const pX = playerX.current + PLAYER_SIZE / 4;
    
    particlePool.forEach((particle, i) => {
      const angle = (Math.PI * 2 / 6) * i;
      const speed = 40 + Math.random() * 40;
      
      particle.x.setValue(pX);
      particle.y.setValue(pY);
      particle.opacity.setValue(1);
      particle.active = true;

      Animated.parallel([
        Animated.timing(particle.x, {
          toValue: pX + Math.cos(angle) * speed,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(particle.y, {
          toValue: pY + Math.sin(angle) * speed,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(particle.opacity, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start(() => {
        particle.active = false;
      });
    });
  };

  const handlePress = () => {
    if (!gameStarted) { startGame(); return; }
    if (gameOver) return;

    isPressing.current = true;

    switch (currentMode) {
      case 'cube':
        // Doble salto con física mejorada
        if (jumpCount.current < 2) {
          playerVelocityY.current = isFlipped.current ? -JUMP_FORCES.cube : JUMP_FORCES.cube;
          isOnGround.current = false;
          jumpCount.current++;
          triggerParticles();
          
          // Squash and stretch dinámico al saltar
          Animated.sequence([
            Animated.parallel([
              Animated.timing(playerScaleY, { toValue: 1.3, duration: 80, useNativeDriver: true }),
              Animated.timing(playerScaleX, { toValue: 0.8, duration: 80, useNativeDriver: true }),
            ]),
            Animated.parallel([
              Animated.timing(playerScaleY, { toValue: 1, duration: 100, useNativeDriver: true }),
              Animated.timing(playerScaleX, { toValue: 1, duration: 100, useNativeDriver: true }),
            ]),
          ]).start();
        }
        break;
      case 'ship':
        playerVelocityY.current += JUMP_FORCES.ship * 15;
        break;
      case 'ball':
        if (isOnGround.current) {
          isFlipped.current = !isFlipped.current;
          playerVelocityY.current = isFlipped.current ? JUMP_FORCES.ball * 0.7 : -JUMP_FORCES.ball * 0.7;
          isOnGround.current = false;
          triggerParticles();
        }
        break;
    }

    if (Platform.OS !== 'web') Vibration.vibrate(6);
  };

  const handleRelease = () => { isPressing.current = false; };

  const startGame = () => {
    setCurrentScreen('JUGANDO');
    setGameStarted(true);
    setGameOver(false);
    gameOverRef.current = false;
    setScore(0);
    scoreRef.current = 0;
    lastScoreUpdate.current = 0;
    setAttempt(prev => prev + 1);
    
    cameraOffsetX.current = 0;
    cameraOffsetXAnimated.setValue(0);
    playerYRaw.current = 0;
    playerY.setValue(0);
    playerVelocityY.current = 0;
    isOnGround.current = true;
    isFlipped.current = false;
    setCurrentMode(activeLevel.mode); // Usar el modo del nivel
    jumpCount.current = 0;
    currentSpeed.current = activeLevel.speed; // Usar velocidad del nivel
    rotationAngle.current = 0;
    playerRotation.setValue(0);
    
    // Reset animaciones del modal
    gameOverOpacity.setValue(0);
    gameOverScale.setValue(0.8);
    
    generateLevel();
    lastTime.current = Date.now();
    animationFrameId.current = requestAnimationFrame(gameLoop);
  };

  const winGame = () => {
    gameOverRef.current = true;
    if (animationFrameId.current) cancelAnimationFrame(animationFrameId.current);
    setGameStarted(false);
    setCurrentScreen('VICTORIA');
    
    // Actualizar score final desde el ref
    const finalScore = scoreRef.current;
    setScore(finalScore);

    // Verificar y actualizar mejor puntuación
    if (finalScore > bestScore) {
      setBestScore(finalScore);
      setNewRecord(true);
    } else {
      setNewRecord(false);
    }

    Animated.parallel([
      Animated.timing(gameOverOpacity, { toValue: 1, duration: 500, delay: 200, useNativeDriver: true }),
      Animated.spring(gameOverScale, { toValue: 1, tension: 50, friction: 7, delay: 200, useNativeDriver: true }),
    ]).start();

    if (Platform.OS !== 'web') Vibration.vibrate([0, 50, 50, 50, 50, 50]);
  };

  const restart = () => {
    // Reintentar el mismo nivel
    startGame();
  };

  const die = () => {
    gameOverRef.current = true;
    if (animationFrameId.current) cancelAnimationFrame(animationFrameId.current);
    setGameOver(true);
    setGameStarted(false);
    setCurrentScreen('GAME_OVER');
    
    // Actualizar score final desde el ref
    const finalScore = scoreRef.current;
    setScore(finalScore);

    // Verificar y actualizar mejor puntuación (solo en modo normal)
    if (!practiceMode && finalScore > bestScore) {
      setBestScore(finalScore);
      setNewRecord(true);
      // TODO: Aquí se enviará al endpoint cuando esté disponible
    } else {
      setNewRecord(false);
    }

    Animated.parallel([
      Animated.timing(gameOverOpacity, { toValue: 1, duration: 500, delay: 200, useNativeDriver: true }),
      Animated.spring(gameOverScale, { toValue: 1, tension: 50, friction: 7, delay: 200, useNativeDriver: true }),
    ]).start();

    if (Platform.OS !== 'web') Vibration.vibrate([0, 80, 40, 80]);
  };

  // Navegación de pantallas
  const goToLevelSelection = () => {
    setCurrentScreen('SELECCION_NIVEL');
    gameOverOpacity.setValue(0);
    gameOverScale.setValue(0.8);
  };

  const goToMenu = () => {
    setCurrentScreen('MENU_PRINCIPAL');
    gameOverOpacity.setValue(0);
    gameOverScale.setValue(0.8);
    setGameOver(false);
    gameOverRef.current = false;
  };

  const selectLevel = (index: number) => {
    setCurrentLevelIndex(index);
    setAttempt(0);
    startGame();
  };

  const nextLevel = () => {
    if (currentLevelIndex < LEVELS.length - 1) {
      setCurrentLevelIndex(prev => prev + 1);
      setAttempt(0);
      startGame();
    } else {
      // Si completó todos los niveles, volver al menú
      goToMenu();
    }
  };

  // Game Loop Ultra Fluido basado en Delta Time (60fps garantizados)
  const gameLoop = () => {
    if (gameOverRef.current) return;

    const now = Date.now();
    const dt = Math.min((now - lastTime.current) / 1000, 0.1); // Cap a 0.1s max para evitar saltos gigantes por lag
    lastTime.current = now;

    // DETECCIÓN DE VICTORIA: Si la cámara llega al final del nivel
    const LEVEL_TOTAL_WIDTH = activeLevel.lengthInBlocks * BLOCK_SIZE;
    if (cameraOffsetX.current >= LEVEL_TOTAL_WIDTH - SCREEN_WIDTH) {
      winGame();
      return;
    }

    // Aceleración suave del juego (sin superar velocidad del nivel)
    if (currentSpeed.current < MAX_GAME_SPEED) {
      currentSpeed.current += SPEED_INCREASE_RATE * dt;
    }

    // OPTIMIZACIÓN: Desplazamiento de cámara nativo
    cameraOffsetX.current += currentSpeed.current * dt;
    cameraOffsetXAnimated.setValue(-cameraOffsetX.current); // Nativo sin puente JS
    backgroundScroll.setValue(-(cameraOffsetX.current * 0.3) % SCREEN_WIDTH);

    // Gravedad y Modos
    if (currentMode === 'ship') {
      if (!isPressing.current) playerVelocityY.current += GRAVITY * 25 * dt;
    } else {
      playerVelocityY.current += (isFlipped.current ? -GRAVITY : GRAVITY) * 45 * dt;
    }

    // Actualizar Posición Y preliminar (basado en Delta Time)
    playerYRaw.current += playerVelocityY.current * dt;

    // --- CONFIGURACIÓN DE SUELO DINÁMICO ---
    let currentGroundLevel = 0; // Por defecto el suelo base
    const ceiling = -(SCREEN_HEIGHT - GROUND_HEIGHT - PLAYER_SIZE);
    const currentCamX = cameraOffsetX.current;
    const objects = gameObjects.current;
    
    let isOverGap = false;
    const hitboxMargin = PLAYER_SIZE * 0.15;
    const pL = playerX.current + hitboxMargin;
    const pR = playerX.current + PLAYER_SIZE - hitboxMargin;

    // 1. Detectar Huecos y Slots en un solo paso horizontal
    let activeSlot: GameObject | null = null;

    for (let i = 0; i < objects.length; i++) {
      const obj = objects[i];
      const objScreenX = obj.x - currentCamX;

      if (objScreenX < -obj.width || objScreenX > SCREEN_WIDTH) continue;

      if (obj.type === 'gap') {
        if (pR > objScreenX && pL < objScreenX + obj.width) {
          isOverGap = true;
        }
      }
      
      if (obj.type === 'slot') {
        // Si estamos alineados horizontalmente sobre el slot
        if (pR > objScreenX && pL < objScreenX + obj.width) {
          activeSlot = obj;
        }
      }
    }

    // 2. Si hay un slot debajo, calculamos su nivel de suelo relativo a playerYRaw
    if (activeSlot) {
      // Convertimos la Y absoluta del slot al espacio de coordenadas de playerYRaw
      const slotGroundY = activeSlot.y - PLAYER_SIZE - (SCREEN_HEIGHT - GROUND_HEIGHT - PLAYER_SIZE);
      
      // El jugador aterriza si viene cayendo y su base pasa el tope del slot
      if (playerYRaw.current >= slotGroundY - 8 && playerVelocityY.current >= 0) {
        currentGroundLevel = slotGroundY;
        isOverGap = false; // El slot tapa el hueco, estamos a salvo
      }
    }

    // 3. Resolver colisión con el Suelo Dinámico (Base o Slot)
    let landing = false;
    if (isFlipped.current) {
      if (playerYRaw.current <= ceiling) {
        playerYRaw.current = ceiling;
        playerVelocityY.current = 0;
        if (!isOnGround.current) landing = true;
        isOnGround.current = true;
        jumpCount.current = 0;
      }
    } else {
      // Si estamos sobre un hueco (y no arriba de un slot sólido), cae libremente
      if (isOverGap && currentGroundLevel === 0) {
        isOnGround.current = false;
      } else {
        // Colisión estándar contra el nivel de suelo actual (0 o la Y del slot)
        if (playerYRaw.current >= currentGroundLevel) {
          playerYRaw.current = currentGroundLevel;
          playerVelocityY.current = 0;
          if (!isOnGround.current) landing = true;
          isOnGround.current = true;
          jumpCount.current = 0;
        }
      }
    }

    // Aplicar la posición Y final calculada al elemento animado
    playerY.setValue(playerYRaw.current);

    if (landing) {
      // Efecto impacto visual al tocar suelo
      Animated.sequence([
        Animated.parallel([
          Animated.timing(playerScaleY, { toValue: 0.75, duration: 50, useNativeDriver: true }),
          Animated.timing(playerScaleX, { toValue: 1.2, duration: 50, useNativeDriver: true }),
        ]),
        Animated.parallel([
          Animated.timing(playerScaleY, { toValue: 1, duration: 70, useNativeDriver: true }),
          Animated.timing(playerScaleX, { toValue: 1, duration: 70, useNativeDriver: true }),
        ]),
      ]).start();
    }

    // Rotación fluida continua (basada en Delta Time)
    if (!isOnGround.current) {
      rotationAngle.current = (rotationAngle.current + 360 * dt * 1.5) % 360;
      playerRotation.setValue(rotationAngle.current / 360);
    } else {
      // Alinear al ángulo recto más cercano de forma fluida al rodar
      const targetRot = Math.round(rotationAngle.current / 90) * 90;
      rotationAngle.current = targetRot % 360;
      playerRotation.setValue(rotationAngle.current / 360);
    }

    // OPTIMIZACIÓN: Verificación de Obstáculos y Score usando ref
    const newVisibleObjects: GameObject[] = [];
    const pT = (SCREEN_HEIGHT - GROUND_HEIGHT - PLAYER_SIZE) + playerYRaw.current + hitboxMargin;
    const pB = (SCREEN_HEIGHT - GROUND_HEIGHT - PLAYER_SIZE) + playerYRaw.current + PLAYER_SIZE - hitboxMargin;

    for (let i = 0; i < objects.length; i++) {
      const obj = objects[i];
      const objScreenX = obj.x - currentCamX;

      // OPTIMIZACIÓN: Score en ref sin re-render
      if (objScreenX < -obj.width) {
        if (!obj.passed && obj.type !== 'gap') {
          obj.passed = true;
          scoreRef.current += 1;
          
          // Actualizar UI solo cada 5 puntos para reducir re-renders
          if (scoreRef.current - lastScoreUpdate.current >= 5) {
            setScore(scoreRef.current);
            lastScoreUpdate.current = scoreRef.current;
          }
        }
        continue;
      }
      if (objScreenX > SCREEN_WIDTH) continue;
      
      // Agregar a objetos visibles
      newVisibleObjects.push(obj);

      // Verificar colisión AABB
      if (pR > objScreenX && pL < objScreenX + obj.width && pB > obj.y && pT < obj.y + obj.height) {
        if (obj.type === 'spike') {
          // Chequeo de vértice superior del triángulo del pincho
          // Permitir pasar por arriba si está en el aire
          if (pB > obj.y + 8) { 
            die(); 
            return; 
          }
        } else if (obj.type === 'gap') {
          // Simplificado: Si el cubo cae aunque sea un poco dentro del rango del hueco, muere
          if (playerYRaw.current > 10) { 
            die();
            return;
          }
        }
      }
    }

    // Si cayó completamente abajo de la pantalla por el hueco (Culling de seguridad)
    if (playerYRaw.current > SCREEN_HEIGHT * 0.4) {
      die();
      return;
    }
    
    // OPTIMIZACIÓN: Actualizar objetos visibles solo si cambió la cantidad
    if (newVisibleObjects.length !== visibleObjects.length) {
      setVisibleObjects(newVisibleObjects);
    }

    animationFrameId.current = requestAnimationFrame(gameLoop);
  };

  useEffect(() => {
    return () => { if (animationFrameId.current) cancelAnimationFrame(animationFrameId.current); };
  }, []);

  const t = translations[language];

  // Renderizar Onboarding
  if (showOnboarding) {
    const currentSlide = onboardingSlides[onboardingStep];
    return (
      <SafeAreaView style={styles.container} edges={['left', 'right']}>
        <StatusBar hidden />
        
        {/* Fondo del Onboarding */}
        <ImageBackground 
          source={require('../../assets/images/background.png')}
          style={styles.background}
          resizeMode="cover"
        >
          <View style={styles.backgroundOverlay} />
        </ImageBackground>

        <Animated.View style={[styles.onboardingContainer, { opacity: onboardingOpacity }]}>
          {/* Botón Skip */}
          <TouchableOpacity style={styles.skipButton} onPress={skipOnboarding}>
            <Text style={styles.skipButtonText}>{t.skip}</Text>
          </TouchableOpacity>

          {/* Contenido del Slide */}
          <Animated.View 
            style={[
              styles.onboardingContent,
              {
                transform: [
                  { translateX: onboardingSlideAnim },
                  { 
                    scale: onboardingSlideAnim.interpolate({
                      inputRange: [-50, 0],
                      outputRange: [0.95, 1],
                    })
                  },
                ],
                opacity: onboardingSlideAnim.interpolate({
                  inputRange: [-50, 0],
                  outputRange: [0.5, 1],
                }),
              },
            ]}
          >
            <Text style={styles.onboardingIcon}>{currentSlide.icon}</Text>
            <Text style={styles.onboardingTitle}>{(t as any)[currentSlide.titleKey]}</Text>
            <Text style={styles.onboardingDesc}>{(t as any)[currentSlide.descKey]}</Text>
          </Animated.View>

          {/* Indicadores de Progreso */}
          <View style={styles.dotsContainer}>
            {onboardingSlides.map((_, index) => (
              <View
                key={index}
                style={[
                  styles.dot,
                  index === onboardingStep && styles.dotActive,
                ]}
              />
            ))}
          </View>

          {/* Botón Siguiente */}
          <TouchableOpacity style={styles.onboardingButton} onPress={nextOnboardingStep}>
            <Text style={styles.onboardingButtonText}>
              {onboardingStep === onboardingSlides.length - 1 ? t.getStarted : t.next}
            </Text>
          </TouchableOpacity>

          {/* Selector de idioma en onboarding */}
          <View style={styles.onboardingLanguageSelector}>
            <TouchableOpacity 
              style={[styles.langButtonSmall, language === 'es' && styles.langButtonSmallActive]}
              onPress={() => setLanguage('es')}
            >
              <Text style={[styles.langButtonSmallText, language === 'es' && styles.langButtonTextActive]}>ES</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.langButtonSmall, language === 'en' && styles.langButtonSmallActive]}
              onPress={() => setLanguage('en')}
            >
              <Text style={[styles.langButtonSmallText, language === 'en' && styles.langButtonTextActive]}>EN</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: activeLevel.theme.backgroundColor }]} edges={['left', 'right']}>
      <StatusBar hidden />
      
      {/* MENU PRINCIPAL */}
      {currentScreen === 'MENU_PRINCIPAL' && (
        <View style={styles.overlay}>
          <Text style={[styles.title, { color: activeLevel.theme.neonColor, textShadowColor: activeLevel.theme.neonColor }]}>
            NEON DASH
          </Text>
          <Text style={styles.subtitle}>Geometry Clone</Text>
          
          <TouchableOpacity 
            style={[styles.startButton, { borderColor: activeLevel.theme.neonColor }]} 
            onPress={goToLevelSelection}
          >
            <Text style={[styles.startButtonText, { color: activeLevel.theme.neonColor == '#00FFD1' ? '#000' : activeLevel.theme.neonColor }]}>
              🎮 {t.start}
            </Text>
          </TouchableOpacity>

          {bestScore > 0 && (
            <View style={styles.bestScoreContainer}>
              <Text style={styles.bestScoreLabel}>{t.bestScore}</Text>
              <Text style={styles.bestScoreValue}>🏆 {bestScore}m</Text>
            </View>
          )}

          <TouchableOpacity 
            style={[styles.button, styles.buttonSecondary]} 
            onPress={() => setShowOnboarding(true)}
          >
            <Text style={styles.buttonText}>⚙️ Tutorial</Text>
          </TouchableOpacity>

          {/* Selector de idioma */}
          <View style={styles.languageSelector}>
            <Text style={styles.languageTitle}>{t.language}</Text>
            <View style={styles.languageButtons}>
              <TouchableOpacity 
                style={[styles.langButton, language === 'es' && styles.langButtonActive]}
                onPress={() => setLanguage('es')}
              >
                <Text style={[styles.langButtonText, language === 'es' && styles.langButtonTextActive]}>ES</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.langButton, language === 'en' && styles.langButtonActive]}
                onPress={() => setLanguage('en')}
              >
                <Text style={[styles.langButtonText, language === 'en' && styles.langButtonTextActive]}>EN</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

      {/* SELECCION DE NIVEL */}
      {currentScreen === 'SELECCION_NIVEL' && (
        <View style={styles.overlay}>
          <Text style={[styles.title, { fontSize: 32, marginBottom: 10, color: activeLevel.theme.neonColor, textShadowColor: activeLevel.theme.neonColor }]}>
            📋 Selecciona Nivel
          </Text>
          
          <ScrollView style={{ width: '90%', maxHeight: '70%' }} contentContainerStyle={{ paddingVertical: 20 }}>
            {LEVELS.map((level, index) => (
              <TouchableOpacity
                key={level.id}
                style={[
                  {
                    backgroundColor: 'rgba(0, 20, 40, 0.8)',
                    borderWidth: 3,
                    borderColor: level.theme.neonColor,
                    borderRadius: 15,
                    padding: 20,
                    marginBottom: 15,
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  },
                  currentLevelIndex === index && { borderColor: '#FFD700', borderWidth: 4 }
                ]}
                onPress={() => selectLevel(index)}
              >
                <View style={{ flex: 1 }}>
                  <Text style={{ color: level.theme.neonColor, fontSize: 24, fontWeight: '900', marginBottom: 5 }}>
                    {level.name}
                  </Text>
                  <Text style={{ color: getDifficultyColor(level.difficulty), fontSize: 16, fontWeight: 'bold' }}>
                    {getDifficultyEmoji(level.difficulty)} {level.difficulty.toUpperCase()}
                  </Text>
                  <Text style={{ color: '#888', fontSize: 14, marginTop: 5 }}>
                    ⚡ Velocidad: {level.speed} | 📏 {level.lengthInBlocks} bloques
                  </Text>
                </View>
                <Text style={{ fontSize: 40 }}>▶️</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <TouchableOpacity 
            style={[styles.button, styles.buttonSecondary, { marginTop: 20 }]} 
            onPress={goToMenu}
          >
            <Text style={styles.buttonText}>⬅️ Volver</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* PANTALLA DE JUEGO */}
      {currentScreen === 'JUGANDO' && (
        <>
          {/* Fondo con Parallax Dinámico */}
          <Animated.View style={[styles.parallaxContainer, { transform: [{ translateX: backgroundScroll }] }]}>
            <ImageBackground 
              source={require('../../assets/images/background.png')}
              style={styles.background}
              resizeMode="repeat"
            >
              <View style={[styles.backgroundOverlay, { backgroundColor: activeLevel.theme.backgroundColor + 'CC' }]} />
            </ImageBackground>
            <ImageBackground 
              source={require('../../assets/images/background.png')}
              style={[styles.background, { left: SCREEN_WIDTH }]}
              resizeMode="repeat"
            >
              <View style={[styles.backgroundOverlay, { backgroundColor: activeLevel.theme.backgroundColor + 'CC' }]} />
            </ImageBackground>
          </Animated.View>

          {/* Líneas de Cuadrícula Flotantes */}
          <View style={StyleSheet.absoluteFill} pointerEvents="none">
            {[...Array(6)].map((_, i) => (
              <View key={i} style={[styles.gridLineHorizontal, { top: i * (SCREEN_HEIGHT / 6), backgroundColor: activeLevel.theme.neonColor + '22' }]} />
            ))}
          </View>

          {/* OPTIMIZACIÓN: Partículas desde el pool fijo */}
          {particlePool.map((p, i) => (
            <Animated.View
              key={i}
              style={[
                styles.particle,
                {
                  transform: [{ translateX: p.x }, { translateY: p.y }],
                  opacity: p.opacity,
                  backgroundColor: activeLevel.theme.neonColor,
                },
              ]}
            />
          ))}

          {/* Área del Juego */}
          <TouchableOpacity
            activeOpacity={1}
            style={styles.gameArea}
            onPressIn={handlePress}
            onPressOut={handleRelease}
            delayPressIn={0}
          >
          {/* OPTIMIZACIÓN: Contenedor movido con transform nativo */}
          <Animated.View
            style={{
              position: 'absolute',
              width: SCREEN_WIDTH * 10,
              height: SCREEN_HEIGHT,
              transform: [{ translateX: cameraOffsetXAnimated }],
            }}
            pointerEvents="none"
          >
            {/* OPTIMIZACIÓN: Solo renderizar objetos visibles */}
            {visibleObjects.map((obj, index) => {
              if (obj.type === 'spike') {
                return (
                  <View
                    key={`${obj.x}-${index}`}
                    style={[styles.spike, { left: obj.x, top: obj.y, borderBottomColor: activeLevel.theme.spikeColor }]}
                  />
                );
              }
              if (obj.type === 'gap') {
                return (
                  <View 
                    key={`${obj.x}-${index}`} 
                    style={[styles.gap, { left: obj.x, top: obj.y, width: obj.width, height: obj.height }]}>
                    <View style={[styles.gapWarning, { backgroundColor: activeLevel.theme.spikeColor }]} />
                  </View>
                );
              }
              if (obj.type === 'slot') {
                return (
                  <View
                    key={`${obj.x}-${index}`}
                    style={[
                      styles.slot, 
                      { 
                        left: obj.x, 
                        top: obj.y, 
                        width: obj.width, 
                        height: obj.height,
                        backgroundColor: activeLevel.theme.obstacleColor,
                        borderColor: activeLevel.theme.neonColor,
                        borderWidth: 2,
                      }
                    ]}
                  />
                );
              }
              return (
                <View
                  key={`${obj.x}-${index}`}
                  style={[
                    styles.block, 
                    { 
                      left: obj.x, 
                      top: obj.y, 
                      width: obj.width, 
                      height: obj.height,
                      backgroundColor: activeLevel.theme.obstacleColor,
                      borderColor: activeLevel.theme.neonColor,
                    }
                  ]}
                />
              );
            })}
          </Animated.View>

          {/* Jugador con Squash & Stretch */}
          {!gameOver && (
            <Animated.View
              style={[
                styles.player,
                {
                  left: playerX.current,
                  transform: [
                    { translateY: playerY },
                    { scaleX: playerScaleX },
                    { scaleY: playerScaleY },
                    {
                      rotate: playerRotation.interpolate({
                        inputRange: [0, 1],
                        outputRange: ['0deg', '360deg'],
                      }),
                    },
                    { scaleY: isFlipped.current ? -1 : 1 },
                  ],
                },
              ]}
            >
              <View style={[styles.playerInner, { backgroundColor: activeLevel.theme.neonColor }]} />
            </Animated.View>
          )}

          {/* HUD del Juego */}
          <View style={styles.hud}>
            <Text style={[styles.scoreText, { color: activeLevel.theme.neonColor, textShadowColor: activeLevel.theme.neonColor }]}>
              {score}m
            </Text>
            <Text style={styles.attemptText}>{t.attempt} {attempt}</Text>
            <Text style={{ color: '#888', fontSize: 12, fontWeight: 'bold' }}>
              {activeLevel.name} {getDifficultyEmoji(activeLevel.difficulty)}
            </Text>
          </View>

          <TouchableOpacity 
            style={[styles.settingsButton, { position: 'absolute', top: 10, left: 10 }]} 
            onPress={goToMenu}
          >
            <Text style={styles.settingsButtonText}>⬅️</Text>
          </TouchableOpacity>
        </TouchableOpacity>
      </>
      )}

      {/* PANTALLA DE VICTORIA */}
      {currentScreen === 'VICTORIA' && (
        <Animated.View 
          style={[
            styles.overlay,
            {
              opacity: gameOverOpacity,
              transform: [{ scale: gameOverScale }],
            },
          ]}
        >
          <Text style={{ fontSize: 72, marginBottom: 10 }}>🏆</Text>
          <Text style={[styles.title, { fontSize: 36, color: '#FFD700', textShadowColor: '#FFD700' }]}>
            ¡NIVEL COMPLETADO!
          </Text>
          <Text style={[styles.subtitle, { fontSize: 24, marginTop: 10, color: activeLevel.theme.neonColor }]}>
            {activeLevel.name}
          </Text>
          
          {newRecord && (
            <Text style={styles.newRecordText}>🎉 ¡NUEVO RÉCORD!</Text>
          )}
          
          <Text style={styles.finalScore}>{t.distance}: {score}m</Text>
          <Text style={styles.finalScore}>{t.attempt}s: {attempt}</Text>
          
          {currentLevelIndex < LEVELS.length - 1 ? (
            <TouchableOpacity style={styles.button} onPress={nextLevel}>
              <Text style={styles.buttonText}>▶️ Siguiente Nivel</Text>
            </TouchableOpacity>
          ) : (
            <Text style={{ color: '#FFD700', fontSize: 20, fontWeight: 'bold', marginVertical: 20 }}>
              🎊 ¡COMPLETASTE TODOS LOS NIVELES! 🎊
            </Text>
          )}
          
          <TouchableOpacity style={styles.button} onPress={restart}>
            <Text style={styles.buttonText}>🔄 Reintentar</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.button, styles.buttonSecondary]} 
            onPress={goToLevelSelection}
          >
            <Text style={styles.buttonText}>📋 Seleccionar Nivel</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.button, styles.buttonSecondary]} 
            onPress={goToMenu}
          >
            <Text style={styles.buttonText}>🏠 Menú</Text>
          </TouchableOpacity>
        </Animated.View>
      )}

      {/* PANTALLA DE GAME OVER */}
      {currentScreen === 'GAME_OVER' && (
        <Animated.View 
          style={[
            styles.overlay,
            {
              opacity: gameOverOpacity,
              transform: [{ scale: gameOverScale }],
            },
          ]}
        >
          <Text style={styles.gameOverText}>{t.crashed}</Text>
          {newRecord && (
            <Text style={styles.newRecordText}>{t.newRecord}</Text>
          )}
          <Text style={styles.finalScore}>{t.distance}: {score}m</Text>
          <Text style={styles.finalScore}>{t.attempt}s: {attempt}</Text>
          
          <TouchableOpacity style={styles.button} onPress={restart}>
            <Text style={styles.buttonText}>🔄 {t.tryAgain}</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.button, styles.buttonSecondary]} 
            onPress={goToLevelSelection}
          >
            <Text style={styles.buttonText}>📋 Seleccionar Nivel</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.button, styles.buttonSecondary]} 
            onPress={goToMenu}
          >
            <Text style={styles.buttonText}>🏠 {t.menu}</Text>
          </TouchableOpacity>
        </Animated.View>
      )}
    </SafeAreaView>
  );
}
