import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Animated, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Colors, Spacing, Radius, Shadow } from '../../constants/theme';
import { Icon } from '../../components/ui/Icon';
import { useAgent } from '../../context/AgentContext';
import { getAgentStats } from '../../services/api';

export default function AgentDashboard() {
  const { agent, queue, refreshAgent, refreshQueue } = useAgent();
  const [stats, setStats] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => { load(); }, []);
  const load = async () => {
    await Promise.all([refreshAgent(), refreshQueue()]);
    const s = await getAgentStats(); setStats(s);
    Animated.timing(fadeAnim, { toValue: 1, duration: 350, useNativeDriver: true }).start();
  };
  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  if (!agent) return null;
  const progress = agent.todayTotal > 0 ? Math.min(agent.todayDone / agent.todayTotal, 1) : 0;
  const pending  = queue.filter(r => r.status === 'en_attente').length;
  const inProg   = queue.filter(r => r.status === 'en_cours').length;

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <View style={s.header}>
        <View style={s.avatar}><Icon name="worker" size={26} color={Colors.white} /></View>
        <View style={s.headerInfo}>
          <Text style={s.agentName}>{agent.firstName} {agent.lastName}</Text>
          <View style={s.zoneRow}><Icon name="location" size={12} color="rgba(255,255,255,0.7)" /><Text style={s.zone}>{agent.zone}</Text></View>
        </View>
        <View style={s.badgeWrap}><Text style={s.badgeTxt}>{agent.badge}</Text></View>
      </View>

      <Animated.ScrollView style={{ opacity: fadeAnim }} showsVerticalScrollIndicator={false} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />}>
        <View style={s.progressCard}>
          <View style={s.progressRow}>
            <View style={s.progressLeft}><Icon name="timer" size={16} color={Colors.primary} /><Text style={s.progressTitle}>Tournée du jour</Text></View>
            <Text style={s.progressCount}>{agent.todayDone} / {agent.todayTotal}</Text>
          </View>
          <View style={s.bar}><View style={[s.barFill, { width: `${progress * 100}%` as any }]} /></View>
          <Text style={s.progressNote}>{agent.todayTotal - agent.todayDone > 0 ? `${agent.todayTotal - agent.todayDone} demande(s) restante(s)` : '🎉 Tournée terminée !'}</Text>
        </View>

        <View style={s.statsGrid}>
          {[{ icon:'check', v: agent.todayDone, l: 'Validées', c: Colors.green },{ icon:'pending', v: pending, l: 'En attente', c: Colors.amber },{ icon:'inprogress', v: inProg, l: 'En cours', c: Colors.primary },{ icon:'star', v: agent.rating, l: 'Ma note', c: Colors.amber }].map((st, i) => (
            <TouchableOpacity key={i} style={s.statBox} onPress={i < 3 ? () => router.push('/(tabs)/queue') : undefined} activeOpacity={i < 3 ? 0.75 : 1}>
              <Icon name={st.icon as any} size={20} color={st.c} />
              <Text style={[s.statVal, { color: st.c }]}>{st.v}</Text>
              <Text style={s.statLbl}>{st.l}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity style={s.ctaScan} onPress={() => router.push('/(tabs)/scan')} activeOpacity={0.88}>
          <Icon name="scan-qr" size={24} color={Colors.white} animated />
          <Text style={s.ctaText}>Scanner un QR code</Text>
          <Icon name="next" size={18} color="rgba(255,255,255,0.6)" />
        </TouchableOpacity>

        <View style={s.sectionHeader}>
          <Icon name="list" size={16} color={Colors.textDark} />
          <Text style={s.sectionTitle}>Prochaines demandes</Text>
          <TouchableOpacity onPress={() => router.push('/(tabs)/queue')} style={{ marginLeft: 'auto' }}><Text style={s.sectionLink}>Voir tout</Text></TouchableOpacity>
        </View>
        {queue.length === 0 ? (
          <View style={s.emptyQueue}><Icon name="check" size={36} color={Colors.primaryLight} animated /><Text style={s.emptyTxt}>File vide</Text></View>
        ) : (
          queue.slice(0, 3).map(req => (
            <TouchableOpacity key={req.id} style={s.queueItem} onPress={() => router.push('/(tabs)/queue')} activeOpacity={0.75}>
              <View style={s.queueIcon}><Icon name={{ plastique:'plastic', metal:'metal', verre:'glass', autre:'other-waste' }[req.wasteType] as any} size={20} color={Colors.primary} /></View>
              <View style={s.queueInfo}>
                <Text style={s.queueUser}>{req.userId}</Text>
                <Text style={s.queueType}>{req.wasteType} · {req.estimatedKg}kg · {req.mode === 'depot' ? 'Dépôt' : 'Collecte'}</Text>
                <View style={s.queueMeta}><Icon name="location" size={11} color={Colors.textMuted} /><Text style={s.queueAddr}>{req.location || '–'}</Text></View>
              </View>
              <View style={s.queueTime}><Icon name="timer" size={12} color={Colors.blue} /><Text style={s.queueTimeTxt}>{req.time}</Text></View>
            </TouchableOpacity>
          ))
        )}

        {stats && (
          <>
            <View style={[s.sectionHeader, { marginTop: Spacing.sm }]}>
              <Icon name="stats" size={16} color={Colors.textDark} />
              <Text style={s.sectionTitle}>Performance</Text>
            </View>
            <View style={s.perfCard}>
              {[['Validations ce mois', stats.monthTotal, 'check'],['Temps moyen', stats.avgValidationTime, 'timer'],['Total historique', agent.totalValidated, 'trophy']].map(([l,v,ic]) => (
                <View key={l as string} style={s.perfRow}>
                  <Icon name={ic as any} size={16} color={Colors.primary} />
                  <Text style={s.perfLbl}>{l}</Text>
                  <Text style={s.perfVal}>{v}</Text>
                </View>
              ))}
            </View>
          </>
        )}
        <View style={{ height: 24 }} />
      </Animated.ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe:         { flex: 1, backgroundColor: Colors.background },
  header:       { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.primary, padding: Spacing.md, gap: Spacing.sm },
  avatar:       { width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  headerInfo:   { flex: 1 },
  agentName:    { fontSize: 16, fontWeight: '800', color: Colors.white },
  zoneRow:      { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 2 },
  zone:         { fontSize: 12, color: 'rgba(255,255,255,0.7)' },
  badgeWrap:    { backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: Radius.full, paddingHorizontal: Spacing.sm, paddingVertical: 4 },
  badgeTxt:     { fontSize: 12, fontWeight: '700', color: Colors.white },
  progressCard: { backgroundColor: Colors.white, margin: Spacing.md, marginBottom: Spacing.sm, borderRadius: Radius.md, padding: Spacing.md, ...Shadow.sm },
  progressRow:  { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.sm },
  progressLeft: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  progressTitle:{ fontSize: 14, fontWeight: '700', color: Colors.textDark },
  progressCount:{ fontSize: 14, fontWeight: '800', color: Colors.primary },
  bar:          { height: 8, backgroundColor: Colors.background, borderRadius: 4, overflow: 'hidden', marginBottom: Spacing.xs },
  barFill:      { height: 8, backgroundColor: Colors.primary, borderRadius: 4 },
  progressNote: { fontSize: 12, color: Colors.textMuted },
  statsGrid:    { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, marginHorizontal: Spacing.md, marginBottom: Spacing.sm },
  statBox:      { flex: 1, minWidth: '45%', backgroundColor: Colors.white, borderRadius: Radius.md, padding: Spacing.sm + 4, alignItems: 'center', gap: 4, ...Shadow.sm },
  statVal:      { fontSize: 20, fontWeight: '800' },
  statLbl:      { fontSize: 10, color: Colors.textMuted },
  ctaScan:      { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.primary, marginHorizontal: Spacing.md, marginBottom: Spacing.sm, borderRadius: Radius.md, height: 54, paddingHorizontal: Spacing.md, gap: Spacing.sm, ...Shadow.primary },
  ctaText:      { flex: 1, fontSize: 16, fontWeight: '700', color: Colors.white },
  sectionHeader:{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: Spacing.md, marginBottom: Spacing.sm, marginTop: 4 },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: Colors.textDark },
  sectionLink:  { fontSize: 13, color: Colors.primary, fontWeight: '600' },
  emptyQueue:   { alignItems: 'center', paddingVertical: Spacing.xl },
  emptyTxt:     { fontSize: 14, color: Colors.textMuted, marginTop: Spacing.sm },
  queueItem:    { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.white, marginHorizontal: Spacing.md, marginBottom: 6, borderRadius: Radius.md, padding: Spacing.md, gap: Spacing.sm, ...Shadow.sm },
  queueIcon:    { width: 42, height: 42, borderRadius: Radius.sm, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  queueInfo:    { flex: 1 },
  queueUser:    { fontSize: 12, fontWeight: '700', color: Colors.textDark },
  queueType:    { fontSize: 11, color: Colors.textMuted, textTransform: 'capitalize', marginTop: 1 },
  queueMeta:    { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 2 },
  queueAddr:    { fontSize: 10, color: Colors.textMuted },
  queueTime:    { flexDirection: 'row', alignItems: 'center', gap: 3 },
  queueTimeTxt: { fontSize: 11, fontWeight: '600', color: Colors.blue },
  perfCard:     { backgroundColor: Colors.white, marginHorizontal: Spacing.md, borderRadius: Radius.md, paddingHorizontal: Spacing.md, ...Shadow.sm },
  perfRow:      { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingVertical: Spacing.sm + 2, borderBottomWidth: 1, borderBottomColor: Colors.background },
  perfLbl:      { flex: 1, fontSize: 13, color: Colors.textDark },
  perfVal:      { fontSize: 14, fontWeight: '700', color: Colors.primary },
});
