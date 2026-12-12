// ─────────────────────────────────────────────────────────────────────────────
// EcoLoop User — services/api.ts  (VERSION CORRIGÉE)
// ─────────────────────────────────────────────────────────────────────────────

import AsyncStorage from '@react-native-async-storage/async-storage';
import type {
  User,
  RecyclingRequest,
  Reward,
  PartnerStore,
  RedeemResult,
  CollectionPoint,
  AppNotification,
  AIAnalysisResult,
} from '../constants/types';
import { API_BASE_URL } from '../constants/config';
export { API_BASE_URL };

// ─────────────────────────────────────────────────────────────────────────────
// 👉 L'URL de l'API est centralisée dans constants/config.ts
// ─────────────────────────────────────────────────────────────────────────────

// ─────────────────────────────────────────────────────────────────────────────

const KEYS = {
  TOKEN:   'ecoloop_access_token',
  REFRESH: 'ecoloop_refresh_token',
} as const;

// ── HELPER HTTP (JSON + Auth + Auto-Refresh) ──────────────────────────────────
async function http<T>(path: string, options: RequestInit = {}, authenticated = true): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (authenticated) {
    const token = await AsyncStorage.getItem(KEYS.TOKEN);
    if (token) headers['Authorization'] = `Bearer ${token}`;
  }

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });
    const data = await response.json().catch(() => ({}));

    if (response.status === 401 && data.code === 'TOKEN_EXPIRED') {
      const refreshed = await _refreshToken();
      if (refreshed) {
        const newToken = await AsyncStorage.getItem(KEYS.TOKEN);
        headers['Authorization'] = `Bearer ${newToken}`;
        const retry = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });
        return retry.json();
      }
    }

    if (!response.ok) throw { status: response.status, message: data.error || data.message || 'Erreur serveur', ...data };
    return data as T;
  } catch (error: any) {
    if (!error.status) throw { message: 'Connexion impossible au serveur. Vérifiez que le backend est démarré.' };
    throw error;
  }
}

async function _refreshToken(): Promise<boolean> {
  try {
    const refresh = await AsyncStorage.getItem(KEYS.REFRESH);
    if (!refresh) return false;
    const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: refresh }),
    });
    const data = await res.json();
    if (data.success && data.token) {
      await AsyncStorage.setItem(KEYS.TOKEN, data.token);
      return true;
    }
    return false;
  } catch { return false; }
}

// ── AUTHENTIFICATION ──────────────────────────────────────────────────────────

export const loginUser = async (params: { phone: string; pin: string }) => {
  const data = await http<{ success: boolean; user: User; token: string; refreshToken: string; error?: string }>(
    '/auth/login', { method: 'POST', body: JSON.stringify(params) }, false
  );
  if (data.token) {
    await AsyncStorage.setItem(KEYS.TOKEN, data.token);
    await AsyncStorage.setItem(KEYS.REFRESH, data.refreshToken);
  }
  return data;
};

export const logoutUser = async () => {
  try {
    const refresh = await AsyncStorage.getItem(KEYS.REFRESH);
    if (refresh) await http('/auth/logout', { method: 'POST', body: JSON.stringify({ refreshToken: refresh }) }, false);
  } finally {
    await AsyncStorage.multiRemove([KEYS.TOKEN, KEYS.REFRESH]);
  }
};

/** Envoie l'OTP par EMAIL */
export const sendOTP = async (phone: string, email: string) => {
  return http<{ success: boolean; message?: string; error?: string; devCode?: string }>(
    '/auth/send-otp',
    { method: 'POST', body: JSON.stringify({ phone, email, purpose: 'register' }) },
    false
  );
};

/** Vérifie le code OTP */
export const verifyOTP = async (phone: string, code: string) => {
  return http<{ success: boolean; message?: string; error?: string }>(
    '/auth/verify-otp',
    { method: 'POST', body: JSON.stringify({ phone, code }) },
    false
  );
};

/** Crée le compte après vérification OTP */
export const registerUser = async (params: {
  firstName: string;
  lastName:  string;
  phone:     string;
  pin:       string;
  city:      string;
  email:     string;
  referralCode?: string;
}) => {
  const data = await http<{ success: boolean; user: User; token: string; refreshToken: string; error?: string }>(
    '/auth/register', { method: 'POST', body: JSON.stringify(params) }, false
  );
  if (data.token) {
    await AsyncStorage.setItem(KEYS.TOKEN, data.token);
    await AsyncStorage.setItem(KEYS.REFRESH, data.refreshToken);
  }
  return data;
};

export const getUser = async (): Promise<User> =>
  (await http<{ success: boolean; user: User }>('/users/me')).user;

export const getMe = getUser;

// ── REQUÊTES DE RECYCLAGE ────────────────────────────────────────────────────

export const getRequests = async (params?: { status?: string; limit?: number; offset?: number }) => {
  const qs = params ? '?' + new URLSearchParams(params as any).toString() : '';
  const data = await http<{ success: boolean; requests: RecyclingRequest[] }>(`/requests${qs}`);
  return data.requests || [];
};

export const getMyRequests = getRequests;

export const createRequest = async (params: any) =>
  http<{ success: boolean; request: RecyclingRequest; qrCode: string }>(
    '/requests', { method: 'POST', body: JSON.stringify(params) }
  );

// ── NOTIFICATIONS ─────────────────────────────────────────────────────────────

export const getNotifications = async (): Promise<AppNotification[]> => {
  try {
    const data = await http<{ success: boolean; notifications: AppNotification[] }>('/notifications');
    return Array.isArray(data.notifications) ? data.notifications : [];
  } catch { return []; }
};

export const markRead = async (id: string) =>
  http(`/notifications/${id}/read`, { method: 'PATCH' });

export const markAllRead = async () =>
  http('/notifications/read-all', { method: 'PATCH' });

// ── ANALYSE IA (SCANNER GEMINI) ───────────────────────────────────────────────
// ✅ CORRIGÉ : la route est /api/v1/ai/analyze (via le préfixe du serveur)
export const analyzeImage = async (imageUri: string): Promise<AIAnalysisResult> => {
  // Convertir l'URI en base64
  const response = await fetch(imageUri);
  const blob     = await response.blob();

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = async () => {
      try {
        const base64 = reader.result as string;
        const token  = await AsyncStorage.getItem(KEYS.TOKEN);

        const res = await fetch(`${API_BASE_URL}/ai/analyze`, {
          method:  'POST',
          headers: {
            'Content-Type':  'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify({
            imageBase64: base64,
            mediaType:   'image/jpeg',
            mode:        'depot',
          }),
        });

        const data = await res.json();
        if (!res.ok) reject({ message: data.error || "Erreur d'analyse IA" });
        else resolve((data.result || data) as AIAnalysisResult);
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject({ message: 'Impossible de lire l\'image.' });
    reader.readAsDataURL(blob);
  });
};

// ── RÉCOMPENSES & CARTE ───────────────────────────────────────────────────────

export const getRewards = async (): Promise<Reward[]> => {
  const data = await http<{ success: boolean; rewards: Reward[] }>('/rewards');
  return data.rewards || [];
};

/**
 * Échange une récompense contre des points.
 * - phoneNumber : requis pour les récompenses de catégorie "Services" (crédit/forfait)
 * - storeId     : requis pour les récompenses de catégorie "Bons d'achat"
 */
export const redeemReward = async (
  rewardId: string,
  options?: { phoneNumber?: string; storeId?: string }
): Promise<RedeemResult> => {
  try {
    const data = await http<RedeemResult>('/rewards/redeem', {
      method: 'POST',
      body: JSON.stringify({
        rewardId,
        phoneNumber: options?.phoneNumber,
        storeId:     options?.storeId,
      }),
    });
    return data;
  } catch (error: any) {
    return { success: false, error: error.message || "Erreur lors de l'échange." };
  }
};


export const getPartnerStores = async (): Promise<PartnerStore[]> => {
  const data = await http<{ success: boolean; stores: PartnerStore[] }>('/partner-stores');
  return data.stores || [];
};

// ── RETRAIT MOBILE MONEY ──────────────────────────────────────────────────────
export const requestCashout = async (payload: {
  points:      number;
  phoneNumber: string;
  accountName: string;
  operator:    'orange' | 'mtn';
}): Promise<{ success: boolean; message?: string; reference?: string; info?: string; error?: string }> => {
  try {
    return await http('/rewards/cashout', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  } catch (error: any) {
    return { success: false, error: error.message || 'Erreur lors du retrait.' };
  }
};

export const getCollectionPoints = async (): Promise<CollectionPoint[]> => {
  const data = await http<{ success: boolean; points: CollectionPoint[] }>('/map/points');
  return data.points || [];
};

// ── CALCUL DES POINTS & NIVEAUX ───────────────────────────────────────────────
// Formule identique au backend (ecopoints.js) pour cohérence

export function calculatePoints(params: {
  mode: 'depot' | 'collecte';
  quality: 'bon' | 'moyen' | 'mauvais';
  weightKg?: number;
  actionsLast30Days?: number;
  streak?: number;
}): number {
  const { mode, quality, weightKg = 0, actionsLast30Days = 0, streak = 0 } = params;
  const effort     = mode === 'depot' ? 1.5 : 1.0;
  const regularite = 1 + Math.log(1 + Math.max(0, actionsLast30Days));
  const qualiteMap = { bon: 1.2, moyen: 1.0, mauvais: 0.8 } as const;
  const qualite    = qualiteMap[quality] ?? 1.0;

  let bonus = 1.0;
  if (streak >= 7)      bonus += 0.25;
  else if (streak >= 3) bonus += 0.10;

  const bonusPoids = weightKg > 0.5 ? Math.floor((weightKg - 0.5) * 2) : 0;
  return Math.round(10 * effort * regularite * qualite * Math.min(bonus, 2.0)) + bonusPoids;
}

export function levelProgress(points: number = 0) {
  const pointsPerLevel      = 1000;
  const level               = Math.floor(points / pointsPerLevel) + 1;
  const currentLevelPoints  = points % pointsPerLevel;
  const progress            = currentLevelPoints / pointsPerLevel;
  return { level, currentLevelPoints, nextLevelPoints: pointsPerLevel, progress, percentage: Math.round(progress * 100) };
}

export function ptsToNextLevel(points: number = 0): number {
  return 1000 - (points % 1000);
}