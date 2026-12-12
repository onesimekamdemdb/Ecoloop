import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl, Modal, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Spacing, Radius, Shadow } from '../../constants/theme';
import { Icon, IconName } from '../../components/ui/Icon';
import { useUser } from '../../context/UserContext';
import RequestCard from '../../components/RequestCard';
import type { RecyclingRequest, RequestStatus } from '../../constants/types';

const FILTERS: { label: string; value: RequestStatus | 'all' }[] = [
  { label: 'Toutes', value: 'all' },{ label: 'Attente', value: 'en_attente' },
  { label: 'En cours', value: 'en_cours' },{ label: 'Validées', value: 'validee' },{ label: 'Rejetées', value: 'rejetee' },
];
const ST: Record<RequestStatus, { label: string; bg: string; color: string; icon: IconName }> = {
  en_attente:{ label: 'En attente', bg: Colors.amberLight, color: Colors.amber, icon: 'pending' },
  en_cours:  { label: 'En cours',   bg: Colors.blueLight,  color: Colors.blue,  icon: 'inprogress' },
  validee:   { label: 'Validée',    bg: Colors.primaryLight,color: Colors.primary,icon:'validated' },
  rejetee:   { label: 'Rejetée',    bg: Colors.redLight,   color: Colors.red,   icon: 'rejected' },
  expiree:   { label: 'Expirée',    bg: '#F5F5F5',         color: Colors.textMuted,icon:'expired' },
};

export default function RequestsScreen() {
  const { requests, refreshRequests } = useUser();
  const [filter, setFilter]   = useState<RequestStatus | 'all'>('all');
  const [refreshing, setRefreshing] = useState(false);
  const [selected, setSelected]     = useState<RecyclingRequest | null>(null);

  const filtered  = filter === 'all' ? requests : requests.filter(r => r.status === filter);
  const onRefresh = useCallback(async () => { setRefreshing(true); await refreshRequests(); setRefreshing(false); }, []);

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <View style={s.header}>
        <Text style={s.title}>Mes Demandes</Text>
        <View style={s.statsRow}>
          {[{ v: requests.length, l: 'Total' },{ v: requests.filter(r=>r.status==='validee').length, l: 'Validées', c: Colors.primary },{ v: requests.filter(r=>['en_attente','en_cours'].includes(r.status)).length, l: 'En cours', c: Colors.amber }]
            .map(st => (
              <View key={st.l} style={s.mini}>
                <Text style={[s.miniVal, st.c ? { color: st.c } : {}]}>{st.v}</Text>
                <Text style={s.miniLbl}>{st.l}</Text>
              </View>
            ))}
        </View>
      </View>
      <View style={s.filterBar}>
        {FILTERS.map(f => (
          <TouchableOpacity key={f.value} style={[s.chip, filter === f.value && s.chipActive]} onPress={() => setFilter(f.value)}>
            <Text style={[s.chipTxt, filter === f.value && s.chipTxtActive]}>{f.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <FlatList
        data={filtered} keyExtractor={r => r.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />}
        contentContainerStyle={{ paddingVertical: Spacing.sm, paddingBottom: 32 }}
        ListEmptyComponent={() => (
          <View style={s.empty}><Icon name="list" size={44} color={Colors.primaryLight} animated /><Text style={s.emptyTitle}>Aucune demande</Text></View>
        )}
        renderItem={({ item }) => <RequestCard request={item} onPress={() => setSelected(item)} />}
      />
      <Modal visible={!!selected} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setSelected(null)}>
        {selected && <DetailModal req={selected} onClose={() => setSelected(null)} />}
      </Modal>
    </SafeAreaView>
  );
}

function DetailModal({ req, onClose }: { req: RecyclingRequest; onClose: () => void }) {
  const st = ST[req.status];
  const tl = [
    { label: 'Soumise',             done: true,                                             time: `${req.date} ${req.time}` },
    { label: 'Agent assigné',       done: req.status !== 'en_attente',                     time: '' },
    { label: 'Validation physique', done: ['validee','rejetee'].includes(req.status),       time: req.weightKg > 0 ? `${req.weightKg} kg pesés` : '' },
    { label: 'Points crédités',     done: req.status === 'validee',                         time: req.points ? `+${req.points} pts` : '' },
  ];
  return (
    <View style={d.wrap}>
      <View style={d.header}>
        <Text style={d.title}>Demande #{req.id}</Text>
        <TouchableOpacity style={d.closeBtn} onPress={onClose}>
          <Icon name="close" size={16} color={Colors.textMuted} />
        </TouchableOpacity>
      </View>
      <ScrollView style={d.body}>
        <View style={[d.statusBanner, { backgroundColor: st.color + '18', borderLeftColor: st.color }]}>
          <Icon name={st.icon} size={16} color={st.color} /><Text style={[d.statusTxt, { color: st.color }]}>{st.label}</Text>
        </View>
        <View style={d.infoCard}>
          <Icon name={{ plastique:'plastic', metal:'metal', verre:'glass', autre:'other-waste' }[req.wasteType] as any} size={36} color={Colors.primary} />
          <View style={d.rows}>
            {[['Type', req.wasteType],['Qualité', req.quality],['Mode', req.mode === 'depot' ? 'Dépôt' : 'Collecte'],...(req.location?[['Lieu',req.location]]:[]),...(req.weightKg>0?[['Poids validé',`${req.weightKg} kg`]]:[]),...(req.points?[['EcoPoints',`+${req.points}`]]:[])]
              .map(([l,v]) => (
                <View key={l} style={d.row}><Text style={d.rowLbl}>{l}</Text><Text style={[d.rowVal, l==='EcoPoints'&&{color:Colors.primary,fontWeight:'700'}]}>{v}</Text></View>
              ))}
          </View>
        </View>
        <Text style={d.sectionTitle}>Suivi</Text>
        {tl.map((step, i) => (
          <View key={i} style={d.tlItem}>
            <View style={d.tlLeft}>
              <View style={[d.tlDot, step.done && d.tlDotDone]}>{step.done && <Icon name="check" size={8} color={Colors.white} />}</View>
              {i < tl.length - 1 && <View style={[d.tlLine, step.done && d.tlLineDone]} />}
            </View>
            <View style={d.tlContent}>
              <Text style={[d.tlLbl, step.done && d.tlLblDone]}>{step.label}</Text>
              {!!step.time && <Text style={d.tlTime}>{step.time}</Text>}
            </View>
          </View>
        ))}
        {req.qrCode && req.status === 'en_attente' && (
          <View style={d.qrCard}>
            <Icon name="scan-qr" size={20} color={Colors.primary} />
            <Text style={d.qrTitle}>Code de validation</Text>
            <Text style={d.qrCode}>{req.qrCode}</Text>
          </View>
        )}
        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  safe:      { flex: 1, backgroundColor: Colors.background },
  header:    { backgroundColor: Colors.white, paddingHorizontal: Spacing.md, paddingTop: Spacing.md, paddingBottom: Spacing.sm },
  title:     { fontSize: 22, fontWeight: '800', color: Colors.textDark, marginBottom: Spacing.sm },
  statsRow:  { flexDirection: 'row', gap: Spacing.lg, paddingBottom: Spacing.sm },
  mini:      { alignItems: 'center' },
  miniVal:   { fontSize: 20, fontWeight: '800', color: Colors.textDark },
  miniLbl:   { fontSize: 10, color: Colors.textMuted },
  filterBar: { flexDirection: 'row', backgroundColor: Colors.white, borderBottomWidth: 1, borderBottomColor: Colors.border, paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, gap: 8 },
  chip:      { flex: 1, height: 34, borderRadius: 8, borderWidth: 1.5, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center' },
  chipActive:{ backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipTxt:   { fontSize: 11, fontWeight: '600', color: Colors.textMuted },
  chipTxtActive:{ color: Colors.white, fontWeight: '700' },
  empty:     { alignItems: 'center', paddingTop: 80 },
  emptyTitle:{ fontSize: 16, fontWeight: '700', color: Colors.textDark, marginTop: Spacing.sm },
});
const d = StyleSheet.create({
  wrap:      { flex: 1, backgroundColor: Colors.white },
  header:    { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: Spacing.md, borderBottomWidth: 1, borderBottomColor: Colors.border },
  title:     { fontSize: 18, fontWeight: '700', color: Colors.textDark },
  closeBtn:  { width: 32, height: 32, borderRadius: 16, backgroundColor: Colors.background, alignItems: 'center', justifyContent: 'center' },
  body:      { flex: 1, padding: Spacing.md },
  statusBanner:{ flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: Radius.sm, padding: Spacing.sm + 4, borderLeftWidth: 4, marginBottom: Spacing.md },
  statusTxt: { fontSize: 14, fontWeight: '700' },
  infoCard:  { flexDirection: 'row', backgroundColor: Colors.background, borderRadius: Radius.md, padding: Spacing.md, marginBottom: Spacing.md, gap: Spacing.md },
  rows:      { flex: 1, gap: 6 },
  row:       { flexDirection: 'row', justifyContent: 'space-between' },
  rowLbl:    { fontSize: 13, color: Colors.textMuted },
  rowVal:    { fontSize: 13, fontWeight: '600', color: Colors.textDark, textTransform: 'capitalize' },
  sectionTitle:{ fontSize: 15, fontWeight: '700', color: Colors.textDark, marginBottom: Spacing.md },
  tlItem:    { flexDirection: 'row', gap: 12, minHeight: 48 },
  tlLeft:    { alignItems: 'center', width: 18 },
  tlDot:     { width: 18, height: 18, borderRadius: 9, backgroundColor: Colors.border, alignItems: 'center', justifyContent: 'center' },
  tlDotDone: { backgroundColor: Colors.primary },
  tlLine:    { flex: 1, width: 2, backgroundColor: Colors.border, marginTop: 2 },
  tlLineDone:{ backgroundColor: Colors.primary },
  tlContent: { flex: 1, paddingBottom: 16 },
  tlLbl:     { fontSize: 13, color: Colors.textMuted },
  tlLblDone: { color: Colors.textDark, fontWeight: '700' },
  tlTime:    { fontSize: 11, color: Colors.primary, marginTop: 2 },
  qrCard:    { backgroundColor: Colors.primaryLight, borderRadius: Radius.md, padding: Spacing.md, alignItems: 'center', marginBottom: Spacing.md, gap: 4 },
  qrTitle:   { fontSize: 13, fontWeight: '700', color: Colors.primary },
  qrCode:    { fontSize: 18, fontWeight: '800', color: Colors.primary, letterSpacing: 3 },
});
