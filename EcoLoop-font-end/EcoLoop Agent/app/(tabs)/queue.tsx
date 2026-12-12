// ─────────────────────────────────────────────────────────────────────────────
// EcoLoop Agent — File d'attente
// Liste de toutes les demandes assignées à l'agent avec filtres et navigation
// vers le scanner.
// ─────────────────────────────────────────────────────────────────────────────

import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList,
  TouchableOpacity, RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Colors, Spacing, Radius, Shadow } from '../../constants/theme';
import { Icon } from '../../components/ui/Icon';
import { useAgent } from '../../context/AgentContext';
import type { RecyclingRequest, RequestStatus } from '../../constants/types';

// Filtres disponibles
const FILTERS: { label: string; value: RequestStatus | 'all' }[] = [
  { label: 'Toutes',    value: 'all' },
  { label: 'Attente',   value: 'en_attente' },
  { label: 'En cours',  value: 'en_cours' },
];

export default function AgentQueueScreen() {
  const { queue, refreshQueue } = useAgent();
  const [filter, setFilter]     = useState<RequestStatus | 'all'>('all');
  const [refreshing, setRefreshing] = useState(false);

  const filtered = filter === 'all'
    ? queue
    : queue.filter(r => r.status === filter);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refreshQueue();
    setRefreshing(false);
  }, []);

  const pending  = queue.filter(r => r.status === 'en_attente').length;
  const inProg   = queue.filter(r => r.status === 'en_cours').length;

  return (
    <SafeAreaView style={s.safe} edges={['top']}>

      {/* ── En-tête ── */}
      <View style={s.header}>
        <Text style={s.title}>File d'attente</Text>
        <View style={s.headerStats}>
          <View style={s.hStat}>
            <View style={[s.hStatDot, { backgroundColor: Colors.amber }]} />
            <Text style={s.hStatTxt}>{pending} attente</Text>
          </View>
          <View style={s.hStat}>
            <View style={[s.hStatDot, { backgroundColor: Colors.primary }]} />
            <Text style={s.hStatTxt}>{inProg} en cours</Text>
          </View>
        </View>
      </View>

      {/* ── Filtres ── */}
      <View style={s.filterBar}>
        {FILTERS.map(f => (
          <TouchableOpacity
            key={f.value}
            style={[s.chip, filter === f.value && s.chipActive]}
            onPress={() => setFilter(f.value)}
          >
            <Text style={[s.chipTxt, filter === f.value && s.chipTxtActive]}>
              {f.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* ── Liste ── */}
      <FlatList
        data={filtered}
        keyExtractor={r => r.id}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
        }
        contentContainerStyle={{ padding: Spacing.md, paddingBottom: 32 }}
        ListEmptyComponent={() => (
          <View style={s.empty}>
            <Icon name="check" size={48} color={Colors.primaryLight} animated />
            <Text style={s.emptyTitle}>Aucune demande</Text>
            <Text style={s.emptyDesc}>
              {filter === 'all'
                ? 'La file d\'attente est vide. Toutes les demandes ont été traitées.'
                : 'Aucune demande avec ce statut.'}
            </Text>
          </View>
        )}
        renderItem={({ item }) => (
          <QueueCard
            req={item}
            onScan={() => router.push('/(tabs)/scan')}
          />
        )}
      />

    </SafeAreaView>
  );
}

// ─── Carte de demande ─────────────────────────────────────────────────────────
function QueueCard({
  req, onScan,
}: {
  req: RecyclingRequest; onScan: () => void;
}) {
  const isUrgent = req.status === 'en_cours';

  return (
    <View style={[s.card, isUrgent && s.cardUrgent]}>

      {/* Icône type */}
      <View style={s.cardIconWrap}>
        <Icon
          name={{ plastique:'plastic', metal:'metal', verre:'glass', autre:'other-waste' }[req.wasteType] as any}
          size={22}
          color={Colors.primary}
        />
      </View>

      {/* Infos */}
      <View style={s.cardInfo}>
        <View style={s.cardTopRow}>
          <Text style={s.cardUser}>{req.userId}</Text>
          {isUrgent && (
            <View style={s.urgentBadge}>
              <Icon name="alert" size={10} color={Colors.amber} />
              <Text style={s.urgentTxt}>En cours</Text>
            </View>
          )}
        </View>

        <Text style={s.cardType}>
          {req.wasteType} · {req.estimatedKg} kg estimé
          {' · '}{req.mode === 'depot' ? 'Dépôt' : 'Collecte'}
        </Text>

        <View style={s.cardMeta}>
          <Icon name="location" size={11} color={Colors.textMuted} />
          <Text style={s.cardAddr} numberOfLines={1}>{req.location || 'Adresse non définie'}</Text>
        </View>

        <View style={s.cardMeta}>
          <Icon name="timer" size={11} color={Colors.blue} />
          <Text style={s.cardTime}>{req.date} · {req.time}</Text>
          {req.qrCode && (
            <Text style={s.cardQr}> · {req.qrCode}</Text>
          )}
        </View>
      </View>

      {/* Bouton scan */}
      <TouchableOpacity style={s.scanBtn} onPress={onScan} activeOpacity={0.8}>
        <Icon name="scan-qr" size={18} color={Colors.white} />
        <Text style={s.scanBtnTxt}>Scanner</Text>
      </TouchableOpacity>

    </View>
  );
}

const s = StyleSheet.create({
  safe:       { flex: 1, backgroundColor: Colors.background },

  header:     { backgroundColor: Colors.white, paddingHorizontal: Spacing.md, paddingTop: Spacing.md, paddingBottom: Spacing.sm, borderBottomWidth: 1, borderBottomColor: Colors.border },
  title:      { fontSize: 22, fontWeight: '800', color: Colors.textDark, marginBottom: Spacing.sm },
  headerStats:{ flexDirection: 'row', gap: Spacing.md },
  hStat:      { flexDirection: 'row', alignItems: 'center', gap: 5 },
  hStatDot:   { width: 8, height: 8, borderRadius: 4 },
  hStatTxt:   { fontSize: 12, color: Colors.textMuted, fontWeight: '500' },

  filterBar:  { flexDirection: 'row', backgroundColor: Colors.white, borderBottomWidth: 1, borderBottomColor: Colors.border, paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, gap: 8 },
  chip:       { flex: 1, height: 34, borderRadius: 8, borderWidth: 1.5, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center' },
  chipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipTxt:    { fontSize: 11, fontWeight: '600', color: Colors.textMuted },
  chipTxtActive: { color: Colors.white, fontWeight: '700' },

  empty:      { alignItems: 'center', paddingTop: 80, paddingHorizontal: Spacing.xl },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: Colors.textDark, marginTop: Spacing.sm },
  emptyDesc:  { fontSize: 14, color: Colors.textMuted, textAlign: 'center', marginTop: 6, lineHeight: 20 },

  card:       { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.white, borderRadius: Radius.md, padding: Spacing.md, marginBottom: 8, gap: Spacing.sm, ...Shadow.sm },
  cardUrgent: { borderLeftWidth: 3, borderLeftColor: Colors.amber },
  cardIconWrap:{ width: 44, height: 44, borderRadius: Radius.sm, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  cardInfo:   { flex: 1, gap: 2 },
  cardTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardUser:   { fontSize: 13, fontWeight: '700', color: Colors.textDark },
  urgentBadge:{ flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: Colors.amberLight, borderRadius: Radius.full, paddingHorizontal: 6, paddingVertical: 2 },
  urgentTxt:  { fontSize: 9, fontWeight: '700', color: '#854F0B' },
  cardType:   { fontSize: 11, color: Colors.textMuted, textTransform: 'capitalize' },
  cardMeta:   { flexDirection: 'row', alignItems: 'center', gap: 4 },
  cardAddr:   { fontSize: 10, color: Colors.textMuted, flex: 1 },
  cardTime:   { fontSize: 10, fontWeight: '600', color: Colors.blue },
  cardQr:     { fontSize: 10, color: Colors.textMuted, fontFamily: 'monospace' },

  scanBtn:    { backgroundColor: Colors.primary, borderRadius: Radius.md, paddingHorizontal: Spacing.sm, paddingVertical: Spacing.sm, alignItems: 'center', gap: 3, flexShrink: 0 },
  scanBtnTxt: { color: Colors.white, fontSize: 10, fontWeight: '700' },
});
