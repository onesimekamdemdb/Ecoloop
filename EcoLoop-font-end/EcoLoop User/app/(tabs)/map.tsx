import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Animated, Modal, ActivityIndicator, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Spacing, Radius, Shadow } from '../../constants/theme';
import { Icon } from '../../components/ui/Icon';
import { getCollectionPoints } from '../../services/api';
import type { CollectionPoint, WasteType } from '../../constants/types';

const { width, height } = Dimensions.get('window');
const CAPACITY = {
  disponible:    { color: Colors.primary,  label: 'Disponible',    dot: Colors.primary },
  presque_plein: { color: Colors.amber,    label: 'Presque plein', dot: Colors.amber },
  plein:         { color: Colors.red,      label: 'Plein',         dot: Colors.red },
};
const POS = [{ id:'cp_001',x:0.38,y:0.42 },{ id:'cp_002',x:0.62,y:0.30 },{ id:'cp_003',x:0.52,y:0.60 },{ id:'cp_004',x:0.25,y:0.68 }];
const FILTERS: { type: WasteType|'all'; label: string; icon: any }[] = [
  { type:'all', label:'Tous', icon:'map' },{ type:'plastique', label:'Plastique', icon:'plastic' },
  { type:'verre', label:'Verre', icon:'glass' },{ type:'metal', label:'Métal', icon:'metal' },{ type:'autre', label:'Autre', icon:'other-waste' },
];

export default function MapScreen() {
  const [points, setPoints]     = useState<CollectionPoint[]>([]);
  const [filter, setFilter]     = useState<WasteType|'all'>('all');
  const [selected, setSelected] = useState<CollectionPoint|null>(null);
  const [detail, setDetail]     = useState(false);
  const [loading, setLoading]   = useState(true);
  const userPulse = useRef(new Animated.Value(1)).current;
  const pinScale  = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    getCollectionPoints().then(d => { setPoints(d); setLoading(false); });
    Animated.loop(Animated.sequence([
      Animated.timing(userPulse, { toValue: 1.5, duration: 900, useNativeDriver: true }),
      Animated.timing(userPulse, { toValue: 1.0, duration: 900, useNativeDriver: true }),
    ])).start();
  }, []);

  useEffect(() => {
    if (selected) { pinScale.setValue(0); Animated.spring(pinScale, { toValue: 1, tension: 80, friction: 6, useNativeDriver: true }).start(); }
  }, [selected]);

  const filtered = filter === 'all' ? points : points.filter(p => p.types.includes(filter as WasteType));
  const getPos   = (id: string) => POS.find(p => p.id === id) ?? { x: 0.5, y: 0.5 };

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <View style={s.header}>
        <View>
          <Text style={s.title}>Carte de collecte</Text>
          <Text style={s.sub}>📍 Maroua, Cameroun</Text>
        </View>
        <View style={s.countBadge}><Text style={s.countTxt}>{filtered.length} point{filtered.length > 1 ? 's' : ''}</Text></View>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.filterScroll} contentContainerStyle={s.filterContent}>
        {FILTERS.map(f => (
          <TouchableOpacity key={f.type} style={[s.chip, filter === f.type && s.chipActive]} onPress={() => setFilter(f.type)}>
            <Icon name={f.icon} size={14} color={filter === f.type ? Colors.white : Colors.textMuted} />
            <Text style={[s.chipTxt, filter === f.type && s.chipTxtActive]}>{f.label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View style={s.mapContainer}>
        {loading ? (
          <View style={s.mapLoading}><ActivityIndicator color={Colors.primary} size="large" /></View>
        ) : (
          <>
            <MapBackground />
            {/* Position utilisateur */}
            <View style={[s.userMarker, { left: width * 0.5 - 12, top: height * 0.18 }]}>
              <Animated.View style={[s.userRing, { transform: [{ scale: userPulse }] }]} />
              <View style={s.userDot} />
            </View>
            {/* Marqueurs */}
            {points.map(pt => {
              const pos     = getPos(pt.id);
              const cfg     = CAPACITY[pt.capacity];
              const isSel   = selected?.id === pt.id;
              const visible = filter === 'all' || pt.types.includes(filter as WasteType);
              if (!visible) return null;
              return (
                <TouchableOpacity key={pt.id} style={[s.pin, { left: width * pos.x - 20, top: height * 0.38 * pos.y + 10 }, isSel && s.pinSelected]} onPress={() => setSelected(isSel ? null : pt)} activeOpacity={0.8}>
                  <View style={[s.pinBody, { borderColor: cfg.color }, isSel && { backgroundColor: cfg.color }]}>
                    <Icon name="recycle" size={16} color={isSel ? Colors.white : cfg.color} />
                  </View>
                  <View style={[s.pinTail, { borderTopColor: isSel ? cfg.color : Colors.white }]} />
                  {isSel && (
                    <Animated.View style={[s.pinLabel, { transform: [{ scale: pinScale }] }]}>
                      <Text style={s.pinLabelTxt} numberOfLines={1}>{pt.name}</Text>
                    </Animated.View>
                  )}
                </TouchableOpacity>
              );
            })}
            <View style={s.legend}>
              {Object.entries(CAPACITY).map(([k, v]) => (
                <View key={k} style={s.legendItem}>
                  <View style={[s.legendDot, { backgroundColor: v.dot }]} />
                  <Text style={s.legendLbl}>{v.label}</Text>
                </View>
              ))}
            </View>
          </>
        )}
      </View>

      <View style={s.listWrap}>
        <Text style={s.listTitle}>Points proches</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.listContent}>
          {filtered.map(pt => (
            <TouchableOpacity key={pt.id} style={[s.ptCard, selected?.id === pt.id && s.ptCardActive]} onPress={() => { setSelected(pt); setDetail(true); }} activeOpacity={0.8}>
              <View style={s.ptCardTop}>
                <Text style={s.ptName} numberOfLines={1}>{pt.name}</Text>
                <Text style={s.ptDist}>{pt.distance}</Text>
              </View>
              <Text style={s.ptAddr} numberOfLines={1}>{pt.address}</Text>
              <View style={s.ptBottom}>
                <View style={[s.capBadge, { backgroundColor: CAPACITY[pt.capacity].color + '20' }]}>
                  <Text style={[s.capTxt, { color: CAPACITY[pt.capacity].color }]}>{CAPACITY[pt.capacity].label}</Text>
                </View>
                <View style={s.ratingRow}><Icon name="star" size={11} color={Colors.amber} /><Text style={s.ratingTxt}>{pt.rating}</Text></View>
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <Modal visible={detail} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setDetail(false)}>
        {selected && <DetailSheet pt={selected} onClose={() => setDetail(false)} />}
      </Modal>
    </SafeAreaView>
  );
}

function MapBackground() {
  return (
    <View style={mb.bg}>
      {[0.2,0.4,0.6,0.8].map(y => <View key={`h${y}`} style={[mb.hLine, { top: `${y*100}%` as any }]} />)}
      {[0.15,0.35,0.55,0.75,0.90].map(x => <View key={`v${x}`} style={[mb.vLine, { left: `${x*100}%` as any }]} />)}
      {[{ l:'10%',t:'10%',w:'18%',h:'22%' },{ l:'65%',t:'8%',w:'22%',h:'16%' },{ l:'42%',t:'50%',w:'16%',h:'20%' },{ l:'12%',t:'55%',w:'20%',h:'18%' }].map((b,i) => (
        <View key={i} style={[mb.block, { left:b.l as any, top:b.t as any, width:b.w as any, height:b.h as any }]} />
      ))}
      {[{ t:'47%',l:'14%',txt:'Domayo' },{ t:'22%',l:'60%',txt:'Pitoare' },{ t:'75%',l:'45%',txt:'Djarengol' },{ t:'78%',l:'16%',txt:'Kongola' }].map(lb => (
        <Text key={lb.txt} style={[mb.lbl, { top:lb.t as any, left:lb.l as any }]}>{lb.txt}</Text>
      ))}
    </View>
  );
}

function DetailSheet({ pt, onClose }: { pt: CollectionPoint; onClose: () => void }) {
  const cfg = CAPACITY[pt.capacity];
  return (
    <View style={dt.wrap}>
      <View style={dt.handle} />
      <View style={[dt.header, { backgroundColor: cfg.color }]}>
        <Icon name="recycle" size={24} color={Colors.white} animated />
        <View style={dt.hInfo}><Text style={dt.hName}>{pt.name}</Text><Text style={dt.hAddr}>{pt.address}</Text></View>
        <TouchableOpacity style={dt.closeBtn} onPress={onClose}><Icon name="close" size={14} color={Colors.white} /></TouchableOpacity>
      </View>
      <ScrollView style={dt.body}>
        <View style={dt.metricsRow}>
          {[['📍', pt.distance || '–', 'Distance'],['⭐', String(pt.rating), 'Note'],['🕐', '', 'Statut']].map((m, i) => (
            <View key={i} style={dt.metric}><Text style={dt.metricEmoji}>{m[0]}</Text><Text style={dt.metricVal}>{m[1] || CAPACITY[pt.capacity].label}</Text><Text style={dt.metricLbl}>{m[2]}</Text></View>
          ))}
        </View>
        <View style={dt.section}><Text style={dt.sectionTitle}>Horaires</Text><View style={dt.infoBox}><Text style={dt.infoTxt}>{pt.hours}</Text></View></View>
        <View style={dt.section}>
          <Text style={dt.sectionTitle}>Déchets acceptés</Text>
          <View style={dt.types}>
            {pt.types.map(t => (
              <View key={t} style={dt.typeChip}><Icon name={{ plastique:'plastic', metal:'metal', verre:'glass', autre:'other-waste' }[t] as any} size={16} color={Colors.primary} /><Text style={dt.typeTxt}>{t}</Text></View>
            ))}
          </View>
        </View>
        <View style={[dt.capBanner, { backgroundColor: cfg.color + '15', borderLeftColor: cfg.color }]}>
          <Text style={[dt.capTxt, { color: cfg.color }]}>
            {pt.capacity === 'disponible' ? '✅ Point disponible !' : pt.capacity === 'presque_plein' ? '⚠️ Presque plein, dépêchez-vous !' : '🚫 Plein — Choisissez un autre point.'}
          </Text>
        </View>
        <TouchableOpacity style={[dt.navBtn, { backgroundColor: cfg.color }]} onPress={onClose}>
          <Icon name="navigate" size={18} color={Colors.white} /><Text style={dt.navBtnTxt}>Lancer la navigation</Text>
        </TouchableOpacity>
        <View style={{ height: 32 }} />
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  safe:      { flex: 1, backgroundColor: Colors.background },
  header:    { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: Colors.white, paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm + 4 },
  title:     { fontSize: 20, fontWeight: '800', color: Colors.textDark },
  sub:       { fontSize: 12, color: Colors.textMuted, marginTop: 1 },
  countBadge:{ backgroundColor: Colors.primaryLight, borderRadius: Radius.full, paddingHorizontal: 10, paddingVertical: 4 },
  countTxt:  { fontSize: 12, fontWeight: '700', color: Colors.primary },
  filterScroll:{ backgroundColor: Colors.white, borderBottomWidth: 1, borderBottomColor: Colors.border, flexGrow: 0 },
  filterContent:{ paddingHorizontal: Spacing.md, paddingVertical: 8, gap: 8, alignItems: 'center' },
  chip:      { flexDirection: 'row', alignItems: 'center', gap: 5, height: 34, paddingHorizontal: 12, borderRadius: 8, borderWidth: 1.5, borderColor: Colors.border },
  chipActive:{ backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipTxt:   { fontSize: 12, fontWeight: '600', color: Colors.textMuted },
  chipTxtActive: { color: Colors.white },
  mapContainer:{ height: height * 0.40, backgroundColor: '#EDF3ED', position: 'relative', overflow: 'hidden' },
  mapLoading:{ flex: 1, alignItems: 'center', justifyContent: 'center' },
  userMarker:{ position: 'absolute', width: 24, height: 24, alignItems: 'center', justifyContent: 'center' },
  userRing:  { position: 'absolute', width: 28, height: 28, borderRadius: 14, backgroundColor: Colors.blue + '40', borderWidth: 2, borderColor: Colors.blue },
  userDot:   { width: 12, height: 12, borderRadius: 6, backgroundColor: Colors.blue, borderWidth: 2, borderColor: Colors.white },
  pin:       { position: 'absolute', alignItems: 'center', zIndex: 10 },
  pinSelected:{ zIndex: 20 },
  pinBody:   { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.white, borderWidth: 2.5, alignItems: 'center', justifyContent: 'center', ...Shadow.md },
  pinTail:   { width: 0, height: 0, borderLeftWidth: 6, borderRightWidth: 6, borderTopWidth: 8, borderLeftColor: 'transparent', borderRightColor: 'transparent', marginTop: -1 },
  pinLabel:  { position: 'absolute', top: -32, backgroundColor: Colors.textDark, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, maxWidth: 130, ...Shadow.sm },
  pinLabelTxt:{ fontSize: 10, color: Colors.white, fontWeight: '700' },
  legend:    { position: 'absolute', bottom: 10, left: 10, backgroundColor: 'rgba(255,255,255,0.92)', borderRadius: 10, padding: 8, gap: 3 },
  legendItem:{ flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendLbl: { fontSize: 9, color: Colors.textDark, fontWeight: '500' },
  listWrap:  { flex: 1, backgroundColor: Colors.background },
  listTitle: { fontSize: 13, fontWeight: '700', color: Colors.textDark, paddingHorizontal: Spacing.md, paddingTop: Spacing.sm + 4, paddingBottom: 6 },
  listContent:{ paddingHorizontal: Spacing.md, paddingBottom: 16, gap: Spacing.sm },
  ptCard:    { width: 200, backgroundColor: Colors.white, borderRadius: Radius.md, padding: Spacing.sm + 4, borderWidth: 2, borderColor: 'transparent', ...Shadow.sm },
  ptCardActive:{ borderColor: Colors.primary },
  ptCardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 2 },
  ptName:    { fontSize: 12, fontWeight: '700', color: Colors.textDark, flex: 1 },
  ptDist:    { fontSize: 11, fontWeight: '700', color: Colors.primary },
  ptAddr:    { fontSize: 10, color: Colors.textMuted, marginBottom: 6 },
  ptBottom:  { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  capBadge:  { borderRadius: Radius.full, paddingHorizontal: 7, paddingVertical: 2 },
  capTxt:    { fontSize: 9, fontWeight: '700' },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  ratingTxt: { fontSize: 10, color: Colors.textMuted },
});
const mb = StyleSheet.create({
  bg:    { flex: 1, backgroundColor: '#EDF3ED', position: 'relative' },
  hLine: { position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: 'rgba(255,255,255,0.6)' },
  vLine: { position: 'absolute', top: 0, bottom: 0, width: 1, backgroundColor: 'rgba(255,255,255,0.6)' },
  block: { position: 'absolute', backgroundColor: 'rgba(200,215,200,0.7)', borderRadius: 4 },
  lbl:   { position: 'absolute', fontSize: 9, color: Colors.textMuted, fontWeight: '600', opacity: 0.8 },
});
const dt = StyleSheet.create({
  wrap:      { flex: 1, backgroundColor: Colors.white },
  handle:    { width: 40, height: 4, backgroundColor: Colors.border, borderRadius: 2, alignSelf: 'center', marginTop: 12 },
  header:    { flexDirection: 'row', alignItems: 'center', padding: Spacing.md, gap: Spacing.sm },
  hInfo:     { flex: 1 },
  hName:     { fontSize: 16, fontWeight: '800', color: Colors.white },
  hAddr:     { fontSize: 12, color: 'rgba(255,255,255,0.75)', marginTop: 2 },
  closeBtn:  { width: 30, height: 30, borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.25)', alignItems: 'center', justifyContent: 'center' },
  body:      { flex: 1, padding: Spacing.md },
  metricsRow:{ flexDirection: 'row', gap: Spacing.sm, marginBottom: Spacing.md },
  metric:    { flex: 1, backgroundColor: Colors.background, borderRadius: Radius.md, padding: Spacing.sm, alignItems: 'center', gap: 2 },
  metricEmoji:{ fontSize: 20 },
  metricVal: { fontSize: 13, fontWeight: '800', color: Colors.textDark },
  metricLbl: { fontSize: 10, color: Colors.textMuted },
  section:   { marginBottom: Spacing.md },
  sectionTitle:{ fontSize: 14, fontWeight: '700', color: Colors.textDark, marginBottom: Spacing.sm },
  infoBox:   { backgroundColor: Colors.background, borderRadius: Radius.sm, padding: Spacing.sm + 4 },
  infoTxt:   { fontSize: 14, color: Colors.textDark },
  types:     { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  typeChip:  { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: Colors.primaryLight, borderRadius: Radius.full, paddingHorizontal: 12, paddingVertical: 6 },
  typeTxt:   { fontSize: 12, fontWeight: '600', color: Colors.primary, textTransform: 'capitalize' },
  capBanner: { borderRadius: Radius.sm, padding: Spacing.sm + 4, borderLeftWidth: 4, marginBottom: Spacing.lg },
  capTxt:    { fontSize: 13, fontWeight: '600', lineHeight: 19 },
  navBtn:    { flexDirection: 'row', gap: 8, borderRadius: Radius.md, height: 52, alignItems: 'center', justifyContent: 'center', ...Shadow.primary },
  navBtnTxt: { color: Colors.white, fontSize: 16, fontWeight: '700' },
});
