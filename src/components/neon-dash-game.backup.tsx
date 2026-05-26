import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  ImageBackground,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  Vibration,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Language, translations } from '../constants/translations';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// Constantes de diseño y físicas optimizadas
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
type ObstacleType = 'spike' | 'block' | 'platform' | 'portal' | 'gap';
type PortalType = 'ship' | 'ball' | 'ufo' | 'wave' | 'cube';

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

export function NeonDashGame() {
  const [gameStarted, setGameStarted] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [practiceMode, setPracticeMode] = useState(false);
  const [currentMode, setCurrentMode] = useState<GameMode>('cube');
  const [attempt, setAttempt] = useState(0);
  const [showControls, setShowControls] = useState(true);
  const [language, setLanguage] = useState<Language>('es');
  const [particles, setParticles] = useState<Particle[]>([]);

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

  // Animaciones Nativas
  const playerY = useRef(new Animated.Value(0)).current;
  const playerRotation = useRef(new Animated.Value(0)).current;
  const playerScaleX = useRef(new Animated.Value(1)).current;
  const playerScaleY = useRef(new Animated.Value(1)).current;
  const backgroundScroll = useRef(new Animated.Value(0)).current;
  const gameOverOpacity = useRef(new Animated.Value(0)).current;
  const gameOverScale = useRef(new Animated.Value(0.8)).current;

  const generateLevel = () => {
    const objects: GameObject[] = [];
    let currentX = SCREEN_WIDTH;

    // Suelo base continuo
    for (let i = 0; i < 300; i++) {
      if (i > 15 && Math.random() > 0.88) {
        const gapWidth = 2 + Math.floor(Math.random() * 2);
        objects.push({
          x: i * BLOCK_SIZE,
          y: SCREEN_HEIGHT - GROUND_HEIGHT,
          width: gapWidth * BLOCK_SIZE,
          height: BLOCK_SIZE,
          type: 'gap',
        });
        i += gapWidth;
      } else {
        objects.push({
          x: i * BLOCK_SIZE,
          y: SCREEN_HEIGHT - GROUND_HEIGHT,
          width: BLOCK_SIZE,
          height: BLOCK_SIZE,
          type: 'block',
        });
      }
    }

    // Obstáculos distribuidos rítmicamente
    for (let i = 0; i < 60; i++) {
      if (Math.random() > 0.4) {
        const spikeCount = 1 + Math.floor(Math.random() * 2);
        for (let j = 0; j < spikeCount; j++) {
          objects.push({
            x: currentX + j * SPIKE_SIZE * 1.1,
            y: SCREEN_HEIGHT - GROUND_HEIGHT - SPIKE_SIZE,
            width: SPIKE_SIZE,
            height: SPIKE_SIZE,
            type: 'spike',
          });
        }
        currentX += spikeCount * SPIKE_SIZE + BLOCK_SIZE * (4 + Math.random() * 3);
      } else {
        currentX += BLOCK_SIZE * 5;
      }
    }
    gameObjects.current = objects;
  };

  // Control principal - saltar/volar según el modo
  const handlePress = () => {
    if (!gameStarted) {
      startGame();
      return;
    }
    if (gameOver) return;

    isPressing.current = true;

    // Efecto de destello neón en cada toque
    animateGlow();

    switch (currentMode) {
      case 'cube':
        // Doble salto: puede saltar hasta 2 veces
        if (jumpCount.current < 2) {
          // Para el primer salto o cuando está en el suelo, usar fuerza completa
          // Para el segundo salto en el aire, mantener más flujo
          if (jumpCount.current === 0 || isOnGround.current) {
            // Primer salto: fuerza completa
            playerVelocityY.current = isFlipped.current ? -JUMP_FORCES.cube : JUMP_FORCES.cube;
          } else {
            // Segundo salto en el aire: más suave para mantener el flujo
            // Si está cayendo, dar un impulso pero no frenar tanto
            const currentVelocity = playerVelocityY.current;
            const jumpForce = isFlipped.current ? -JUMP_FORCES.cube : JUMP_FORCES.cube;
            
            // Si está cayendo (velocidad positiva en gravedad normal), dar impulso completo
            // Si está subiendo aún, añadir impulso extra más suave
            if ((currentVelocity > 0 && !isFlipped.current) || (currentVelocity < 0 && isFlipped.current)) {
              // Cayendo: dar salto completo pero más suave
              playerVelocityY.current = jumpForce * 0.9; // 90% de fuerza para más fluidez
            } else {
              // Aún subiendo: añadir impulso
              playerVelocityY.current = jumpForce * 0.85; // 85% para no ser demasiado potente
            }
          }
          
          isOnGround.current = false;
          jumpCount.current++;
          animateJump(jumpCount.current === 2); // Indicar si es el segundo salto
        }
        break;
      
      case 'ship':
        // Vuelo continuo mientras se presiona
        playerVelocityY.current += JUMP_FORCES.ship;
        break;
      
      case 'ball':
        // Invertir gravedad al tocar
        if (isOnGround.current) {
          isFlipped.current = !isFlipped.current;
          playerVelocityY.current = isFlipped.current ? JUMP_FORCES.ball : -JUMP_FORCES.ball;
          isOnGround.current = false;
        }
        break;
      
      case 'ufo':
        // Saltos pequeños en el aire
        playerVelocityY.current = isFlipped.current ? -JUMP_FORCES.ufo : JUMP_FORCES.ufo;
        break;
      
      case 'wave':
        // Movimiento diagonal continuo
        playerVelocityY.current = -JUMP_FORCES.wave;
        break;
    }

    if (Platform.OS !== 'web') {
      // Vibración más sutil en el segundo salto para no interrumpir el flujo
      if (currentMode === 'cube' && jumpCount.current === 2) {
        Vibration.vibrate(3); // Muy sutil para el segundo salto
      } else {
        Vibration.vibrate(5);
      }
    }
  };

  const handleRelease = () => {
    isPressing.current = false;
    
    if (currentMode === 'wave') {
      playerVelocityY.current = JUMP_FORCES.wave;
    }
  };

  // Animación de salto
  const animateJump = (isDoubleJump: boolean = false) => {
    // Animación más sutil en el doble salto para mantener el flujo
    const maxScale = isDoubleJump ? 1.05 : 1.1;
    const duration = isDoubleJump ? 80 : 100;
    
    Animated.sequence([
      Animated.timing(playerScale, { toValue: maxScale, duration, useNativeDriver: true }),
      Animated.timing(playerScale, { toValue: 1, duration, useNativeDriver: true }),
    ]).start();
  };

  // Animación de destello neón
  const animateGlow = () => {
    Animated.sequence([
      Animated.timing(playerGlow, { 
        toValue: 1, 
        duration: 150, 
        useNativeDriver: false // shadowRadius no soporta native driver
      }),
      Animated.timing(playerGlow, { 
        toValue: 0, 
        duration: 300, 
        useNativeDriver: false 
      }),
    ]).start();
  };

  // Crear checkpoint
  const createCheckpoint = () => {
    if (!practiceMode) return;
    
    checkpoints.current.push({
      x: cameraOffsetX.current,
      active: true,
    });
    
    if (Platform.OS !== 'web') {
      Vibration.vibrate([0, 50]);
    }
  };

  // Volver al último checkpoint
  const respawnAtCheckpoint = () => {
    if (checkpoints.current.length === 0) {
      resetToStart();
      return;
    }

    const lastCP = checkpoints.current[checkpoints.current.length - 1];
    cameraOffsetX.current = lastCP.x;
    playerY.setValue(0); // Reset translateY offset
    playerVelocityY.current = 0;
    isOnGround.current = true;
    isFlipped.current = false;
    setCurrentMode('cube');
  };

  const resetToStart = () => {
    cameraOffsetX.current = 0;
    playerY.setValue(0); // Reset translateY offset
    playerVelocityY.current = 0;
    isOnGround.current = true;
    isFlipped.current = false;
    setCurrentMode('cube');
    checkpoints.current = [];
    jumpCount.current = 0;
    currentSpeed.current = INITIAL_GAME_SPEED; // Resetear velocidad
    rotationAngle.current = 0;
    playerRotation.setValue(0);
  };

  // Obtener texto traducido
  const t = translations[language];

  // Iniciar juego
  const startGame = () => {
    setGameStarted(true);
    setGameOver(false);
    gameOverRef.current = false;
    setScore(0);
    setAttempt(prev => prev + 1);
    resetToStart();
    generateLevel();
    frameCount.current = 0;
    gameLoop();
  };

  // Reiniciar juego
  const restart = () => {
    // Resetear animaciones del modal
    gameOverOpacity.setValue(0);
    gameOverScale.setValue(0.8);
    
    // Resetear los objetos pasados para que puedan contarse de nuevo
    gameObjects.current.forEach(obj => {
      if (obj.type !== 'portal') {
        obj.passed = false;
      }
    });
    
    if (practiceMode) {
      respawnAtCheckpoint();
      setGameOver(false);
      gameOverRef.current = false;
      gameLoop();
    } else {
      setGameStarted(false);
      setGameOver(false);
      gameOverRef.current = false;
      setScore(0);
    }
  };

  // Volver al menú principal
  const goToMenu = () => {
    // Resetear animaciones del modal
    gameOverOpacity.setValue(0);
    gameOverScale.setValue(0.8);
    
    setGameStarted(false);
    setGameOver(false);
    gameOverRef.current = false;
    setScore(0);
  };

  // Verificar colisión con objeto
  const checkCollision = (obj: GameObject): boolean => {
    // Hitbox más pequeño para hacer el juego más justo (80% del tamaño)
    const hitboxMargin = PLAYER_SIZE * 0.1;
    const baseY = SCREEN_HEIGHT - GROUND_HEIGHT - PLAYER_SIZE;
    const currentYOffset = (playerY as any)._value || 0;
    const currentPlayerY = baseY + currentYOffset;
    const playerLeft = playerX.current + hitboxMargin;
    const playerRight = playerX.current + PLAYER_SIZE - hitboxMargin;
    const playerTop = currentPlayerY + hitboxMargin;
    const playerBottom = currentPlayerY + PLAYER_SIZE - hitboxMargin;

    const objScreenX = obj.x - cameraOffsetX.current;
    const objLeft = objScreenX;
    const objRight = objScreenX + obj.width;
    const objTop = obj.y;
    const objBottom = obj.y + obj.height;

    // Colisión básica AABB
    return (
      playerRight > objLeft &&
      playerLeft < objRight &&
      playerBottom > objTop &&
      playerTop < objBottom
    );
  };

  // Verificar colisión precisa con spikes (solo la punta, NO desde arriba)
  const checkSpikeCollision = (obj: GameObject): boolean => {
    const objScreenX = obj.x - cameraOffsetX.current;
    const hitboxMargin = PLAYER_SIZE * 0.1;
    const baseY = SCREEN_HEIGHT - GROUND_HEIGHT - PLAYER_SIZE;
    const currentYOffset = (playerY as any)._value || 0;
    const currentPlayerY = baseY + currentYOffset;
    const playerLeft = playerX.current + hitboxMargin;
    const playerRight = playerX.current + PLAYER_SIZE - hitboxMargin;
    const playerTop = currentPlayerY + hitboxMargin;
    const playerBottom = currentPlayerY + PLAYER_SIZE - hitboxMargin;

    // Definir el triángulo del spike
    const spikeLeft = objScreenX;
    const spikeRight = objScreenX + obj.width;
    const spikeTop = obj.y; // Punta del triángulo
    const spikeBottom = obj.y + obj.height; // Base del triángulo
    const spikeTipX = objScreenX + obj.width / 2;

    // Verificar si el jugador está en el rango horizontal del spike
    if (playerRight < spikeLeft || playerLeft > spikeRight) {
      return false;
    }

    // IMPORTANTE: Si el jugador está completamente ARRIBA del spike, no hay colisión
    // Esto permite saltar sobre los spikes
    if (playerBottom <= spikeTop + 5) { // 5px de tolerancia
      return false;
    }

    // Verificar colisión con la forma triangular del spike
    // Calcular la altura del spike en la posición X del jugador
    const playerCenterX = (playerLeft + playerRight) / 2;
    const distFromCenter = Math.abs(playerCenterX - spikeTipX);
    const maxDistFromCenter = obj.width / 2;
    
    // Si está fuera del ancho del triángulo, no colisiona
    if (distFromCenter > maxDistFromCenter) {
      return false;
    }

    // Calcular la altura del triángulo en la posición X del jugador
    // El triángulo es más angosto arriba y más ancho abajo
    const heightRatio = distFromCenter / maxDistFromCenter; // 0 en el centro, 1 en los bordes
    const spikeHeightAtPlayerX = spikeTop + (obj.height * heightRatio);

    // Colisión solo si el jugador atraviesa la línea del spike desde abajo o los lados
    return playerBottom > spikeHeightAtPlayerX && playerTop < spikeBottom;
  };

  // Muerte del jugador
  const die = () => {
    // Marcar game over de forma síncrona
    gameOverRef.current = true;
    
    // Cancelar el game loop inmediatamente
    if (animationFrameId.current) {
      cancelAnimationFrame(animationFrameId.current);
      animationFrameId.current = undefined;
    }
    
    setGameOver(true);
    
    // Efecto de explosión del jugador
    Animated.parallel([
      Animated.timing(playerScale, { toValue: 0, duration: 200, useNativeDriver: true }),
      Animated.timing(playerRotation, { 
        toValue: 1, 
        duration: 200, 
        useNativeDriver: true 
      }),
    ]).start(() => {
      playerScale.setValue(1);
      playerRotation.setValue(0);
    });

    // Animación suave del modal de game over (más lenta y transicionada)
    Animated.parallel([
      Animated.timing(gameOverOpacity, {
        toValue: 1,
        duration: 500, // Más lento
        useNativeDriver: true,
        delay: 200, // Pequeño delay después de la explosión
      }),
      Animated.spring(gameOverScale, {
        toValue: 1,
        tension: 50, // Menos tensión = más suave
        friction: 7,
        useNativeDriver: true,
        delay: 200,
      }),
    ]).start();

    if (Platform.OS !== 'web') {
      Vibration.vibrate([0, 100, 50, 100]);
    }
  };

  // Loop principal del juego
  const gameLoop = () => {
    // Verificar game over de forma síncrona
    if (gameOverRef.current) return;

    frameCount.current++;

    // Aumentar velocidad progresivamente
    if (currentSpeed.current < MAX_GAME_SPEED) {
      currentSpeed.current = Math.min(
        currentSpeed.current + SPEED_INCREASE_RATE,
        MAX_GAME_SPEED
      );
    }

    // Mover cámara (scrolling horizontal) con velocidad progresiva
    cameraOffsetX.current += currentSpeed.current;

    // Física según el modo
    if (currentMode === 'ship') {
      // La nave tiene física de vuelo
      if (!isPressing.current) {
        playerVelocityY.current += GRAVITY * 0.5; // Gravedad reducida
      }
    } else if (currentMode === 'wave') {
      // La ola se mueve en diagonal continua
      // La velocidad Y ya está controlada por el input
    } else {
      // Modos con gravedad normal (cube, ball, ufo)
      if (isFlipped.current) {
        playerVelocityY.current -= GRAVITY; // Gravedad invertida
      } else {
        playerVelocityY.current += GRAVITY;
      }
    }

    // Obtener posición Y actual (offset desde la posición base)
    let currentYOffset = 0;
    (playerY as any)._value !== undefined ? currentYOffset = (playerY as any)._value : currentYOffset = 0;
    
    // Actualizar posición Y (offset)
    const newYOffset = currentYOffset + playerVelocityY.current;
    playerY.setValue(newYOffset);

    // Límites de pantalla (relativos a la posición base)
    const groundLevel = 0; // Posición base (sin offset)
    const ceiling = -(SCREEN_HEIGHT - GROUND_HEIGHT - PLAYER_SIZE); // Offset negativo hacia arriba

    // Detectar suelo/techo
    isOnGround.current = false;

    if (isFlipped.current) {
      // Gravedad invertida
      if (newYOffset <= ceiling) {
        playerY.setValue(ceiling);
        playerVelocityY.current = 0;
        isOnGround.current = true;
        jumpCount.current = 0; // Resetear contador de saltos
      }
    } else {
      // Gravedad normal
      if (newYOffset >= groundLevel) {
        playerY.setValue(groundLevel);
        playerVelocityY.current = 0;
        isOnGround.current = true;
        jumpCount.current = 0; // Resetear contador de saltos
      }
    }

    // Rotación del jugador suave (para el modo cube)
    if (currentMode === 'cube' && !isOnGround.current) {
      rotationAngle.current = (rotationAngle.current + 5) % 360;
      playerRotation.setValue(rotationAngle.current / 360);
    } else if (currentMode === 'ball') {
      rotationAngle.current = (rotationAngle.current + 8) % 360;
      playerRotation.setValue(rotationAngle.current / 360);
    } else if (isOnGround.current) {
      // Resetear rotación al tocar el suelo
      rotationAngle.current = 0;
      playerRotation.setValue(0);
    }

    // Verificar colisiones y portales
    gameObjects.current.forEach((obj) => {
      const objScreenX = obj.x - cameraOffsetX.current;
      
      // Solo verificar objetos visibles
      if (objScreenX < -obj.width || objScreenX > SCREEN_WIDTH + 100) return;

      if (checkCollision(obj)) {
        if (obj.type === 'portal' && obj.portalMode) {
          // Cambiar modo
          if (!obj.passed) {
            setCurrentMode(obj.portalMode);
            isFlipped.current = false;
            obj.passed = true;
            
            if (Platform.OS !== 'web') {
              Vibration.vibrate(15);
            }
          }
        } else if (obj.type === 'spike') {
          // Muerte instantánea con detección precisa del spike
          // Solo muere si toca el spike, puede pasar por encima
          if (checkSpikeCollision(obj)) {
            die();
            return; // Detener procesamiento de más objetos
          }
        }
        // Los bloques del suelo no causan muerte, solo sirven como plataforma
      }

      // Contar progreso (solo si el juego no ha terminado)
      if (!gameOverRef.current && !obj.passed && obj.type !== 'portal' && obj.type !== 'gap' && objScreenX < playerX.current) {
        obj.passed = true;
        setScore(prev => prev + 1);
      }
    });
    
    // Verificar si el jugador cayó en un gap (solo si está cayendo, no saltando)
    if (!gameOverRef.current && playerVelocityY.current > 0) { // Solo si está cayendo hacia abajo
      const playerCenterX = playerX.current + PLAYER_SIZE / 2;
      const baseY = SCREEN_HEIGHT - GROUND_HEIGHT - PLAYER_SIZE;
      const currentYOffset = (playerY as any)._value || 0;
      const currentPlayerY = baseY + currentYOffset;
      
      // Solo verificar si está cerca del nivel del suelo
      if (currentPlayerY >= baseY) {
        let isOverGap = false;
        
        // Buscar si hay un gap bajo el jugador
        for (const obj of gameObjects.current) {
          if (obj.type === 'gap') {
            const objScreenX = obj.x - cameraOffsetX.current;
            const gapLeft = objScreenX;
            const gapRight = objScreenX + obj.width;
            
            // Verificar si el centro del jugador está sobre el gap
            if (playerCenterX >= gapLeft && playerCenterX <= gapRight) {
              isOverGap = true;
              break;
            }
          }
        }
        
        // Si está sobre un gap y ha caído más allá del nivel del suelo, muere
        if (isOverGap && currentPlayerY > baseY + 10) {
          die();
          return;
        }
      }
    }

    // Solo programar el siguiente frame si el juego no ha terminado
    if (!gameOverRef.current) {
      animationFrameId.current = requestAnimationFrame(gameLoop);
    }
  };

  // Limpiar al desmontar
  useEffect(() => {
    return () => {
      if (animationFrameId.current) {
        cancelAnimationFrame(animationFrameId.current);
      }
    };
  }, []);

  // Renderizar objetos del juego
  const renderGameObjects = () => {
    return gameObjects.current.map((obj, index) => {
      const screenX = obj.x - cameraOffsetX.current;
      
      // Culling - no renderizar objetos fuera de pantalla
      if (screenX < -obj.width - 100 || screenX > SCREEN_WIDTH + 100) return null;

      let color = '#00FFD1';
      let Component = View;
      
      if (obj.type === 'spike') {
        color = '#FF0080';
        return (
          <View
            key={index}
            style={[
              styles.spike,
              {
                left: screenX,
                top: obj.y,
                width: obj.width,
                height: obj.height,
                borderBottomColor: color,
              },
            ]}
          />
        );
      } else if (obj.type === 'portal') {
        const portalColors: Record<PortalType, string> = {
          ship: '#00FFFF',
          ball: '#FF00FF',
          ufo: '#FFFF00',
          wave: '#00FF00',
          cube: '#00FFD1',
        };
        color = obj.portalMode ? portalColors[obj.portalMode] : '#FFFFFF';
        
        return (
          <View
            key={index}
            style={[
              styles.portal,
              {
                left: screenX,
                top: obj.y,
                width: obj.width,
                height: obj.height,
                borderColor: color,
                shadowColor: color,
              },
            ]}
          >
            <Text style={[styles.portalText, { color }]}>
              {obj.portalMode?.toUpperCase().slice(0, 1)}
            </Text>
          </View>
        );
      } else if (obj.type === 'platform') {
        color = '#8B00FF';
      } else if (obj.type === 'gap') {
        // Renderizar el gap como advertencia visual (bloques rotos)
        return (
          <View
            key={index}
            style={[
              styles.gap,
              {
                left: screenX,
                top: obj.y,
                width: obj.width,
                height: obj.height,
              },
            ]}
          >
            <View style={styles.gapWarning} />
          </View>
        );
      } else {
        color = '#00FFD1';
      }

      return (
        <View
          key={index}
          style={[
            styles.block,
            {
              left: screenX,
              top: obj.y,
              width: obj.width,
              height: obj.height,
              backgroundColor: color,
              borderColor: color,
              shadowColor: color,
            },
          ]}
        />
      );
    });
  };

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right']}>
      <StatusBar hidden={true} />
      
      {/* Fondo con imagen y líneas de cuadrícula */}
      <ImageBackground 
        source={require('../../assets/images/background.png')}
        style={styles.background}
        resizeMode="cover"
      >
        {/* Overlay oscuro para mantener la estética neón */}
        <View style={styles.backgroundOverlay} />
        
        {/* Líneas verticales */}
        {[...Array(15)].map((_, i) => (
          <View
            key={`v-${i}`}
            style={[
              styles.gridLineVertical,
              { left: i * (SCREEN_WIDTH / 15) },
            ]}
          />
        ))}
        {/* Líneas horizontales para más profundidad */}
        {[...Array(8)].map((_, i) => (
          <View
            key={`h-${i}`}
            style={[
              styles.gridLineHorizontal,
              { top: i * (SCREEN_HEIGHT / 8) },
            ]}
          />
        ))}
      </ImageBackground>

      {/* HUD */}
      <View style={styles.hud}>
        <View style={styles.hudLeft}>
          <Text style={styles.modeText}>{currentMode.toUpperCase()}</Text>
          <Text style={styles.scoreText}>{score}m</Text>
          <Text style={styles.attemptText}>{t.attempt} {attempt}</Text>
        </View>
        {practiceMode && (
          <TouchableOpacity style={styles.checkpointButton} onPress={createCheckpoint}>
            <Text style={styles.checkpointButtonText}>{t.checkpoint}</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Área de juego */}
      <TouchableOpacity
        activeOpacity={1}
        style={styles.gameArea}
        onPressIn={handlePress}
        onPressOut={handleRelease}
        delayPressIn={0}
      >
        {/* Objetos del juego */}
        {renderGameObjects()}

        {/* Jugador */}
        {gameStarted && !gameOver && (
          <Animated.View
            style={[
              styles.player,
              {
                left: playerX.current,
                transform: [
                  { translateY: playerY },
                  { scale: playerScale },
                  { 
                    rotate: playerRotation.interpolate({
                      inputRange: [0, 1],
                      outputRange: ['0deg', '360deg'],
                    })
                  },
                  { scaleY: isFlipped.current ? -1 : 1 },
                ],
              },
            ]}
          >
            <Animated.View 
              style={[
                styles.playerInner,
                {
                  shadowRadius: playerGlow.interpolate({
                    inputRange: [0, 1],
                    outputRange: [25, 50], // De glow normal a intenso
                  }),
                  elevation: playerGlow.interpolate({
                    inputRange: [0, 1],
                    outputRange: [15, 30],
                  }),
                },
              ]} 
            />
          </Animated.View>
        )}

        {/* Indicadores de control */}
        {gameStarted && !gameOver && showControls && (
          <View style={styles.controlHint}>
            <Text style={styles.controlHintText}>{t.tapHold}</Text>
          </View>
        )}

        {/* Pantalla de inicio */}
        {!gameStarted && (
          <View style={styles.overlay}>
            <Text style={styles.title}>{t.title}</Text>
            <Text style={styles.subtitle}>{t.subtitle}</Text>
            
            <View style={styles.modeSelector}>
              <TouchableOpacity 
                style={[styles.modeButton, !practiceMode && styles.modeButtonActive]}
                onPress={() => setPracticeMode(false)}
              >
                <Text style={styles.modeButtonText}>{t.normal}</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.modeButton, practiceMode && styles.modeButtonActive]}
                onPress={() => setPracticeMode(true)}
              >
                <Text style={styles.modeButtonText}>{t.practice}</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={styles.startButton} onPress={startGame}>
              <Text style={styles.startButtonText}>{t.start}</Text>
            </TouchableOpacity>

            <View style={styles.modesInfo}>
              <Text style={styles.modesTitle}>{t.controls}</Text>
              <Text style={styles.modesText}>{t.doubleJump}</Text>
              <Text style={styles.modesText}>{t.avoidSpikes}</Text>
              <Text style={styles.modesText}>{t.jumpOver}</Text>
              <Text style={styles.modesText}>{t.jumpGaps}</Text>
            </View>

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

        {/* Pantalla de Game Over */}
        {gameOver && (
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
            <Text style={styles.finalScore}>{t.distance}: {score}m</Text>
            <Text style={styles.finalScore}>{t.mode}: {currentMode.toUpperCase()}</Text>
            <TouchableOpacity style={styles.button} onPress={restart}>
              <Text style={styles.buttonText}>
                {practiceMode ? t.respawn : t.tryAgain}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.button, styles.buttonSecondary]} 
              onPress={goToMenu}
            >
              <Text style={styles.buttonText}>{t.menu}</Text>
            </TouchableOpacity>
          </Animated.View>
        )}
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000', // Negro puro para máximo contraste
  },
  background: {
    ...StyleSheet.absoluteFillObject,
  },
  backgroundOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 8, 20, 0.75)', // Overlay oscuro semi-transparente para mantener el estilo neón
  },
  gridLineVertical: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 2,
    backgroundColor: '#00FFD1',
    opacity: 0.15, // Más visible
    shadowColor: '#00FFD1',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 8,
  },
  gridLineHorizontal: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: '#00FFD1',
    opacity: 0.1,
    shadowColor: '#00FFD1',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 5,
  },
  gameArea: {
    flex: 1,
  },
  hud: {
    position: 'absolute',
    top: 10,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: 15,
    zIndex: 100,
  },
  hudLeft: {
    alignItems: 'flex-start',
  },
  modeText: {
    color: '#00FFD1',
    fontSize: 18,
    fontWeight: 'bold',
    textShadowColor: '#00FFD1',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 15,
  },
  scoreText: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: 'bold',
    textShadowColor: '#00FFD1',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 12,
  },
  attemptText: {
    color: '#888',
    fontSize: 12,
    marginTop: 2,
  },
  checkpointButton: {
    backgroundColor: '#FFD700',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#FFA500',
  },
  checkpointButtonText: {
    color: '#000',
    fontSize: 14,
    fontWeight: 'bold',
  },
  controlHint: {
    position: 'absolute',
    bottom: '30%',
    alignSelf: 'center',
  },
  controlHintText: {
    color: '#00FFD1',
    fontSize: 18,
    fontWeight: 'bold',
    opacity: 0.7,
    textShadowColor: '#00FFD1',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 15,
  },
  player: {
    position: 'absolute',
    top: SCREEN_HEIGHT - GROUND_HEIGHT - PLAYER_SIZE, // Posición base fija
    width: PLAYER_SIZE,
    height: PLAYER_SIZE,
  },
  playerInner: {
    width: '100%',
    height: '100%',
    backgroundColor: '#00FFD1',
    borderRadius: 8,
    borderWidth: 4,
    borderColor: '#00FFFF',
    shadowColor: '#00FFD1',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 25, // Glow más intenso
    elevation: 15,
  },
  block: {
    position: 'absolute',
    borderWidth: 3,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 15, // Glow más intenso
    elevation: 10,
  },
  spike: {
    position: 'absolute',
    width: 0,
    height: 0,
    backgroundColor: 'transparent',
    borderStyle: 'solid',
    borderLeftWidth: SPIKE_SIZE / 2,
    borderRightWidth: SPIKE_SIZE / 2,
    borderBottomWidth: SPIKE_SIZE,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    shadowColor: '#FF0080',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 20, // Glow rojo intenso
    elevation: 10,
  },
  portal: {
    position: 'absolute',
    borderWidth: 3,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 20,
    elevation: 15,
    opacity: 0.7,
  },
  portalText: {
    fontSize: 32,
    fontWeight: 'bold',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.92)', // Negro más puro
    paddingHorizontal: 30,
  },
  title: {
    fontSize: Math.min(SCREEN_HEIGHT * 0.12, 48),
    fontWeight: 'bold',
    color: '#00FFFF',
    textShadowColor: '#00FFD1',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 35, // Glow más intenso
    marginBottom: 10,
    letterSpacing: 3,
  },
  subtitle: {
    fontSize: Math.min(SCREEN_HEIGHT * 0.05, 20),
    color: '#FF00FF',
    textShadowColor: '#FF00FF',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 25, // Glow más intenso
    marginBottom: 30,
    fontWeight: '600',
  },
  modeSelector: {
    flexDirection: 'row',
    gap: 15,
    marginBottom: 25,
  },
  modeButton: {
    paddingHorizontal: 25,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#444',
    backgroundColor: '#0a0a14',
  },
  modeButtonActive: {
    borderColor: '#00FFD1',
    backgroundColor: '#00FFD1',
    shadowColor: '#00FFD1',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 15,
    elevation: 10,
  },
  modeButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  startButton: {
    backgroundColor: '#00FFD1',
    paddingHorizontal: 50,
    paddingVertical: 18,
    borderRadius: 15,
    marginBottom: 25,
    shadowColor: '#00FFD1',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 30, // Glow más intenso
    elevation: 15,
    borderWidth: 4,
    borderColor: '#00FFFF',
  },
  startButtonText: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#ffffff',
    letterSpacing: 2,
  },
  modesInfo: {
    alignItems: 'flex-start',
    marginTop: 10,
  },
  modesTitle: {
    color: '#00FFD1',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
    textShadowColor: '#00FFD1',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  modesText: {
    color: '#CCCCCC',
    fontSize: 13,
    marginBottom: 5,
  },
  gameOverText: {
    fontSize: Math.min(SCREEN_HEIGHT * 0.1, 44),
    fontWeight: 'bold',
    color: '#FF0080',
    textShadowColor: '#FF0080',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 35, // Glow más intenso
    marginBottom: 25,
    letterSpacing: 2,
  },
  finalScore: {
    fontSize: 20,
    color: '#00FFD1',
    textShadowColor: '#00FFD1',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 18,
    marginBottom: 10,
    fontWeight: '600',
  },
  button: {
    marginTop: 15,
    paddingHorizontal: 45,
    paddingVertical: 16,
    backgroundColor: '#FF00FF',
    borderRadius: 15,
    shadowColor: '#FF00FF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 25, // Glow más intenso
    elevation: 12,
    borderWidth: 4,
    borderColor: '#FF00FF',
    minWidth: 160,
  },
  buttonSecondary: {
    backgroundColor: '#444',
    borderColor: '#666',
    shadowColor: '#666',
  },
  buttonText: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#FFFFFF',
    textAlign: 'center',
    letterSpacing: 1,
  },
  gap: {
    position: 'absolute',
    backgroundColor: 'transparent',
  },
  gapWarning: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 6,
    backgroundColor: '#FF6B00',
    shadowColor: '#FF6B00',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 18, // Glow más intenso para advertencia
    elevation: 8,
  },
  languageSelector: {
    marginTop: 20,
    alignItems: 'center',
  },
  languageTitle: {
    color: '#00FFD1',
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 10,
    textShadowColor: '#00FFD1',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  languageButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  langButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#444',
    backgroundColor: '#0a0a14',
    minWidth: 60,
  },
  langButtonActive: {
    borderColor: '#FF00FF',
    backgroundColor: '#FF00FF',
    shadowColor: '#FF00FF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 12,
    elevation: 8,
  },
  langButtonText: {
    color: '#AAA',
    fontSize: 14,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  langButtonTextActive: {
    color: '#FFF',
  },
});
