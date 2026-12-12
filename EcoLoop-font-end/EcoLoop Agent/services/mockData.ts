// ─────────────────────────────────────────────────────────────────────────────
// EcoLoop Agent — Mock Data
// Données simulées pour l'application agent.
// Même format que ecoloop-user pour compatibilité back-end.
// ─────────────────────────────────────────────────────────────────────────────

import type { RecyclingRequest } from '../constants/types';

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

export const MOCK_AGENT: Agent = {
  id: 'agt_001',
  firstName: 'Ibrahim',
  lastName: 'Moussa',
  phone: '+237 677 890 123',
  badge: 'AGT-042',
  zone: 'Maroua Centre',
  rating: 4.7,
  todayDone: 4,
  todayTotal: 10,
  totalValidated: 234,
  isAvailable: true,
};

// File d'attente des demandes (toutes les demandes en_attente/en_cours)
export const MOCK_QUEUE: RecyclingRequest[] = [
  {
    id: 'req_001', userId: 'usr_001',
    wasteType: 'plastique', quality: 'bon', status: 'en_attente',
    mode: 'depot', estimatedKg: 1.5, weightKg: 0,
    date: "Aujourd'hui", time: '09h30',
    imageEmoji: '🧴', location: 'Point Domayo Centre',
    qrCode: 'ECO-QR-1024', createdAt: new Date().toISOString(),
  },
  {
    id: 'req_003', userId: 'usr_002',
    wasteType: 'metal', quality: 'bon', status: 'en_cours',
    mode: 'collecte', estimatedKg: 2.0, weightKg: 0,
    date: "Aujourd'hui", time: '10h00',
    imageEmoji: '🥫', location: '12 Rue Ngaoundéré',
    qrCode: 'ECO-QR-1025', createdAt: new Date().toISOString(),
  },
  {
    id: 'req_006', userId: 'usr_003',
    wasteType: 'verre', quality: 'bon', status: 'en_attente',
    mode: 'depot', estimatedKg: 1.2, weightKg: 0,
    date: "Aujourd'hui", time: '11h00',
    imageEmoji: '🍾', location: 'Point Vert Djarengol',
    qrCode: 'ECO-QR-1026', createdAt: new Date().toISOString(),
  },
  {
    id: 'req_007', userId: 'usr_004',
    wasteType: 'plastique', quality: 'moyen', status: 'en_attente',
    mode: 'collecte', estimatedKg: 0.8, weightKg: 0,
    date: "Aujourd'hui", time: '14h00',
    imageEmoji: '🧴', location: '5 Av. du Marché',
    qrCode: 'ECO-QR-1027', createdAt: new Date().toISOString(),
  },
];

// Historique des validations de l'agent
export const MOCK_HISTORY: RecyclingRequest[] = [
  { id: 'req_h1', userId: 'usr_005', agentId: 'agt_001', wasteType: 'plastique', quality: 'bon', status: 'validee', mode: 'depot', estimatedKg: 1.0, weightKg: 0.9, points: 22, date: 'Hier', time: '09h15', imageEmoji: '🧴', validatedAt: 'Hier 09h30', createdAt: '' },
  { id: 'req_h2', userId: 'usr_006', agentId: 'agt_001', wasteType: 'verre', quality: 'moyen', status: 'validee', mode: 'depot', estimatedKg: 1.5, weightKg: 1.2, points: 18, date: 'Hier', time: '11h00', imageEmoji: '🍾', validatedAt: 'Hier 11h20', createdAt: '' },
  { id: 'req_h3', userId: 'usr_007', agentId: 'agt_001', wasteType: 'metal', quality: 'bon', status: 'validee', mode: 'collecte', estimatedKg: 3.0, weightKg: 2.8, points: 35, date: 'Hier', time: '14h30', imageEmoji: '🥫', validatedAt: 'Hier 15h00', createdAt: '' },
  { id: 'req_h4', userId: 'usr_008', agentId: 'agt_001', wasteType: 'plastique', quality: 'mauvais', status: 'rejetee', mode: 'depot', estimatedKg: 0.5, weightKg: 0, date: 'Avant-hier', time: '10h00', imageEmoji: '🧴', agentNote: 'Déchet contaminé — non recyclable', createdAt: '' },
];
