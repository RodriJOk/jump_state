const API_BASE_URL = 'https://web-production-f463.up.railway.app/api';

/** Formato: "Bearer 7|8gabCFJS5Ji1vOpX8HeyIG6PFofaloGUFCHhDYFDfa9959ab" */
export function formatAuthorizationHeader(
  accessToken: string,
  tokenType: string = 'Bearer'
): string {
  const trimmed = accessToken.trim();
  if (/^Bearer\s+/i.test(trimmed)) {
    return trimmed;
  }
  return `${tokenType} ${trimmed}`;
}

export interface AuthUser {
  id: number;
  name: string;
  surname: string;
  email: string;
  email_verified_at: string | null;
  created_at: string;
  updated_at: string;
  acepted_terms: string | boolean;
  expo_push_token: string | null;
}

export interface RegisterData {
  name: string;
  surname: string;
  email: string;
  password: string;
  acepted_terms: 'true';
}

export interface RegisterResponse {
  message: string;
  access_token?: string;
  token_type?: string;
}

export interface LoginData {
  email: string;
  password: string;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
  user: AuthUser;
}

export interface ForgotPasswordData {
  email: string;
}

export interface ForgotPasswordResponse {
  status: string;
  message: string;
}

// Interfaces para Puntuaciones
export interface LevelScore {
  best_score: number;
  attempts: number;
  completed: boolean;
}

export interface UserScores {
  [key: string]: LevelScore; // level_1, level_2, etc.
}

export interface SaveScoreData {
  score: number;
  attempts: number;
  mode: string; // cube, ship, ball, ufo, wave
  practice_mode: boolean;
}

export interface SaveScoreResponse {
  saved: boolean;
  new_record: boolean;
  previous_best: number;
}

// Interfaces para Progreso
export interface UserProgress {
  levels_completed: number[];
  current_level: number;
  total_attempts: number;
  total_distance: number;
}

export interface SaveProgressData {
  completed: boolean;
  score: number;
  attempts: number;
  time_played: number; // segundos
  difficulty: string;
}

// Interfaces para Leaderboard
export interface LeaderboardEntry {
  rank: number;
  user_name: string;
  total_score: number;
  avatar?: string;
}

export interface LeaderboardResponse {
  rankings: LeaderboardEntry[];
  user_rank: number;
  total_players: number;
}

export interface ErrorResponse {
  message: string;
  errors?: Record<string, string[]>;
}

export async function registerUser(data: RegisterData): Promise<RegisterResponse> {
  try {
    const url = `${API_BASE_URL}/register`;
    const headers = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    };
    const body = JSON.stringify(data);

    const fetchStartTime = performance.now();
    const response = await fetch(url, {
      method: 'POST',
      headers,
      body,
    });
    const fetchEndTime = performance.now();

    const responseData = await response.json();
    console.log('[API] Response data:', responseData);
    if (!response.ok) {
      throw {
        status: response.status,
        message: responseData.message || 'Error en el registro',
        errors: responseData.errors,
      };
    }

    console.log('[API] registerUser completado exitosamente');
    return responseData;
  } catch (error: any) {
    if (error.status) {
      throw error;
    }
    console.error('[API] Error de conexión en registerUser:', error);
    throw {
      status: 500,
      message: 'Error de conexión. Por favor, verifica tu internet.',
    };
  }
}

export async function loginUser(data: LoginData): Promise<LoginResponse> {
  try {
    const startTime = performance.now();
    console.log('[API] Iniciando loginUser', {
      timestamp: new Date().toISOString(),
      email: data.email,
      memoryBefore: (performance as any).memory?.usedJSHeapSize,
    });

    const fetchStartTime = performance.now();
    console.log('[API] Iniciando fetch al endpoint /login');
    
    const response = await fetch(`${API_BASE_URL}/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(data),
    });

    const fetchEndTime = performance.now();
    console.log('[API] Fetch completado', {
      status: response.status,
      fetchDuration: `${(fetchEndTime - fetchStartTime).toFixed(2)}ms`,
    });

    const parseStartTime = performance.now();
    const responseData = await response.json();
    const parseEndTime = performance.now();
    
    console.log('[API] Response parseada', {
      parseDuration: `${(parseEndTime - parseStartTime).toFixed(2)}ms`,
      hasUser: !!responseData.user,
      hasToken: !!responseData.access_token,
    });

    if (!response.ok) {
      console.error('[API] Error en login:', {
        status: response.status,
        message: responseData.message,
      });
      throw {
        status: response.status,
        message: responseData.message || 'Error al iniciar sesión',
        errors: responseData.errors,
      };
    }

    const endTime = performance.now();
    console.log('[API] loginUser completado exitosamente', {
      totalDuration: `${(endTime - startTime).toFixed(2)}ms`,
      memoryAfter: (performance as any).memory?.usedJSHeapSize,
    });

    return responseData;
  } catch (error: any) {
    if (error.status) {
      throw error;
    }
    throw {
      status: 500,
      message: 'Error de conexión. Por favor, verifica tu internet.',
    };
  }
}

export async function forgotPassword(data: ForgotPasswordData): Promise<ForgotPasswordResponse> {
  try {
    const response = await fetch(`${API_BASE_URL}/forget_password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(data),
    });

    const responseData = await response.json();

    if (!response.ok) {
      throw {
        status: response.status,
        message: responseData.message || 'Error al enviar el correo de recuperación',
        errors: responseData.errors,
      };
    }

    return responseData;
  } catch (error: any) {
    if (error.status) {
      throw error;
    }
    throw {
      status: 500,
      message: 'Error de conexión. Por favor, verifica tu internet.',
    };
  }
}

// ============ FUNCIONES DE PUNTUACIONES ============

export async function getUserScores(token: string): Promise<UserScores> {
  try {
    const response = await fetch(`${API_BASE_URL}/user/scores`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Authorization': formatAuthorizationHeader(token),
      },
    });

    const responseData = await response.json();

    if (!response.ok) {
      throw {
        status: response.status,
        message: responseData.message || 'Error al obtener puntuaciones',
        errors: responseData.errors,
      };
    }

    return responseData;
  } catch (error: any) {
    if (error.status) {
      throw error;
    }
    throw {
      status: 500,
      message: 'Error de conexión. Por favor, verifica tu internet.',
    };
  }
}

export async function saveScore(
  levelId: number,
  data: SaveScoreData,
  token: string
): Promise<SaveScoreResponse> {
  try {
    const response = await fetch(`${API_BASE_URL}/user/scores/level/${levelId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Authorization': formatAuthorizationHeader(token),
      },
      body: JSON.stringify(data),
    });

    const responseData = await response.json();

    if (!response.ok) {
      throw {
        status: response.status,
        message: responseData.message || 'Error al guardar puntuación',
        errors: responseData.errors,
      };
    }

    return responseData;
  } catch (error: any) {
    if (error.status) {
      throw error;
    }
    throw {
      status: 500,
      message: 'Error de conexión. Por favor, verifica tu internet e intenta nuevamente.',
    };
  }
}

// ============ FUNCIONES DE PROGRESO ============

export async function getUserProgress(token: string): Promise<UserProgress> {
  try {
    const response = await fetch(`${API_BASE_URL}/user/progress`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Authorization': formatAuthorizationHeader(token),
      },
    });

    const responseData = await response.json();

    if (!response.ok) {
      throw {
        status: response.status,
        message: responseData.message || 'Error al obtener progreso',
        errors: responseData.errors,
      };
    }

    return responseData;
  } catch (error: any) {
    if (error.status) {
      throw error;
    }
    throw {
      status: 500,
      message: 'Error de conexión. Por favor, verifica tu internet e intenta nuevamente.',
    };
  }
}

export async function saveProgress(
  levelId: number,
  data: SaveProgressData,
  token: string
): Promise<void> {
  try {
    const response = await fetch(`${API_BASE_URL}/user/progress/level/${levelId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Authorization': formatAuthorizationHeader(token),
      },
      body: JSON.stringify(data),
    });

    const responseData = await response.json();

    if (!response.ok) {
      throw {
        status: response.status,
        message: responseData.message || 'Error al guardar progreso',
        errors: responseData.errors,
      };
    }

    return responseData;
  } catch (error: any) {
    if (error.status) {
      throw error;
    }
    throw {
      status: 500,
      message: 'Error de conexión. Por favor, verifica tu internet.',
    };
  }
}

// ============ FUNCIONES DE LEADERBOARD ============

export async function getGlobalLeaderboard(
  token: string,
  limit: number = 100,
  offset: number = 0
): Promise<LeaderboardResponse> {
  try {
    const response = await fetch(
      `${API_BASE_URL}/leaderboard/global?limit=${limit}&offset=${offset}`,
      {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Authorization': formatAuthorizationHeader(token),
        },
      }
    );

    const responseData = await response.json();

    if (!response.ok) {
      throw {
        status: response.status,
        message: responseData.message || 'Error al obtener clasificación',
        errors: responseData.errors,
      };
    }

    return responseData;
  } catch (error: any) {
    if (error.status) {
      throw error;
    }
    throw {
      status: 500,
      message: 'Error de conexión. Por favor, verifica tu internet.',
    };
  }
}

export async function getLevelLeaderboard(
  levelId: number,
  token: string,
  limit: number = 100,
  offset: number = 0
): Promise<LeaderboardResponse> {
  try {
    const response = await fetch(
      `${API_BASE_URL}/leaderboard/level/${levelId}?limit=${limit}&offset=${offset}`,
      {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Authorization': formatAuthorizationHeader(token),
        },
      }
    );

    const responseData = await response.json();

    if (!response.ok) {
      throw {
        status: response.status,
        message: responseData.message || 'Error al obtener clasificación del nivel',
        errors: responseData.errors,
      };
    }

    return responseData;
  } catch (error: any) {
    if (error.status) {
      throw error;
    }
    throw {
      status: 500,
      message: 'Error de conexión. Por favor, verifica tu internet.',
    };
  }
}
