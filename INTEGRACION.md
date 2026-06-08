# Integración del Sistema de Puntuaciones y Estadísticas

## 📝 Resumen de Implementación

Se han creado todas las vistas y funcionalidades necesarias para interactuar con los endpoints del backend (puntos 1-4):

### ✅ Implementado:

1. **Servicio API** - [src/services/api.ts](src/services/api.ts)
   - `getUserScores()` - Obtener puntuaciones del usuario
   - `saveScore()` - Guardar puntuación de un nivel
   - `getUserProgress()` - Obtener progreso del usuario
   - `saveProgress()` - Guardar progreso de un nivel
   - `getGlobalLeaderboard()` - Clasificación global
   - `getLevelLeaderboard()` - Clasificación por nivel

2. **Pantallas**
   - [src/app/leaderboard.tsx](src/app/leaderboard.tsx) - Clasificación global y por nivel
   - [src/app/profile.tsx](src/app/profile.tsx) - Perfil y estadísticas del usuario

3. **Hooks Personalizados**
   - [src/hooks/use-game-stats.ts](src/hooks/use-game-stats.ts) - Gestión automática de puntuaciones

4. **Navegación Actualizada**
   - [src/components/app-tabs.tsx](src/components/app-tabs.tsx) - Tabs con las nuevas pantallas

---

## 🎮 Cómo Integrar en el Juego

Para integrar el guardado automático de puntuaciones en el componente del juego, sigue estos pasos:

### 1. Importar el hook en el juego

En [src/components/neon-dash-game.tsx](src/components/neon-dash-game.tsx), agrega:

\`\`\`typescript
import { useGameStats } from '@/hooks/use-game-stats';
\`\`\`

### 2. Usar el hook dentro del componente

Dentro del componente `NeonDashGame`, después de los estados existentes:

\`\`\`typescript
export function NeonDashGame() {
  // ... estados existentes ...
  const [currentLevelIndex, setCurrentLevelIndex] = useState(0);
  const activeLevel = LEVELS[currentLevelIndex];
  const [practiceMode, setPracticeMode] = useState(false);
  const [currentMode, setCurrentMode] = useState<GameMode>('cube');

  // AGREGAR ESTO:
  const { saveGameScore } = useGameStats({
    levelId: activeLevel.id,
    mode: currentMode,
    practiceMode,
  });

  // ... resto del código ...
}
\`\`\`

### 3. Llamar al guardado cuando el jugador gana

En la función `winGame()`, agregar:

\`\`\`typescript
const winGame = () => {
  gameOverRef.current = true;
  if (animationFrameId.current) cancelAnimationFrame(animationFrameId.current);
  setGameStarted(false);
  setCurrentScreen('VICTORIA');
  
  const finalScore = scoreRef.current;
  setScore(finalScore);

  // AGREGAR ESTO: Guardar puntuación cuando gana
  saveGameScore(finalScore, true);

  if (finalScore > bestScore) {
    setBestScore(finalScore);
    setNewRecord(true);
  } else {
    setNewRecord(false);
  }

  // ... resto del código ...
};
\`\`\`

### 4. Llamar al guardado cuando el jugador muere

En la función `die()`, agregar:

\`\`\`typescript
const die = () => {
  gameOverRef.current = true;
  if (animationFrameId.current) cancelAnimationFrame(animationFrameId.current);
  setGameOver(true);
  setGameStarted(false);
  setCurrentScreen('GAME_OVER');
  
  const finalScore = scoreRef.current;
  setScore(finalScore);

  // AGREGAR ESTO: Guardar puntuación cuando muere (no completado)
  saveGameScore(finalScore, false);

  if (!practiceMode && finalScore > bestScore) {
    setBestScore(finalScore);
    setNewRecord(true);
  } else {
    setNewRecord(false);
  }

  // ... resto del código ...
};
\`\`\`

---

## 🔐 Flujo de Autenticación

### Al Iniciar la App

1. El usuario debe iniciar sesión en [/login](src/app/login.tsx)
2. El token y datos del usuario se guardan en [storage](src/utils/storage.ts)
3. Se redirige a la pantalla principal del juego

### Verificación de Autenticación

Las pantallas de **Leaderboard** y **Perfil** funcionan así:
- Leaderboard global es público (no requiere autenticación)
- Leaderboard por nivel es público
- Perfil requiere autenticación (redirige a login si no hay token)
- El guardado de puntuaciones requiere autenticación

---

## 📱 Navegación de la App

La app ahora tiene 3 tabs principales:

1. **Juego** (`/`) - Pantalla principal con el juego Neon Dash
2. **Clasificación** (`/leaderboard`) - Rankings globales y por nivel
3. **Perfil** (`/profile`) - Estadísticas y datos del usuario

---

## 🎯 Características Principales

### Pantalla de Clasificación (Leaderboard)
- ✅ Clasificación global de todos los jugadores
- ✅ Clasificación por nivel específico
- ✅ Muestra posición del usuario actual
- ✅ Top 3 destacado con medallas
- ✅ Pull-to-refresh para actualizar datos
- ✅ Selector de niveles (1-6)

### Pantalla de Perfil
- ✅ Información del usuario (nombre, email)
- ✅ Estadísticas generales:
  - Puntuación total
  - Niveles completados
  - Intentos totales
  - Distancia total recorrida
- ✅ Barra de progreso general
- ✅ Mejores puntuaciones por nivel
- ✅ Indicador de niveles completados
- ✅ Botón de cerrar sesión
- ✅ Pull-to-refresh para actualizar datos

### Guardado Automático
- ✅ Se guarda al completar un nivel
- ✅ Se guarda al morir en un nivel
- ✅ No se guarda en modo práctica
- ✅ Rastrea intentos y tiempo de juego
- ✅ Actualiza progreso y puntuaciones

---

## 🔧 Próximos Pasos

Para completar la integración:

1. **Agregar el hook en el juego** (ver sección "Cómo Integrar")
2. **Probar el flujo completo**:
   - Login → Jugar → Ver puntuación guardada en Perfil
   - Ver Clasificación global y por nivel
3. **Opcional**: Agregar AsyncStorage para persistencia entre sesiones
4. **Opcional**: Agregar notificaciones cuando se rompe un récord

---

## 📝 Notas Importantes

- Las puntuaciones solo se guardan si el usuario está autenticado
- El modo práctica no guarda puntuaciones (por diseño)
- Los datos se refrescan automáticamente al entrar a cada pantalla
- Pull-to-refresh disponible en todas las pantallas con datos del servidor
- Manejo de errores transparente (no interrumpe el juego)

---

## 🐛 Manejo de Errores

- Si el token es inválido, se redirige automáticamente al login
- Los errores de red no interrumpen el juego
- Las pantallas muestran estados de carga y error apropiados
- Botones de reintentar en caso de error

---

## 🎨 Personalización

Los colores y estilos siguen el tema del juego:
- Color principal: `#00d4ff` (cyan neón)
- Fondo oscuro con alto contraste
- Diseño consistente con el estilo Geometry Dash
- Soporte para modo claro/oscuro
