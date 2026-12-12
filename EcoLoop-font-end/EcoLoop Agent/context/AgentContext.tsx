// ─────────────────────────────────────────────────────────────────────────────
// EcoLoop Agent — AgentContext.tsx (CORRIGÉ - AsyncStorage + vraie BDD)
// ─────────────────────────────────────────────────────────────────────────────

import React, { createContext, useContext, useState, useCallback, useEffect, ReactNode } from 'react';
import type { Agent } from '../services/api';
import type { RecyclingRequest } from '../constants/types';
import {
  getAgentQueue, getAgentHistory, getAgentProfile,
  logoutAgent, restoreAgentSession,
} from '../services/api';

interface AgentContextType {
  agent:           Agent | null;
  isAuthenticated: boolean;
  isLoading:       boolean;
  queue:           RecyclingRequest[];
  history:         RecyclingRequest[];
  login:           (agent: Agent, token: string) => Promise<void>;
  logout:          () => Promise<void>;
  refreshAgent:    () => Promise<void>;
  refreshQueue:    () => Promise<void>;
  refreshHistory:  () => Promise<void>;
  removeFromQueue: (id: string) => void;
  toast:           { type: 'success' | 'error' | 'info'; message: string } | null;
  showToast:       (type: 'success' | 'error' | 'info', message: string) => void;
}

const AgentContext = createContext<AgentContextType>({} as AgentContextType);

export function AgentProvider({ children }: { children: ReactNode }) {
  const [agent,         setAgent]   = useState<Agent | null>(null);
  const [isAuthenticated, setAuth]  = useState(false);
  const [isLoading,    setLoading]  = useState(true);
  const [queue,        setQueue]    = useState<RecyclingRequest[]>([]);
  const [history,      setHistory]  = useState<RecyclingRequest[]>([]);
  const [toast,        setToast]    = useState<AgentContextType['toast']>(null);

  // ── Restauration de session au démarrage ────────────────────────────────────
  useEffect(() => {
    const restore = async () => {
      try {
        const session = await restoreAgentSession();
        if (session) {
          setAgent(session.agent);
          setAuth(true);
          // Charger la file d'attente réelle
          const [q, h] = await Promise.allSettled([getAgentQueue(), getAgentHistory()]);
          if (q.status === 'fulfilled') setQueue(q.value);
          if (h.status === 'fulfilled') setHistory(h.value);
        }
      } catch {
        // Session invalide
      } finally {
        setLoading(false);
      }
    };
    restore();
  }, []);

  // ── Login ───────────────────────────────────────────────────────────────────
  const login = useCallback(async (a: Agent, token: string) => {
    setAgent(a);
    setAuth(true);
    // Charger immédiatement les vraies données
    try {
      const [q, h] = await Promise.allSettled([getAgentQueue(), getAgentHistory()]);
      if (q.status === 'fulfilled') setQueue(q.value);
      if (h.status === 'fulfilled') setHistory(h.value);
    } catch {}
  }, []);

  // ── Logout ──────────────────────────────────────────────────────────────────
  const logout = useCallback(async () => {
    await logoutAgent();
    setAgent(null);
    setAuth(false);
    setQueue([]);
    setHistory([]);
  }, []);

  // ── Refresh ─────────────────────────────────────────────────────────────────
  const refreshAgent   = useCallback(async () => {
    try { setAgent(await getAgentProfile()); } catch {}
  }, []);

  const refreshQueue = useCallback(async () => {
    try { setQueue(await getAgentQueue()); } catch {}
  }, []);

  const refreshHistory = useCallback(async () => {
    try { setHistory(await getAgentHistory()); } catch {}
  }, []);

  // Retirer une demande de la file après validation/rejet
  const removeFromQueue = useCallback((id: string) => {
    setQueue(q => q.filter(r => r.id !== id));
  }, []);

  // ── Toast ───────────────────────────────────────────────────────────────────
  const showToast = useCallback((type: 'success' | 'error' | 'info', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3500);
  }, []);

  return (
    <AgentContext.Provider value={{
      agent, isAuthenticated, isLoading, queue, history,
      login, logout,
      refreshAgent, refreshQueue, refreshHistory,
      removeFromQueue, toast, showToast,
    }}>
      {children}
    </AgentContext.Provider>
  );
}

export function useAgent() {
  const ctx = useContext(AgentContext);
  if (!ctx) throw new Error('useAgent doit être utilisé dans <AgentProvider>');
  return ctx;
}
