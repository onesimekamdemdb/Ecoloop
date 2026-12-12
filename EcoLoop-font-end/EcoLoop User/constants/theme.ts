// ─────────────────────────────────────────────────────────────────────────────
// EcoLoop User — Design System / Theme
// Toutes les couleurs, espacements, rayons et ombres centralisés ici.
// Modifier ce fichier pour changer l'apparence globale de l'application.
// ─────────────────────────────────────────────────────────────────────────────

export const Colors = {
  // Couleurs principales
  primary:      '#1B6B3A',   // Vert EcoLoop — boutons, accents, icônes actives
  primaryLight: '#D6EAD7',   // Vert clair — fonds de badges, cartes légères
  primaryDark:  '#155230',   // Vert sombre — états pressés

  // Accent chaud (streaks, bonus, alertes positives)
  amber:        '#F0A500',
  amberLight:   '#FFF3CD',

  // Information (statuts en cours, info)
  blue:         '#1A4A8A',
  blueLight:    '#E6F1FB',

  // Erreur / rejet
  red:          '#C0392B',
  redLight:     '#FFEBEB',

  // Texte
  textDark:     '#2D2D2D',   // Corps principal
  textMuted:    '#888888',   // Labels, descriptions secondaires
  textLight:    '#BBBBBB',   // Placeholders, icônes inactives

  // Surfaces
  background:   '#F5F5F5',   // Fond global de l'app
  white:        '#FFFFFF',   // Cartes, modals, inputs
  border:       '#E0E0E0',   // Séparateurs, bordures d'inputs

  // Statuts des demandes
  statusPending:   '#F0A500',
  statusProgress:  '#1A4A8A',
  statusDone:      '#1B6B3A',
  statusRejected:  '#C0392B',
  statusExpired:   '#888888',
};

export const Spacing = {
  xs:  4,
  sm:  8,
  md:  16,
  lg:  24,
  xl:  32,
  xxl: 48,
};

export const Radius = {
  xs:   4,
  sm:   8,
  md:   12,
  lg:   16,
  xl:   24,
  full: 100,
};

export const FontSize = {
  xs:      10,
  sm:      12,
  md:      14,
  body:    15,
  lg:      16,
  xl:      18,
  h3:      20,
  h2:      24,
  h1:      28,
  display: 40,
};

export const Shadow = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 5,
  },
  primary: {
    shadowColor: '#1B6B3A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.32,
    shadowRadius: 10,
    elevation: 6,
  },
};

// Durées d'animation standardisées (ms)
export const Duration = {
  fast:   150,
  normal: 250,
  slow:   400,
};
