// ─────────────────────────────────────────────────────────────────────────────
// EcoLoop Agent — Historique des validations
// ─────────────────────────────────────────────────────────────────────────────

import React, { useEffect, useCallback, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Spacing, Radius, Shadow } from '../../constants/theme';
import { Icon } from '../../components/ui/Icon';
import { useAgent } from '../../context/AgentContext';
import type { RecyclingRequest, RequestStatus } from '../../constants/types';

const STATUS_CFG: Partial<Record<RequestStatus, { label: string; bg: string; color: string; icon: any }>> = {
  validee: { label: 'Validée', bg: Colors.greenLight,  color: Colors.green, icon: 'validated' },
  rejetee: { label: 'Rejetée', bg: Colors.redLight,    color: Colors.red,   icon: 'rejected'  },
};

export default function AgentHistoryScreen() {
  const { history, refreshHistory } = useAgent();
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => { refreshHistory(); }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refreshHistory();
    setRefreshing(false);
  }, []);

  // ── Métriques globales ─────────────────────────────────────────────────────
  const totalPts = history.reduce((sum, r) => sum + (r.points || 0), 0);
  const totalKg  = history.reduce((sum, r) => sum + (r.weightKg || 0), 0);
  const validated = history.filter(r => r.status === 'validee').length;
  const rejected  = history.filter(r => r.status === 'rejetee').length;

  return (
    <SafeAreaView style={s.safe} edges={['top']}>

      {/* ── En-tête avec métriques ── */}
      <View style={s.header}>
        <Text style={s.title}>Historique</Text>
        <View style={s.metricsRow}>
          <MetricBadge value={validated} label="Validées" color={Colors.green} />
          <MetricBadge value={rejected}  label="Rejetées" color={Colors.red} />
          <MetricBadge value={`${totalKg.toFixed(1)}kg`} label="Collectés" color={Colors.primary} />
          <MetricBadge value={totalPts} label="Pts distribués" color={Colors.amber} />
        </View>
      </View>

      {/* ── Liste ── */}
      <FlatList
        data={history}
        keyExtractor={r => r.id}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
        }
        contentContainerStyle={{ padding: Spacing.md, paddingBottom: 32 }}
        ListEmptyComponent={() => (
          <View style={s.empty}>
            <Icon name="stats" size={48} color={Colors.primaryLight} animated />
            <Text style={s.emptyTitle}>Aucune validation encore</Text>
            <Text style={s.emptyDesc}>Votre historique de validations apparaîtra ici.</Text>
          </View>
        )}
        renderItem={({ item }) => <HistoryCard req={item} />}
      />
    </SafeAreaView>
  );
}

function HistoryCard({ req }: { req: RecyclingRequest }) {
  const cfg = STATUS_CFG[req.status] ?? STATUS_CFG.validee!;
  return (
    <View style={s.card}>
      {/* Icône type de déchet */}
      <View style={s.cardIcon}>
        <Icon
          name={{ plastique:'plastic', metal:'metal', verre:'glass', autre:'other-waste' }[req.wasteType] as any}
          size={22}
          color={Colors.primary}
        />
      </View>

      {/* Informations */}
      <View style={s.cardInfo}>
        <Text style={s.cardUser}>{req.userId}</Text>
        <Text style={s.cardType}>
          {req.wasteType}
          {req.weightKg > 0 && ` · ${req.weightKg} kg`}
          {' · '}{req.quality}
        </Text>
        <Text style={s.cardDate}>{req.date} · {req.time}</Text>
        {req.agentNote && (
          <Text style={s.cardNote}>Note : {req.agentNote}</Text>
        )}
      </View>

      {/* Badge statut + points */}
      <View style={s.cardRight}>
        {req.points ? (
          <Text style={s.cardPts}>+{req.points} pts</Text>
        ) : null}
        <View style={[s.statusBadge, { backgroundColor: cfg.bg }]}>
          <Icon name={cfg.icon} size={10} color={cfg.color} />
          <Text style={[s.statusTxt, { color: cfg.color }]}>{cfg.label}</Text>
        </View>
      </View>
    </View>
  );
}

function MetricBadge({ value, label, color }: { value: string | number; label: string; color: string }) {
  return (
    <View style={s.metric}>
      <Text style={[s.metricVal, { color }]}>{value}</Text>
      <Text style={s.metricLbl}>{label}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  safe:       { flex: 1, backgroundColor: Colors.background },
  header:     { backgroundColor: Colors.white, paddingHorizontal: Spacing.md, paddingTop: Spacing.md, paddingBottom: Spacing.sm, borderBottomWidth: 1, borderBottomColor: Colors.border },
  title:      { fontSize: 22, fontWeight: '800', color: Colors.textDark, marginBottom: Spacing.sm },
  metricsRow: { flexDirection: 'row', gap: Spacing.md, paddingBottom: Spacing.sm, flexWrap: 'wrap' },
  metric:     { alignItems: 'center' },
  metricVal:  { fontSize: 18, fontWeight: '800' },
  metricLbl:  { fontSize: 10, color: Colors.textMuted, marginTop: 1 },
  empty:      { alignItems: 'center', paddingTop: 80, paddingHorizontal: Spacing.xl },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: Colors.textDark, marginTop: Spacing.sm },
  emptyDesc:  { fontSize: 14, color: Colors.textMuted, textAlign: 'center', marginTop: 6 },
  card:       { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.white, borderRadius: Radius.md, padding: Spacing.md, marginBottom: 8, gap: Spacing.sm, ...Shadow.sm },
  cardIcon:   { width: 44, height: 44, borderRadius: Radius.sm, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  cardInfo:   { flex: 1, gap: 2 },
  cardUser:   { fontSize: 13, fontWeight: '700', color: Colors.textDark },
  cardType:   { fontSize: 11, color: Colors.textMuted, textTransform: 'capitalize' },
  cardDate:   { fontSize: 10, color: Colors.textMuted },
  cardNote:   { fontSize: 10, color: Colors.amber, fontStyle: 'italic' },
  cardRight:  { alignItems: 'flex-end', gap: 4, flexShrink: 0 },
  cardPts:    { fontSize: 14, fontWeight: '800', color: Colors.primary },
  statusBadge:{ flexDirection: 'row', alignItems: 'center', gap: 3, borderRadius: Radius.full, paddingHorizontal: 8, paddingVertical: 3 },
  statusTxt:  { fontSize: 10, fontWeight: '700' },
});
