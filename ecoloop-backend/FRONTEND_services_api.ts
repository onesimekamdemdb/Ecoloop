// ─────────────────────────────────────────────────────────────────────────────
// EcoLoop User — services/api.ts
// VERSION PRODUCTION — Branché sur le backend EcoLoop (Node.js + MySQL)
// Remplace le fichier mock existant
// ─────────────────────────────────────────────────────────────────────────────

import AsyncStorage from '@react-native-async-storage/async-storage';
import type { User, RecyclingRequest, Reward, CollectionPoint, AppNotification, AIAnalysisResult } from '../constants/types';

// ── Configuration ─────────────────────────────────────────────────────────────
// ⚠️  Adaptez cette URL selon votre environnement :
//   Émulateur Android  → http://10.0.2.2:3000/api/v1
//   Téléphone physique → http://192.168.X.X:3000/api/v1  (IP de votre machine)
//   Production         → https://api.ecoloop.ecovision.cm/api/v1
export const API_BASE_URL = 'http://10.0.2.2:3000/api/v1';

const KEYS = {
  TOKEN:   'ecoloop_access_token',
  REFRESH: 'ecoloop_refresh_token',
} as const;

// ── Helper HTTP ───────────────────────────────────────────────────────────────
async function http<T>(path: string, options: RequestInit = {}, authenticated = true): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (authenticated) {
    const token = await AsyncStorage.getItem(KEYS.TOKEN);
    if (token) headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });

  // Refresh automatique si token expiré
  if (response.status === 401) {
    const body = await response.json().catch(() => ({}));
    if (body.code === 'TOKEN_EXPIRED') {
      const refreshed = await _refreshToken();
      if (refreshed) {
        const newToken = await AsyncStorage.getItem(KEYS.TOKEN);
        headers['Authorization'] = `Bearer ${newToken}`;
        const retry = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });
        if (!retry.ok) throw await retry.json();
        return retry.json();
      }
    }
    throw body;
  }

  const data = await response.json();
  if (!response.ok) throw data;
  return data as T;
}

async function _refreshToken(): Promise<boolean> {
  try {
    const refresh = await AsyncStorage.getItem(KEYS.REFRESH);
    if (!refresh) return false;
    const res  = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: refresh }),
    });
    const data = await res.json();
    if (data.success && data.token) { await AsyncStorage.setItem(KEYS.TOKEN, data.token); return true; }
    return false;
  } catch { return false; }
}

// ─────────────────────────────────────────────────────────────────────────────
// AUTH
// ─────────────────────────────────────────────────────────────────────────────

export const sendOTP = (phone: string, purpose = 'register') =>
  http<{ success: boolean; message: string; expiresIn: number }>('/auth/send-otp', { method: 'POST', body: JSON.stringify({ phone, purpose }) }, false);

export const verifyOTP = (phone: string, code: string) =>
  http<{ success: boolean; message: string }>('/auth/verify-otp', { method: 'POST', body: JSON.stringify({ phone, code }) }, false);

export async function registerUser(params: {
  firstName: string; lastName: string; phone: string; pin: string;
  city?: string; email?: string; otpCode?: string; referralCode?: string;
}) {
  const data = await http<{ success: boolean; user: User; token: string; refreshToken: string }>(
    '/auth/register', { method: 'POST', body: JSON.stringify(params) }, false,
  );
  await AsyncStorage.setItem(KEYS.TOKEN, data.token);
  await AsyncStorage.setItem(KEYS.REFRESH, data.refreshToken);
  return { success: true, user: data.user, token: data.token };
}

export async function loginUser(params: { phone: string; pin: string }) {
  const data = await http<{ success: boolean; user: User; token: string; refreshToken: string }>(
    '/auth/login', { method: 'POST', body: JSON.stringify(params) }, false,
  );
  await AsyncStorage.setItem(KEYS.TOKEN, data.token);
  await AsyncStorage.setItem(KEYS.REFRESH, data.refreshToken);
  return { success: true, user: data.user, token: data.token };
}

export async function logoutUser() {
  try {
    const refresh = await AsyncStorage.getItem(KEYS.REFRESH);
    if (refresh) await http('/auth/logout', { method: 'POST', body: JSON.stringify({ refreshToken: refresh }) }, false);
  } finally {
    await AsyncStorage.multiRemove([KEYS.TOKEN, KEYS.REFRESH]);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// USERS
// ─────────────────────────────────────────────────────────────────────────────

export const getUser = async (): Promise<User> =>
  (await http<{ success: boolean; user: User }>('/users/me')).user;

export const updateUser = async (params: Partial<User> & { currentPin?: string; newPin?: string }): Promise<User> =>
  (await http<{ success: boolean; user: User }>('/users/me', { method: 'PATCH', body: JSON.stringify(params) })).user;

// ─────────────────────────────────────────────────────────────────────────────
// REQUESTS
// ─────────────────────────────────────────────────────────────────────────────

export const getRequests = async (params?: { status?: string; limit?: number; offset?: number }) => {
  const qs = params ? '?' + new URLSearchParams(params as any).toString() : '';
  return (await http<{ success: boolean; requests: RecyclingRequest[]; total: number }>(`/requests${qs}`)).requests;
};

export const createRequest = async (params: {
  imageUri: string; wasteType: string; quality: string; mode: 'depot' | 'collecte';
  estimatedKg: number; location?: string; pickupDate?: string; pickupTime?: string; collectionPointId?: string;
}) => http<{ success: boolean; request: RecyclingRequest; qrCode: string }>('/requests', { method: 'POST', body: JSON.stringify(params) });

export const getRequest = async (id: string): Promise<RecyclingRequest> =>
  (await http<{ success: boolean; request: RecyclingRequest }>(`/requests/${id}`)).request;

// ─────────────────────────────────────────────────────────────────────────────
// IA — Analyse d'image (envoi en base64 vers Claude Vision Node.js)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Convertit une URI locale en base64, puis envoie au backend pour analyse IA.
 * Nécessite : expo-file-system
 *   npx expo install expo-file-system
 */
export async function analyzeImage(imageUri: string): Promise<AIAnalysisResult> {
  // Conversion URI → base64
  let imageBase64 = imageUri;
  let mediaType   = 'image/jpeg';

  if (imageUri.startsWith('file://') || imageUri.startsWith('/')) {
    const FileSystem = require('expo-file-system');
    imageBase64 = await FileSystem.readAsStringAsync(imageUri, {
      encoding: FileSystem.EncodingType.Base64,
    });
    if (imageUri.toLowerCase().endsWith('.png'))  mediaType = 'image/png';
    if (imageUri.toLowerCase().endsWith('.webp')) mediaType = 'image/webp';
  }

  const data = await http<AIAnalysisResult & { success: boolean }>(
    '/ai/analyze',
    { method: 'POST', body: JSON.stringify({ imageBase64, mediaType }) },
  );

  return {
    waste_type:         data.waste_type,
    quality:            data.quality,
    confidence:         data.confidence,
    is_duplicate:       data.is_duplicate,
    estimated_points:   data.estimated_points,
    fraud_score:        data.fraud_score,
    processing_time_ms: data.processing_time_ms,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// REWARDS
// ─────────────────────────────────────────────────────────────────────────────

export const getRewards = async (): Promise<Reward[]> =>
  (await http<{ success: boolean; rewards: Reward[] }>('/rewards')).rewards;

export const redeemReward = (rewardId: string) =>
  http<{ success: boolean; message: string; error?: string }>('/rewards/redeem', { method: 'POST', body: JSON.stringify({ rewardId }) });

// ─────────────────────────────────────────────────────────────────────────────
// NOTIFICATIONS
// ─────────────────────────────────────────────────────────────────────────────

export const getNotifications = () =>
  http<{ success: boolean; notifications: AppNotification[]; unreadCount: number }>('/notifications');

export const markRead = (id: string) =>
  http(`/notifications/${id}/read`, { method: 'PATCH' });

export const markAllRead = () =>
  http('/notifications/read-all', { method: 'PATCH' });

// ─────────────────────────────────────────────────────────────────────────────
// CARTE
// ─────────────────────────────────────────────────────────────────────────────

export const getCollectionPoints = async (params?: { lat?: number; lng?: number; radius?: number; type?: string }): Promise<CollectionPoint[]> => {
  const qs = params ? '?' + new URLSearchParams(Object.fromEntries(Object.entries(params).map(([k,v]) => [k, String(v)]))).toString() : '';
  return (await http<{ success: boolean; points: CollectionPoint[] }>(`/map/points${qs}`)).points;
};

// ─────────────────────────────────────────────────────────────────────────────
// CALCUL LOCAL DES ECOPOINTS (référence frontend — identique au backend)
// ─────────────────────────────────────────────────────────────────────────────

export function calculatePoints(params: {
  mode: 'depot' | 'collecte'; quality: 'bon' | 'moyen' | 'mauvais';
  weightKg?: number; actionsLast30Days?: number; streak?: number;
}): number {
  const { mode, quality, weightKg = 0, actionsLast30Days = 0, streak = 0 } = params;
  const effort     = mode === 'depot' ? 1.5 : 1.0;
  const regularite = 1 + Math.log(1 + Math.max(0, actionsLast30Days));
  const qualiteMap = { bon: 1.2, moyen: 1.0, mauvais: 0.8 } as const;
  const qualite    = qualiteMap[quality] ?? 1.0;
  let bonus        = 1.0;
  if (streak >= 7) bonus += 0.25; else if (streak >= 3) bonus += 0.10;
  bonus = Math.min(bonus, 2.0);
  const bonusPoids = weightKg > 0.5 ? Math.floor((weightKg - 0.5) * 2) : 0;
  return Math.round(10 * effort * regularite * qualite * bonus) + bonusPoids;
}
