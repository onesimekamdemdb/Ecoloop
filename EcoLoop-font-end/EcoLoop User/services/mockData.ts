// ─────────────────────────────────────────────────────────────────────────────
// EcoLoop User — Mock Data
// Simule les réponses du back-end. Remplacer par de vrais appels API.
// ─────────────────────────────────────────────────────────────────────────────

import type {
  User, RecyclingRequest, Reward,
  CollectionPoint, AppNotification, AIAnalysisResult,
} from '../constants/types';

export const MOCK_USER: User = {
  id: 'usr_001',
  firstName: 'Amadou',
  lastName: 'Diallo',
  phone: '+237 612 345 678',
  email: 'amadou@example.com',
  city: 'Maroua',
  level: 3,
  levelName: 'Eco Engagé',
  totalPoints: 1240,
  streak: 7,
  referralCode: 'ECO-AMAD',
  totalRecyclings: 34,
  totalKg: 8.6,
  co2Saved: 4.3,
  avatar: '🌱',
  monthlyRecyclings: 12,
  createdAt: '2026-01-15T08:00:00Z',
};

export const MOCK_REQUESTS: RecyclingRequest[] = [
  {
    id: 'req_001', userId: 'usr_001',
    wasteType: 'plastique', quality: 'bon', status: 'en_attente',
    mode: 'depot', estimatedKg: 1.5, weightKg: 0,
    date: "Aujourd'hui", time: '09h30',
    imageEmoji: '🧴', location: 'Point Domayo Centre',
    qrCode: 'ECO-QR-1024', createdAt: new Date().toISOString(),
  },
  {
    id: 'req_002', userId: 'usr_001', agentId: 'agt_001',
    wasteType: 'verre', quality: 'moyen', status: 'validee',
    mode: 'depot', estimatedKg: 1.0, weightKg: 0.8, points: 22,
    date: 'Hier', time: '14h15',
    imageEmoji: '🍾', location: 'Point Domayo Centre',
    validatedAt: 'Hier 15h00', createdAt: new Date(Date.now() - 86400000).toISOString(),
  },
  {
    id: 'req_003', userId: 'usr_001',
    wasteType: 'metal', quality: 'bon', status: 'en_cours',
    mode: 'collecte', estimatedKg: 2.0, weightKg: 0,
    date: 'Hier', time: '10h00',
    imageEmoji: '🥫', location: '12 Rue Ngaoundéré',
    qrCode: 'ECO-QR-1025', createdAt: new Date(Date.now() - 86400000).toISOString(),
  },
  {
    id: 'req_004', userId: 'usr_001',
    wasteType: 'plastique', quality: 'mauvais', status: 'rejetee',
    mode: 'depot', estimatedKg: 0.5, weightKg: 0,
    date: '15/03/2026', time: '16h00',
    imageEmoji: '🧴', createdAt: '2026-03-15T16:00:00Z',
  },
  {
    id: 'req_005', userId: 'usr_001', agentId: 'agt_001',
    wasteType: 'autre', quality: 'moyen', status: 'validee',
    mode: 'collecte', estimatedKg: 1.2, weightKg: 1.0, points: 15,
    date: '12/03/2026', time: '11h30',
    imageEmoji: '📦', validatedAt: '12/03/2026 12h00',
    createdAt: '2026-03-12T11:30:00Z',
  },
];

export const MOCK_REWARDS: Reward[] = [
  { id: 'rew_001', name: 'Bon Supermarché', category: "Bons d'achat", emoji: '🛒', pointsCost: 500, minLevel: 5, stock: 20, description: "Bon d'achat 1 000 FCFA valable dans les supermarchés partenaires.", bgColor: '#E8F5E9' },
  { id: 'rew_002', name: 'Crédit Téléphone', category: 'Services', emoji: '📱', pointsCost: 300, minLevel: 5, stock: 50, description: 'Rechargement 500 FCFA sur MTN ou Orange Cameroun.', bgColor: '#E3F2FD' },
  { id: 'rew_003', name: 'Gourde EcoLoop', category: 'Produits physiques', emoji: '🫙', pointsCost: 1000, minLevel: 10, stock: 10, description: 'Gourde en inox recyclé 500ml aux couleurs EcoLoop.', bgColor: '#F3E5F5' },
  { id: 'rew_004', name: 'Sac Réutilisable', category: 'Produits physiques', emoji: '🛍️', pointsCost: 800, minLevel: 10, stock: 15, description: 'Sac en tissu recyclé de haute qualité.', bgColor: '#FFF3E0' },
  { id: 'rew_005', name: 'Planter un Arbre', category: 'Don caritatif', emoji: '🌳', pointsCost: 1500, minLevel: 15, stock: 999, description: "Financer la plantation d'un arbre dans le Nord-Cameroun.", bgColor: '#E8F5E9' },
  { id: 'rew_006', name: 'Cashback MTN', category: 'Cashback', emoji: '💰', pointsCost: 2000, minLevel: 20, stock: 5, description: 'Transfert de 2 000 FCFA vers votre Mobile Money MTN.', bgColor: '#FFF9C4' },
];

export const MOCK_COLLECTION_POINTS: CollectionPoint[] = [
  { id: 'cp_001', name: 'Point Domayo Centre', address: 'Marché Domayo, Maroua', lat: 10.591, lng: 14.316, distance: '0.3 km', types: ['plastique', 'verre', 'metal'], hours: 'Lun–Sam 7h–18h', capacity: 'disponible', rating: 4.5 },
  { id: 'cp_002', name: 'Centre de Tri Pitoare', address: 'Quartier Pitoare, Maroua', lat: 10.598, lng: 14.322, distance: '1.2 km', types: ['plastique', 'metal'], hours: 'Lun–Ven 8h–17h', capacity: 'presque_plein', rating: 4.0 },
  { id: 'cp_003', name: 'Point Vert Djarengol', address: 'Djarengol Kodek, Maroua', lat: 10.585, lng: 14.328, distance: '2.1 km', types: ['plastique', 'verre', 'metal', 'autre'], hours: 'Tous les jours 6h–20h', capacity: 'disponible', rating: 4.8 },
  { id: 'cp_004', name: 'Collecte Kongola', address: 'Rue du Commerce, Kongola', lat: 10.578, lng: 14.308, distance: '3.5 km', types: ['plastique'], hours: 'Mar–Dim 9h–16h', capacity: 'plein', rating: 3.5 },
];

export const MOCK_NOTIFICATIONS: AppNotification[] = [
  { id: 'n1', type: 'points', title: '22 EcoPoints crédités !', message: 'Votre demande #req_002 a été validée avec succès.', date: 'Il y a 2h', read: false, refId: 'req_002' },
  { id: 'n2', type: 'streak', title: 'Streak 7 jours !', message: 'Incroyable ! Bonus +25% sur votre prochain recyclage.', date: 'Hier', read: false },
  { id: 'n3', type: 'info', title: 'Agent assigné', message: 'Un agent se rend à votre domicile pour la collecte #req_003.', date: 'Hier', read: true, refId: 'req_003' },
  { id: 'n4', type: 'reward', title: 'Nouvelle récompense disponible', message: 'Le Bon Supermarché 2 000 FCFA est disponible pour votre niveau.', date: '24/03/2026', read: true },
];

export const MOCK_AI_RESULT: AIAnalysisResult = {
  waste_type: 'plastique', quality: 'bon', confidence: 0.87,
  is_duplicate: false, estimated_points: { min: 18, max: 27 },
  fraud_score: 0.05, processing_time_ms: 1240,
};
