// ─────────────────────────────────────────────────────────────────────────────
// EcoLoop — Types partagés User ↔ Agent
// ─────────────────────────────────────────────────────────────────────────────

// ─── Primitives métier ────────────────────────────────────────────────────────
export type WasteType     = 'plastique' | 'metal' | 'verre' | 'autre';
export type QualityLevel  = 'mauvais' | 'moyen' | 'bon';
export type RequestStatus = 'en_attente' | 'en_cours' | 'validee' | 'rejetee' | 'expiree';
export type RequestMode   = 'depot' | 'collecte';

// ─── Entités ──────────────────────────────────────────────────────────────────

/**
 * Utilisateur recycleur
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
  weightKg:     number;        // Poids réel validé par l'agent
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
 * Supermarché / commerce partenaire (pour les bons d'achat)
 */
export interface PartnerStore {
  id:      string;
  name:    string;
  city:    string;
  address: string;
  logo:    string;
}

/**
 * Résultat d'un échange de récompense
 */
export interface RedeemResult {
  success:     boolean;
  message?:    string;
  pointsSpent?: number;
  info?:       string;   // Message contextuel (ex : "SMS dans 2 minutes", "code à présenter en caisse")
  error?:      string;
}

/**
 * Point de collecte géolocalisé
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
  refId?:  string; 
}

/**
 * Résultat d'analyse IA
 */
/**
 * Résultat d'analyse IA
 */
export interface AIAnalysisResult {
  waste_type:         WasteType;
  quality:            QualityLevel;
  confidence:         number;       // 0.0 – 1.0
  is_recyclable:      boolean;      // <--- AJOUTÉ : Pour savoir si on accepte le déchet
  explanation:        string;       // <--- AJOUTÉ : Le texte de l'IA (ex: "C'est une bouteille en PET")
  is_duplicate:       boolean;
  estimated_points:   { min: number; max: number };
  fraud_score:        number;       // 0.0 – 1.0
  processing_time_ms: number;
}

// ─── Payload de validation agent ──────────────────────────────────────────────
export interface ValidationPayload {
  requestId:   string;
  agentId:     string;
  quality:     QualityLevel;
  weightKg:    number;
  qrCodeMatch: boolean;
  agentNote?:  string;
}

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
/**
 * Payload de retrait Mobile Money
 */
export interface CashoutPayload {
  points:      number;       // EcoPoints à convertir
  fcfaAmount:  number;       // Montant FCFA calculé (points × CASH_RATE)
  phoneNumber: string;       // Numéro Mobile Money (format 6XXXXXXXX)
  accountName: string;       // Nom du compte Mobile Money
  operator:    'orange' | 'mtn';
}

/**
 * Résultat du retrait
 */
export interface CashoutResult {
  success:     boolean;
  message?:    string;
  reference?:  string;   // Numéro de transaction
  error?:      string;
}
