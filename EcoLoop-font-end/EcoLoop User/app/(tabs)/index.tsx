// ─────────────────────────────────────────────────────────────────────────────
// EcoLoop User — Dashboard (Accueil) — DONNÉES RÉELLES UNIQUEMENT
// ─────────────────────────────────────────────────────────────────────────────

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  RefreshControl, Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Colors, Spacing, Radius, Shadow } from '../../constants/theme';
import { Icon } from '../../components/ui/Icon';
import { useUser } from '../../context/UserContext';
import EcoPointsCard from '../../components/EcoPointsCard';
import RequestCard from '../../components/RequestCard';
import { DashboardSkeleton } from '../../components/ui/Loader';

// ── Helpers ───────────────────────────────────────────────────────────────────

/** Emoji et couleur selon le type de déchet */
const wasteInfo: Record<string, { emoji: string; color: string; label: string }> = {
  plastique: { emoji: '🧴', color: '#2196F3', label: 'Plastique' },
  metal:     { emoji: '🥫', color: '#9E9E9E', label: 'Métal' },
  verre:     { emoji: '🍶', color: '#4CAF50', label: 'Verre' },
  autre:     { emoji: '♻️', color: '#FF9800', label: 'Autre' },
};

/** Résumé des types de déchets recyclés */
function buildWasteSummary(requests: any[]) {
  const counts: Record<string, number> = {};
  const kgs:    Record<string, number> = {};
  for (const r of requests) {
    if (!r.wasteType) continue;
    counts[r.wasteType] = (counts[r.wasteType] || 0) + 1;
    kgs[r.wasteType]    = (kgs[r.wasteType]    || 0) + (r.estimatedKg || 0);
  }
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .map(([type, count]) => ({ type, count, kg: kgs[type] || 0, ...(wasteInfo[type] || wasteInfo.autre) }));
}

// ── Composant principal ────────────────────────────────────────────────────────
export default function HomeScreen() {
  const { user, requests, refreshUser, refreshRequests, unreadCount } = useUser();
  const [loading,    setLoading]    = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => { load(); }, []);

  const load = async () => {
    setLoading(true);
    await Promise.all([refreshUser(), refreshRequests()]);
    setLoading(false);
    Animated.timing(fadeAnim, { toValue: 1, duration: 350, useNativeDriver: true }).start();
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([refreshUser(), refreshRequests()]);
    setRefreshing(false);
  }, []);

  if (loading || !user) return <DashboardSkeleton />;

  // ── Données réelles calculées ────────────────────────────────────────────
  const recent       = requests.slice(0, 3);
  const wasteSummary = buildWasteSummary(requests);

  // Objectif mensuel dynamique selon le niveau
  const goalByLevel  = [0, 5, 10, 15, 20, 30];
  const goal         = goalByLevel[Math.min(user.level || 1, goalByLevel.length - 1)];
  const progress     = goal > 0 ? Math.min(user.monthlyRecyclings / goal, 1) : 0;
  const remaining    = Math.max(goal - user.monthlyRecyclings, 0);

  // Salutation selon l'heure
  const hour     = new Date().getHours();
  const greeting = hour < 12 ? 'Bonjour' : hour < 18 ? 'Bon après-midi' : 'Bonsoir';

  // Stat CO2 formatée
  const co2 = user.co2Saved > 0
    ? user.co2Saved >= 1 ? `${user.co2Saved.toFixed(1)}kg` : `${(user.co2Saved * 1000).toFixed(0)}g`
    : '0g';

  const hasRecycled = requests.length > 0;

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <Animated.ScrollView
        style={{ opacity: fadeAnim }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
        }
      >
        {/* ── Header ── */}
        <View style={s.header}>
          <View>
            <Text style={s.greeting}>{greeting}, {user.firstName} 👋</Text>
            <Text style={s.sub}>
              {hasRecycled
                ? `${user.totalRecyclings} recyclage${user.totalRecyclings > 1 ? 's' : ''} au total`
                : 'Prêt à recycler aujourd\'hui ?'}
            </Text>
          </View>
          <TouchableOpacity
            style={s.notifBtn}
            onPress={() => router.push('/(tabs)/notifications')}
          >
            <Icon name="bell" size={24} color={Colors.textDark} pulse={unreadCount > 0} />
            {unreadCount > 0 && (
              <View style={s.notifDot}>
                <Text style={s.notifDotTxt}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* ── EcoPoints (données réelles) ── */}
        <EcoPointsCard
          points={user.totalPoints}
          level={user.level}
          levelName={user.levelName}
          streak={user.streak}
        />

        {/* ── CTA Principal ── */}
        <TouchableOpacity
          style={s.cta}
          onPress={() => router.push('/(tabs)/recycler')}
          activeOpacity={0.88}
        >
          <Icon name="recycle" size={22} color={Colors.white} animated />
          <Text style={s.ctaText}>
            {hasRecycled ? 'Recycler à nouveau' : 'Commencer à recycler'}
          </Text>
          <Icon name="next" size={18} color="rgba(255,255,255,0.6)" />
        </TouchableOpacity>

        {/* ── Stats rapides réelles ── */}
        <View style={s.statsRow}>
          <StatCard
            icon="recycle"
            value={user.monthlyRecyclings}
            label="Ce mois"
            color={Colors.primary}
          />
          <StatCard
            icon="weight"
            value={user.totalKg > 0 ? `${user.totalKg.toFixed(1)}kg` : '0kg'}
            label="Collectés"
            color={Colors.blue}
          />
          <StatCard
            icon="co2"
            value={co2}
            label="CO₂ évité"
            color="#4CAF50"
          />
        </View>

        {/* ── Objectif du mois (réel selon niveau) ── */}
        {goal > 0 && (
          <View style={s.card}>
            <View style={s.cardRow}>
              <Icon name="trophy" size={16} color={Colors.primary} />
              <Text style={s.cardTitle}>Objectif du mois — Niveau {user.level}</Text>
              <Text style={s.cardCount}>{user.monthlyRecyclings}/{goal}</Text>
            </View>
            <View style={s.bar}>
              <View style={[s.barFill, { width: `${progress * 100}%` as any }]} />
            </View>
            <Text style={s.cardNote}>
              {remaining > 0
                ? `Plus que ${remaining} recyclage${remaining > 1 ? 's' : ''} pour le bonus mensuel 🎯`
                : '🏆 Objectif atteint ! Bonus +20% actif ce mois.'}
            </Text>
          </View>
        )}

        {/* ── Types de déchets recyclés (données réelles) ── */}
        {wasteSummary.length > 0 && (
          <View style={s.card}>
            <View style={s.cardRow}>
              <Icon name="leaf" size={16} color={Colors.primary} />
              <Text style={s.cardTitle}>Mes recyclages par type</Text>
            </View>
            <View style={s.wasteGrid}>
              {wasteSummary.map(w => (
                <View key={w.type} style={s.wasteItem}>
                  <Text style={s.wasteEmoji}>{w.emoji}</Text>
                  <Text style={s.wasteCount}>{w.count}</Text>
                  <Text style={s.wasteLabel}>{w.label}</Text>
                  {w.kg > 0 && (
                    <Text style={s.wasteKg}>{w.kg.toFixed(1)}kg</Text>
                  )}
                </View>
              ))}
            </View>
          </View>
        )}

        {/* ── Streak banner (seulement si actif) ── */}
        {user.streak >= 3 && (
          <View style={s.streakBanner}>
            <Icon name="streak" size={18} color={Colors.amber} />
            <Text style={s.streakText}>
              Streak {user.streak} jours 🔥 — Bonus +{user.streak >= 7 ? '25' : '10'}% actif !
            </Text>
          </View>
        )}

        {/* ── Carte des dépôts ── */}
        <TouchableOpacity style={s.mapCard} onPress={() => router.push('/(tabs)/map')}>
          <Icon name="map" size={22} color={Colors.blue} animated />
          <View style={{ flex: 1 }}>
            <Text style={s.mapTitle}>Trouver un point de dépôt</Text>
            <Text style={s.mapSub}>Centres de collecte près de vous</Text>
          </View>
          <Icon name="next" size={18} color={Colors.blue} />
        </TouchableOpacity>

        {/* ── Historique récent ── */}
        <View style={s.sectionHeader}>
          <Text style={s.sectionTitle}>Mes derniers recyclages</Text>
          {requests.length > 3 && (
            <TouchableOpacity onPress={() => router.push('/(tabs)/requests')}>
              <Text style={s.sectionLink}>Voir tout ({requests.length})</Text>
            </TouchableOpacity>
          )}
        </View>

        {recent.length === 0 ? (
          <View style={s.empty}>
            <Text style={{ fontSize: 48, marginBottom: 12 }}>🌱</Text>
            <Text style={s.emptyTitle}>Aucun recyclage pour l'instant</Text>
            <Text style={s.emptyDesc}>
              Scannez un objet recyclable pour commencer{'\n'}et gagner vos premiers EcoPoints !
            </Text>
            <TouchableOpacity
              style={s.emptyBtn}
              onPress={() => router.push('/(tabs)/recycler')}
            >
              <Text style={s.emptyBtnText}>Scanner maintenant →</Text>
            </TouchableOpacity>
          </View>
        ) : (
          recent.map(r => (
            <RequestCard
              key={r.id}
              request={r}
              onPress={() => router.push('/(tabs)/requests')}
            />
          ))
        )}

        {/* ── Parrainage (code réel de l'utilisateur) ── */}
        {user.referralCode && (
          <View style={s.referralCard}>
            <Icon name="gift" size={22} color={Colors.primary} />
            <View style={{ flex: 1 }}>
              <Text style={s.referralTitle}>Invitez un ami</Text>
              <Text style={s.referralDesc}>+30 EcoPoints par parrainage validé</Text>
              <Text style={s.referralCode}>{user.referralCode}</Text>
            </View>
            <Icon name="share" size={20} color={Colors.primary} />
          </View>
        )}

        <View style={{ height: 32 }} />
      </Animated.ScrollView>
    </SafeAreaView>
  );
}

// ── Sous-composants ────────────────────────────────────────────────────────────

function StatCard({
  icon, value, label, color,
}: {
  icon: any; value: string | number; label: string; color?: string;
}) {
  return (
    <View style={s.statCard}>
      <Icon name={icon} size={20} color={color || Colors.primary} />
      <Text style={[s.statVal, color ? { color } : {}]}>{value}</Text>
      <Text style={s.statLbl}>{label}</Text>
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  safe:          { flex: 1, backgroundColor: Colors.background },

  header:        { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: Colors.white, paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm + 4, marginBottom: Spacing.sm },
  greeting:      { fontSize: 16, fontWeight: '700', color: Colors.textDark },
  sub:           { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  notifBtn:      { position: 'relative', padding: 4 },
  notifDot:      { position: 'absolute', top: 0, right: 0, width: 18, height: 18, borderRadius: 9, backgroundColor: '#E53935', alignItems: 'center', justifyContent: 'center' },
  notifDotTxt:   { color: '#fff', fontSize: 9, fontWeight: '800' },

  cta:           { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.primary, marginHorizontal: Spacing.md, marginBottom: Spacing.sm, borderRadius: Radius.md, height: 52, paddingHorizontal: Spacing.md, gap: Spacing.sm, ...(Shadow as any).primary },
  ctaText:       { flex: 1, fontSize: 16, fontWeight: '700', color: Colors.white },

  statsRow:      { flexDirection: 'row', gap: Spacing.sm, marginHorizontal: Spacing.md, marginBottom: Spacing.sm },
  statCard:      { flex: 1, backgroundColor: Colors.white, borderRadius: Radius.md, padding: Spacing.sm, alignItems: 'center', gap: 3, ...(Shadow as any).sm },
  statVal:       { fontSize: 15, fontWeight: '800', color: Colors.primary },
  statLbl:       { fontSize: 9, color: Colors.textMuted, textAlign: 'center' },

  card:          { backgroundColor: Colors.white, marginHorizontal: Spacing.md, marginBottom: Spacing.sm, borderRadius: Radius.md, padding: Spacing.md, ...(Shadow as any).sm },
  cardRow:       { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: Spacing.sm },
  cardTitle:     { fontSize: 13, fontWeight: '700', color: Colors.textDark, flex: 1 },
  cardCount:     { fontSize: 12, fontWeight: '700', color: Colors.primary },
  bar:           { height: 6, backgroundColor: Colors.background, borderRadius: 3, overflow: 'hidden', marginBottom: Spacing.xs },
  barFill:       { height: 6, backgroundColor: Colors.primary, borderRadius: 3 },
  cardNote:      { fontSize: 11, color: Colors.textMuted },

  // Grille types de déchets
  wasteGrid:     { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, marginTop: 4 },
  wasteItem:     { flex: 1, minWidth: 70, alignItems: 'center', backgroundColor: Colors.background, borderRadius: Radius.sm, padding: Spacing.sm },
  wasteEmoji:    { fontSize: 26, marginBottom: 4 },
  wasteCount:    { fontSize: 18, fontWeight: '800', color: Colors.textDark },
  wasteLabel:    { fontSize: 10, color: Colors.textMuted, marginTop: 1 },
  wasteKg:       { fontSize: 10, color: Colors.primary, fontWeight: '600', marginTop: 2 },

  streakBanner:  { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, backgroundColor: Colors.amberLight, marginHorizontal: Spacing.md, marginBottom: Spacing.sm, borderRadius: Radius.md, padding: Spacing.sm + 2, borderLeftWidth: 3, borderLeftColor: Colors.amber },
  streakText:    { fontSize: 13, fontWeight: '600', color: '#854F0B', flex: 1 },

  mapCard:       { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, backgroundColor: Colors.blueLight, marginHorizontal: Spacing.md, marginBottom: Spacing.sm, borderRadius: Radius.md, padding: Spacing.md, borderLeftWidth: 3, borderLeftColor: Colors.blue },
  mapTitle:      { fontSize: 13, fontWeight: '700', color: Colors.blue },
  mapSub:        { fontSize: 11, color: Colors.blue, opacity: 0.75, marginTop: 1 },

  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Spacing.md, marginBottom: Spacing.sm, marginTop: 4 },
  sectionTitle:  { fontSize: 15, fontWeight: '700', color: Colors.textDark },
  sectionLink:   { fontSize: 13, color: Colors.primary, fontWeight: '600' },

  empty:         { alignItems: 'center', paddingVertical: Spacing.xl, paddingHorizontal: Spacing.lg },
  emptyTitle:    { fontSize: 17, fontWeight: '700', color: Colors.textDark, marginBottom: 8 },
  emptyDesc:     { fontSize: 13, color: Colors.textMuted, textAlign: 'center', lineHeight: 20, marginBottom: 20 },
  emptyBtn:      { backgroundColor: Colors.primary, paddingHorizontal: 24, paddingVertical: 12, borderRadius: Radius.md },
  emptyBtnText:  { color: '#fff', fontWeight: '700', fontSize: 14 },

  referralCard:  { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, backgroundColor: Colors.primaryLight, marginHorizontal: Spacing.md, marginTop: Spacing.sm, borderRadius: Radius.md, padding: Spacing.md },
  referralTitle: { fontSize: 13, fontWeight: '700', color: Colors.primary },
  referralDesc:  { fontSize: 11, color: Colors.primary, opacity: 0.8, marginTop: 1 },
  referralCode:  { fontSize: 16, fontWeight: '800', color: Colors.primary, letterSpacing: 3, marginTop: 4 },
});
