// ─────────────────────────────────────────────────────────────────────────────
// EcoLoop Agent — services/api.ts (CONNECTÉ AU VRAI BACKEND)
// ─────────────────────────────────────────────────────────────────────────────

import AsyncStorage from '@react-native-async-storage/async-storage';
import type { RecyclingRequest, QualityLevel } from '../constants/types';

// ── URL Backend ───────────────────────────────────────────────────────────────
// Même backend que EcoLoop User — un seul backend pour les deux apps
import { Platform } from 'react-native';
export const API_BASE_URL = Platform.OS === 'web'
  ? 'http://localhost:3000/api/v1'
  : 'http://192.168.43.77:3000/api/v1'; // ← Même IP que l'app User

const KEYS = {
  TOKEN:   'agent_access_token',
  REFRESH: 'agent_refresh_token',
  AGENT:   'agent_profile',
};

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
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw { status: response.status, message: data.error || 'Erreur serveur', ...data };
  }
  return data as T;
}

// ── Calcul EcoPoints (identique au backend) ───────────────────────────────────
export function calculatePoints(p: {
  mode: 'depot' | 'collecte';
  quality: QualityLevel;
  weightKg: number;
  actionsLast30Days: number;
  streak: number;
}): number {
  const effort      = p.mode === 'depot' ? 1.5 : 1.0;
  const regularity  = 1 + Math.log(1 + Math.max(0, p.actionsLast30Days));
  const qualityMap  = { bon: 1.2, moyen: 1.0, mauvais: 0.8 };
  const quality     = qualityMap[p.quality] ?? 1.0;
  let bonus = 1.0;
  if (p.streak >= 7) bonus += 0.25;
  else if (p.streak >= 3) bonus += 0.10;
  const weightBonus = p.weightKg > 0.5 ? Math.floor((p.weightKg - 0.5) * 2) : 0;
  return Math.round(10 * effort * regularity * quality * Math.min(bonus, 2.0)) + weightBonus;
}

// ── AUTH Agent ────────────────────────────────────────────────────────────────

export interface Agent {
  id:             string;
  firstName:      string;
  lastName:       string;
  phone:          string;
  badge:          string;
  zone:           string;
  rating:         number;
  todayDone:      number;
  todayTotal:     number;
  totalValidated: number;
  isAvailable:    boolean;
}

/**
 * POST /auth/agent/login
 * Connexion agent avec téléphone + PIN
 */
export async function loginAgent(params: {
  phone: string;
  pin: string;
}): Promise<{ success: boolean; agent?: Agent; token?: string; refreshToken?: string; error?: string }> {
  try {
    const data = await http<{
      success: boolean;
      agent: Agent;
      token: string;
      refreshToken: string;
    }>('/auth/agent/login', {
      method: 'POST',
      body: JSON.stringify(params),
    }, false);

    if (data.token) {
      await AsyncStorage.setItem(KEYS.TOKEN, data.token);
      if (data.refreshToken) await AsyncStorage.setItem(KEYS.REFRESH, data.refreshToken);
      await AsyncStorage.setItem(KEYS.AGENT, JSON.stringify(data.agent));
    }

    return { success: true, agent: data.agent, token: data.token };
  } catch (err: any) {
    return { success: false, error: err.message || 'Identifiants incorrects.' };
  }
}

/** Restaurer la session agent au démarrage */
export async function restoreAgentSession(): Promise<{ agent: Agent; token: string } | null> {
  try {
    const token = await AsyncStorage.getItem(KEYS.TOKEN);
    const agentStr = await AsyncStorage.getItem(KEYS.AGENT);
    if (!token || !agentStr) return null;

    // Vérifier que le token est encore valide
    const profile = await http<{ success: boolean; agent: Agent }>('/auth/agent/me');
    if (profile.success) {
      await AsyncStorage.setItem(KEYS.AGENT, JSON.stringify(profile.agent));
      return { agent: profile.agent, token };
    }
    return null;
  } catch {
    await AsyncStorage.multiRemove([KEYS.TOKEN, KEYS.REFRESH, KEYS.AGENT]);
    return null;
  }
}

/** Déconnexion agent */
export async function logoutAgent(): Promise<void> {
  try {
    const refresh = await AsyncStorage.getItem(KEYS.REFRESH);
    if (refresh) {
      await http('/auth/logout', {
        method: 'POST',
        body: JSON.stringify({ refreshToken: refresh }),
      }).catch(() => {});
    }
  } finally {
    await AsyncStorage.multiRemove([KEYS.TOKEN, KEYS.REFRESH, KEYS.AGENT]);
  }
}

// ── AGENT PROFIL & STATS ──────────────────────────────────────────────────────

/** GET /auth/agent/me */
export async function getAgentProfile(): Promise<Agent> {
  const data = await http<{ success: boolean; agent: Agent }>('/auth/agent/me');
  return data.agent;
}

/** GET /agent/stats */
export async function getAgentStats() {
  const data = await http<{ success: boolean; stats: any }>('/agent/stats');
  return data.stats;
}

// ── FILE D'ATTENTE (vraies demandes utilisateurs) ─────────────────────────────

/**
 * GET /agent/queue
 * Retourne toutes les demandes en_attente et en_cours
 * Ce sont les vraies demandes soumises par les utilisateurs EcoLoop
 */
export async function getAgentQueue(): Promise<RecyclingRequest[]> {
  try {
    const data = await http<{ success: boolean; requests: RecyclingRequest[] }>('/agent/queue');
    return data.requests || [];
  } catch { return []; }
}

/**
 * GET /agent/history
 * Historique des demandes traitées par cet agent
 */
export async function getAgentHistory(): Promise<RecyclingRequest[]> {
  try {
    const data = await http<{ success: boolean; requests: RecyclingRequest[] }>('/agent/history');
    return data.requests || [];
  } catch { return []; }
}

// ── VALIDATION ────────────────────────────────────────────────────────────────

export interface ValidationResult {
  success:       boolean;
  pointsAwarded: number;
  newBalance:    number;
  newStreak:     number;
  userName?:     string;
  error?:        string;
}

/**
 * PATCH /requests/:id/validate
 * Valide une demande : crédite les EcoPoints à l'utilisateur
 * et met à jour ses statistiques en temps réel
 */
export async function validateRequest(params: {
  requestId:   string;
  agentId:     string;
  quality:     QualityLevel;
  weightKg:    number;
  qrCodeMatch: boolean;
  agentNote?:  string;
}): Promise<ValidationResult> {
  if (!params.qrCodeMatch) {
    return { success: false, pointsAwarded: 0, newBalance: 0, newStreak: 0, error: 'QR Code invalide.' };
  }
  if (params.weightKg <= 0) {
    return { success: false, pointsAwarded: 0, newBalance: 0, newStreak: 0, error: 'Poids invalide.' };
  }

  try {
    const data = await http<{
      success: boolean;
      points: number;
      newTotal: number;
      userName?: string;
      message?: string;
    }>(`/requests/${params.requestId}/validate`, {
      method: 'PATCH',
      body: JSON.stringify({
        quality:   params.quality,
        weightKg:  params.weightKg,
        agentId:   params.agentId,
        agentNote: params.agentNote,
      }),
    });

    return {
      success:       true,
      pointsAwarded: data.points || 0,
      newBalance:    data.newTotal || 0,
      newStreak:     0,
      userName:      data.userName,
    };
  } catch (err: any) {
    return { success: false, pointsAwarded: 0, newBalance: 0, newStreak: 0, error: err.message };
  }
}

/**
 * PATCH /requests/:id/reject
 * Rejette une demande — retire les points déjà crédités
 */
export async function rejectRequest(requestId: string, reason: string): Promise<{ success: boolean }> {
  try {
    await http(`/requests/${requestId}/reject`, {
      method: 'PATCH',
      body: JSON.stringify({ reason }),
    });
    return { success: true };
  } catch {
    return { success: false };
  }
}
