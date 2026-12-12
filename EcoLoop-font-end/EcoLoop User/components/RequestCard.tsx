import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Colors, Spacing, Radius, Shadow } from '../constants/theme';
import { Icon, IconName } from './ui/Icon';
import type { RecyclingRequest, RequestStatus, WasteType } from '../constants/types';

const STATUS: Record<RequestStatus, { label: string; bg: string; color: string; icon: IconName }> = {
  en_attente: { label: 'En attente',  bg: Colors.amberLight,   color: Colors.amber,   icon: 'pending' },
  en_cours:   { label: 'En cours',    bg: Colors.blueLight,    color: Colors.blue,    icon: 'inprogress' },
  validee:    { label: 'Validée',     bg: Colors.primaryLight, color: Colors.primary, icon: 'validated' },
  rejetee:    { label: 'Rejetée',     bg: Colors.redLight,     color: Colors.red,     icon: 'rejected' },
  expiree:    { label: 'Expirée',     bg: '#F5F5F5',           color: Colors.textMuted,icon:'expired' },
};

const WASTE_ICON: Record<WasteType, IconName> = {
  plastique: 'plastic', metal: 'metal', verre: 'glass', autre: 'other-waste',
};

interface Props { request: RecyclingRequest; onPress?: () => void; }

export default function RequestCard({ request, onPress }: Props) {
  const st = STATUS[request.status];
  return (
    <TouchableOpacity style={s.card} onPress={onPress} activeOpacity={0.75}>
      <View style={s.iconBox}>
        <Icon name={WASTE_ICON[request.wasteType]} size={22} color={Colors.primary} />
      </View>
      <View style={s.info}>
        <Text style={s.type}>{cap(request.wasteType)}</Text>
        <Text style={s.date}>{request.date} · {request.time}</Text>
        {!!request.points   && <Text style={s.pts}>+{request.points} EcoPoints</Text>}
        {request.weightKg > 0 && <Text style={s.weight}>{request.weightKg} kg validés</Text>}
      </View>
      <View style={[s.badge, { backgroundColor: st.bg }]}>
        <Icon name={st.icon} size={10} color={st.color} />
        <Text style={[s.badgeText, { color: st.color }]}>{st.label}</Text>
      </View>
    </TouchableOpacity>
  );
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const s = StyleSheet.create({
  card:    { backgroundColor: Colors.white, marginHorizontal: Spacing.md, marginBottom: 6, borderRadius: Radius.md, padding: Spacing.sm + 2, flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, ...Shadow.sm },
  iconBox: { width: 42, height: 42, backgroundColor: Colors.primaryLight, borderRadius: Radius.sm, alignItems: 'center', justifyContent: 'center' },
  info:    { flex: 1 },
  type:    { fontSize: 13, fontWeight: '700', color: Colors.textDark },
  date:    { fontSize: 11, color: Colors.textMuted, marginTop: 1 },
  pts:     { fontSize: 11, color: Colors.primary, fontWeight: '600', marginTop: 1 },
  weight:  { fontSize: 10, color: Colors.textMuted },
  badge:   { flexDirection: 'row', alignItems: 'center', gap: 3, borderRadius: Radius.full, paddingHorizontal: 8, paddingVertical: 4 },
  badgeText: { fontSize: 10, fontWeight: '700' },
});
