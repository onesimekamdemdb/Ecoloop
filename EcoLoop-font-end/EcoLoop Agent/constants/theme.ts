// ─────────────────────────────────────────────────────────────────────────────
// EcoLoop Agent — Design System / Theme
// Thème bleu professionnel pour les agents terrain.
// Même structure que le thème User pour cohérence.
// ─────────────────────────────────────────────────────────────────────────────

export const Colors = {
  // Primaires — Bleu agent
  primary:      '#1A4A8A',
  primaryLight: '#E6F1FB',
  primaryDark:  '#0F2D5C',

  // Accent chaud
  amber:        '#F0A500',
  amberLight:   '#FFF3CD',

  // Info
  blue:         '#1A4A8A',
  blueLight:    '#E6F1FB',

  // Succès
  green:        '#1B6B3A',
  greenLight:   '#D6EAD7',

  // Erreur
  red:          '#C0392B',
  redLight:     '#FFEBEB',

  // Texte
  textDark:     '#2D2D2D',
  textMuted:    '#888888',
  textLight:    '#BBBBBB',

  // Surfaces
  background:   '#F5F5F5',
  white:        '#FFFFFF',
  border:       '#E0E0E0',
};

export const Spacing = {
  xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48,
};

export const Radius = {
  xs: 4, sm: 8, md: 12, lg: 16, xl: 24, full: 100,
};

export const FontSize = {
  xs: 10, sm: 12, md: 14, body: 15, lg: 16, xl: 18,
  h3: 20, h2: 24, h1: 28,
};

export const Shadow = {
  sm: { shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 3, elevation: 2 },
  md: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 8, elevation: 3 },
  lg: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.12, shadowRadius: 16, elevation: 5 },
  primary: { shadowColor: '#1A4A8A', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.32, shadowRadius: 10, elevation: 6 },
};

export const Duration = { fast: 150, normal: 250, slow: 400 };
