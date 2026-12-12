// ─────────────────────────────────────────────────────────────────────────────
// EcoLoop User — UserContext.tsx (VERSION FINALE CORRIGÉE)
// ─────────────────────────────────────────────────────────────────────────────

import React, { createContext, useContext, useState, useCallback, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { User, AppNotification, RecyclingRequest } from '../constants/types';
import { getUser, getNotifications, getMyRequests, API_BASE_URL } from '../services/api';

interface UserContextType {
  user:                 User | null;
  isAuthenticated:      boolean;
  notifications:        AppNotification[];
  requests:             RecyclingRequest[];
  isLoading:            boolean;
  unreadCount:          number;
  login:                (user: User, token: string, refreshToken?: string) => Promise<void>;
  logout:               () => Promise<void>;
  refreshUser:          () => Promise<void>;
  refreshNotifications: () => Promise<void>;
  refreshRequests:      () => Promise<void>;
  addPoints:            (pts: number) => Promise<void>;
  toast:                { type: 'success' | 'error' | 'info'; message: string } | null;
  showToast:            (type: 'success' | 'error' | 'info', message: string) => void;
}

const KEYS = {
  TOKEN:   'ecoloop_access_token',
  REFRESH: 'ecoloop_refresh_token',
};

const UserContext = createContext<UserContextType>({} as UserContextType);

export function UserProvider({ children }: { children: ReactNode }) {
  const [user,          setUser]   = useState<User | null>(null);
  const [isAuthenticated, setAuth] = useState(false);
  const [notifications, setNotifs] = useState<AppNotification[]>([]);
  const [requests,    setRequests] = useState<RecyclingRequest[]>([]);
  const [isLoading,   setLoading]  = useState(true);
  const [toast,         setToast]  = useState<UserContextType['toast']>(null);

  const unreadCount = Array.isArray(notifications)
    ? notifications.filter(n => !n.is_read && !n.read).length
    : 0;

  // ── Restauration de session au démarrage ───────────────────────────────────
  useEffect(() => {
    const restore = async () => {
      try {
        const token = await AsyncStorage.getItem(KEYS.TOKEN);
        if (!token) return; // Pas de token = pas connecté

        // Token présent → on charge le vrai profil depuis la BDD
        const freshUser = await getUser();
        setUser(freshUser);
        setAuth(true);

        // Charger données en arrière-plan
        const [notifs, reqs] = await Promise.allSettled([
          getNotifications(),
          getMyRequests(),
        ]);
        if (notifs.status === 'fulfilled') setNotifs(notifs.value || []);
        if (reqs.status  === 'fulfilled') setRequests(reqs.value || []);

      } catch {
        // Token invalide ou expiré → nettoyage complet
        await AsyncStorage.multiRemove([KEYS.TOKEN, KEYS.REFRESH]);
      } finally {
        setLoading(false);
      }
    };
    restore();
  }, []);

  // ── Login : sauvegarde le token ET charge le vrai profil depuis la BDD ─────
  const login = useCallback(async (u: User, token: string, refreshToken?: string) => {
    // 1. Sauvegarder les tokens dans AsyncStorage
    await AsyncStorage.setItem(KEYS.TOKEN, token);
    if (refreshToken) await AsyncStorage.setItem(KEYS.REFRESH, refreshToken);

    // 2. Charger le vrai profil depuis la BDD (pas les données locales)
    try {
      const freshUser = await getUser();
      setUser(freshUser);
    } catch {
      // Fallback sur les données reçues si getUser échoue
      setUser(u);
    }

    setAuth(true);

    // 3. Charger notifications et requêtes
    try {
      const [notifs, reqs] = await Promise.allSettled([
        getNotifications(),
        getMyRequests(),
      ]);
      if (notifs.status === 'fulfilled') setNotifs(notifs.value || []);
      if (reqs.status  === 'fulfilled') setRequests(reqs.value || []);
    } catch {}
  }, []);

  // ── Logout : vide TOUT AsyncStorage ───────────────────────────────────────
  const logout = useCallback(async () => {
    try {
      // Appeler le backend pour invalider le refresh token
      const refresh = await AsyncStorage.getItem(KEYS.REFRESH);
      if (refresh) {
        const token = await AsyncStorage.getItem(KEYS.TOKEN);
        await fetch(`${API_BASE_URL}/auth/logout`, {
          method:  'POST',
          headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
          body:    JSON.stringify({ refreshToken: refresh }),
        }).catch(() => {});
      }
    } finally {
      // CRITIQUE : vider le storage QUOI QU'IL ARRIVE
      await AsyncStorage.multiRemove([KEYS.TOKEN, KEYS.REFRESH]);
      setUser(null);
      setAuth(false);
      setNotifs([]);
      setRequests([]);
    }
  }, []);

  // ── Refresh depuis la BDD ──────────────────────────────────────────────────
  const refreshUser = useCallback(async () => {
    try {
      const u = await getUser();
      setUser(u);
    } catch {}
  }, []);

  const refreshNotifications = useCallback(async () => {
    try {
      const res = await getNotifications();
      setNotifs(Array.isArray(res) ? res : []);
    } catch { setNotifs([]); }
  }, []);

  const refreshRequests = useCallback(async () => {
    try {
      const res = await getMyRequests();
      setRequests(res || []);
    } catch { setRequests([]); }
  }, []);

  // ── addPoints : rafraîchit depuis la BDD (données réelles) ────────────────
  const addPoints = useCallback(async (_pts: number) => {
    await new Promise(r => setTimeout(r, 600));
    await refreshUser();
    await refreshRequests();
  }, [refreshUser, refreshRequests]);

  // ── Toast ──────────────────────────────────────────────────────────────────
  const showToast = useCallback((type: 'success' | 'error' | 'info', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3500);
  }, []);

  return (
    <UserContext.Provider value={{
      user, isAuthenticated, notifications, requests,
      isLoading, unreadCount,
      login, logout,
      refreshUser, refreshNotifications, refreshRequests,
      addPoints, toast, showToast,
    }}>
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  const ctx = useContext(UserContext);
  if (!ctx) throw new Error('useUser doit être utilisé dans <UserProvider>');
  return ctx;
}
