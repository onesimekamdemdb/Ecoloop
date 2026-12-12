// ─────────────────────────────────────────────────────────────────────────────
// EcoLoop — Types partagés User ↔ Agent
// Ces structures de données sont identiques dans les deux applications.
// Toute modification doit être répercutée dans ecoloop-agent/constants/types.ts
// ─────────────────────────────────────────────────────────────────────────────

// ─── Primitives métier ────────────────────────────────────────────────────────
export type WasteType     = 'plastique' | 'metal' | 'verre' | 'autre';
export type QualityLevel  = 'mauvais' | 'moyen' | 'bon';
export type RequestStatus = 'en_attente' | 'en_cours' | 'validee' | 'rejetee' | 'expiree';
export type RequestMode   = 'depot' | 'collecte';

// ─── Entités ──────────────────────────────────────────────────────────────────

/**
 * Utilisateur recycleur
 * Correspond à la table `users` côté back-end
 */
export interface User {
  id:                string;
  firstName:         string;
  lastName:          string;
  phone:             string;
  email?:            string;
  city:              string;
  level:             number;       // Calculé : floor(0.5 × √totalPoints)
  levelName:         string;       // Ex: "Eco Engagé"
  totalPoints:       number;       // EcoPoints cumulés
  streak:            number;       // Jours consécutifs avec recyclage
  referralCode:      string;       // Code unique de parrainage
  totalRecyclings:   number;       // Nombre total de demandes validées
  totalKg:           number;       // Kg collectés au total
  co2Saved:          number;       // CO₂ évité estimé (kg)
  avatar:            string;       // Emoji ou URL avatar
  monthlyRecyclings: number;       // Recyclages ce mois-ci
  createdAt:         string;
}

/**
 * Demande de recyclage
 * Correspond à la table `requests` côté back-end
 * Objet central partagé entre User et Agent
 */
export interface RecyclingRequest {
  id:           string;
  userId:       string;
  agentId?:     string;
  wasteType:    WasteType;
  quality:      QualityLevel;
  status:       RequestStatus;
  mode:         RequestMode;
  estimatedKg:  number;        // Poids estimé par l'utilisateur
  weightKg:     number;        // Poids réel validé par l'agent (0 avant validation)
  points?:      number;        // EcoPoints crédités après validation
  date:         string;        // "Aujourd'hui", "Hier", "12/03/2026"
  time:         string;        // "09h30"
  imageUrl?:    string;        // URL de l'image soumise
  imageEmoji:   string;        // Emoji fallback (🧴, 🍾, 🥫, 📦)
  location?:    string;        // Adresse ou nom du point de collecte
  qrCode?:      string;        // Code QR de validation (ex: "ECO-QR-1024")
  agentNote?:   string;        // Commentaire de l'agent
  validatedAt?: string;        // Timestamp de la validation
  createdAt:    string;
}

/**
 * Récompense du catalogue
 * Correspond à la table `rewards` côté back-end
 */
export interface Reward {
  id:          string;
  name:        string;
  category:    string;
  emoji:       string;
  pointsCost:  number;
  minLevel:    number;
  stock:       number;
  description: string;
  bgColor:     string;
}

/**
 * Point de collecte géolocalisé
 * Correspond à la table `collection_points` côté back-end
 */
export interface CollectionPoint {
  id:        string;
  name:      string;
  address:   string;
  lat:       number;
  lng:       number;
  distance?: string;
  types:     WasteType[];
  hours:     string;
  capacity:  'disponible' | 'presque_plein' | 'plein';
  rating:    number;
}

/**
 * Notification in-app ou push
 */
export interface AppNotification {
  id:      string;
  type:    'points' | 'streak' | 'reward' | 'info' | 'alert';
  title:   string;
  message: string;
  date:    string;
  read:    boolean;
  refId?:  string;  // ID de la ressource liée (demande, récompense...)
}

/**
 * Résultat d'analyse IA
 * Retourné par POST /ai/analyze
 */
export interface AIAnalysisResult {
  waste_type:          WasteType;
  quality:             QualityLevel;
  confidence:          number;       // 0.0 – 1.0
  is_duplicate:        boolean;
  estimated_points:    { min: number; max: number };
  fraud_score:         number;       // 0.0 – 1.0
  processing_time_ms:  number;
}

// ─── Payload de validation agent ──────────────────────────────────────────────
/**
 * Corps de la requête PATCH /requests/:id/validate
 */
export interface ValidationPayload {
  requestId:   string;
  agentId:     string;
  quality:     QualityLevel;
  weightKg:    number;          // Poids réel pesé par l'agent
  qrCodeMatch: boolean;
  agentNote?:  string;
}

/**
 * Réponse de PATCH /requests/:id/validate
 */
export interface ValidationResult {
  success:       boolean;
  pointsAwarded: number;
  newBalance:    number;
  newStreak:     number;
  error?:        string;
}

// ─── Wrappers de réponse API standardisés ────────────────────────────────────
export interface ApiSuccess<T> {
  success: true;
  data:    T;
  token?:  string;
}

export interface ApiError {
  success: false;
  error:   string;
  code?:   number;
}

export type ApiResponse<T> = ApiSuccess<T> | ApiError;
