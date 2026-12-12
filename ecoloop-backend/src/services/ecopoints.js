// ─────────────────────────────────────────────────────────────────────────────
// EcoLoop Backend — Service de calcul des EcoPoints (100% Node.js)
// Formule identique au frontend pour validation serveur
// ─────────────────────────────────────────────────────────────────────────────

const calculatePoints = ({ mode, quality, weightKg = 0, actionsLast30Days = 0, streak = 0 }) => {
  const effort       = mode === 'depot' ? 1.5 : 1.0;
  const regularite   = 1 + Math.log(1 + Math.max(0, actionsLast30Days));
  const qualiteMap   = { bon: 1.2, moyen: 1.0, mauvais: 0.8 };
  const qualite      = qualiteMap[quality] ?? 1.0;

  let bonus = 1.0;
  if (streak >= 7)      bonus += 0.25;
  else if (streak >= 3) bonus += 0.10;
  bonus = Math.min(bonus, 2.0);

  const bonusPoids = weightKg > 0.5 ? Math.floor((weightKg - 0.5) * 2) : 0;
  return Math.round(10 * effort * regularite * qualite * bonus) + bonusPoids;
};

const calculateLevel = (totalPoints) => Math.max(1, Math.floor(0.5 * Math.sqrt(Math.max(0, totalPoints))));

const getLevelName = (level) => {
  if (level <= 5)  return 'Eco Débutant';
  if (level <= 10) return 'Eco Actif';
  if (level <= 20) return 'Eco Engagé';
  if (level <= 35) return 'Eco Leader';
  if (level <= 50) return 'Eco Champion';
  return 'Eco Master';
};

const estimatePointsRange = ({ mode, quality, actionsLast30Days = 0, streak = 0 }) => ({
  min: calculatePoints({ mode, quality, weightKg: 0,  actionsLast30Days, streak }),
  max: calculatePoints({ mode, quality, weightKg: 5,  actionsLast30Days, streak }),
});

const updateStreak = (lastRecyclingDate, currentStreak) => {
  if (!lastRecyclingDate) return 1;
  const today = new Date(); today.setHours(0,0,0,0);
  const last  = new Date(lastRecyclingDate); last.setHours(0,0,0,0);
  const diffDays = Math.floor((today - last) / 86400000);
  if (diffDays === 0) return currentStreak;
  if (diffDays === 1) return currentStreak + 1;
  return 1;
};

module.exports = { calculatePoints, calculateLevel, getLevelName, estimatePointsRange, updateStreak };
