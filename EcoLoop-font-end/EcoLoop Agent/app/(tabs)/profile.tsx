// ─────────────────────────────────────────────────────────────────────────────
// EcoLoop Agent — Profil & paramètres
// ─────────────────────────────────────────────────────────────────────────────

import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Switch } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Spacing, Radius, Shadow } from '../../constants/theme';
import { Icon } from '../../components/ui/Icon';
import { useAgent } from '../../context/AgentContext';

export default function AgentProfileScreen() {
  const { agent, logout, showToast } = useAgent();
  const [available, setAvailable] = useState(agent?.isAvailable ?? true);
  const [notifs, setNotifs]       = useState(true);

  if (!agent) return null;

  const handleLogout = () => {
    Alert.alert(
      'Déconnexion',
      'Terminer la session agent ?',
      [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Déconnexion', style: 'destructive', onPress: logout },
      ]
    );
  };

  const handleToggleAvailable = (v: boolean) => {
    setAvailable(v);
    showToast('info', v ? 'Vous êtes maintenant disponible.' : 'Vous êtes marqué indisponible.');
  };

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 48 }}>

        {/* ── En-tête agent ── */}
        <View style={s.header}>
          <View style={s.avatar}>
            <Icon name="worker" size={38} color={Colors.white} />
          </View>
          <Text style={s.name}>{agent.firstName} {agent.lastName}</Text>
          <View style={s.zoneRow}>
            <Icon name="location" size={13} color="rgba(255,255,255,0.7)" />
            <Text style={s.zone}>{agent.zone}</Text>
          </View>
          <View style={s.badgeWrap}>
            <Text style={s.badgeTxt}>{agent.badge}</Text>
          </View>
        </View>

        {/* ── Stats globales ── */}
        <View style={s.statsTrio}>
          <StatCell value={agent.totalValidated} label="Total validées" />
          <StatCell value={agent.rating}         label="Note moyenne" color={Colors.amber} />
          <StatCell value={`${agent.todayDone}/${agent.todayTotal}`} label="Aujourd'hui" />
        </View>

        {/* ── Disponibilité ── */}
        <SectionTitle title="Disponibilité" />
        <View style={s.card}>
          <View style={s.toggleRow}>
            <Icon name="check" size={18} color={available ? Colors.green : Colors.red} />
            <View style={{ flex: 1 }}>
              <Text style={s.toggleLabel}>Statut opérationnel</Text>
              <Text style={s.toggleSub}>{available ? 'Vous êtes disponible pour des missions' : 'Vous êtes marqué indisponible'}</Text>
            </View>
            <Switch
              value={available}
              onValueChange={handleToggleAvailable}
              trackColor={{ false: Colors.border, true: Colors.greenLight }}
              thumbColor={available ? Colors.green : Colors.white}
            />
          </View>
        </View>

        {/* ── Informations ── */}
        <SectionTitle title="Informations" />
        <View style={s.card}>
          {[
            { icon: 'phone',    label: 'Téléphone', value: agent.phone },
            { icon: 'location', label: 'Zone',      value: agent.zone },
            { icon: 'worker',   label: 'Badge',     value: agent.badge },
          ].map(row => (
            <View key={row.label} style={s.infoRow}>
              <Icon name={row.icon as any} size={16} color={Colors.textMuted} />
              <Text style={s.infoLabel}>{row.label}</Text>
              <Text style={s.infoValue}>{row.value}</Text>
            </View>
          ))}
        </View>

        {/* ── Performance ── */}
        <SectionTitle title="Performance" />
        <View style={s.card}>
          {[
            { icon: 'check',  label: 'Validations totales',  value: String(agent.totalValidated) },
            { icon: 'star',   label: 'Note moyenne',          value: `${agent.rating}/5` },
            { icon: 'timer',  label: 'Tournées effectuées',   value: '23' },
            { icon: 'weight', label: 'Kg totaux collectés',   value: '342 kg' },
          ].map(row => (
            <View key={row.label} style={s.infoRow}>
              <Icon name={row.icon as any} size={16} color={Colors.primary} />
              <Text style={s.infoLabel}>{row.label}</Text>
              <Text style={[s.infoValue, { color: Colors.primary, fontWeight: '700' }]}>{row.value}</Text>
            </View>
          ))}
        </View>

        {/* ── Préférences ── */}
        <SectionTitle title="Préférences" />
        <View style={s.menuGroup}>
          <View style={s.menuItem}>
            <Icon name="bell" size={16} color={Colors.textDark} />
            <Text style={s.menuLabel}>Notifications de mission</Text>
            <Switch
              value={notifs}
              onValueChange={setNotifs}
              trackColor={{ false: Colors.border, true: Colors.primaryLight }}
              thumbColor={notifs ? Colors.primary : Colors.white}
            />
          </View>
          <TouchableOpacity style={s.menuItem}>
            <Icon name="settings" size={16} color={Colors.textDark} />
            <Text style={s.menuLabel}>Paramètres de zone</Text>
            <Icon name="next" size={16} color={Colors.border} />
          </TouchableOpacity>
          <TouchableOpacity style={s.menuItem} onPress={() => showToast('info', 'Rapport envoyé.')}>
            <Icon name="stats" size={16} color={Colors.textDark} />
            <Text style={s.menuLabel}>Rapport de tournée</Text>
            <Icon name="next" size={16} color={Colors.border} />
          </TouchableOpacity>
        </View>

        {/* ── Déconnexion ── */}
        <TouchableOpacity style={s.logoutBtn} onPress={handleLogout}>
          <Icon name="back" size={16} color={Colors.red} />
          <Text style={s.logoutTxt}>Se déconnecter</Text>
        </TouchableOpacity>

        <Text style={s.footer}>EcoLoop Agent v1.0 · by EcoVision · Mars 2026</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function SectionTitle({ title }: { title: string }) {
  return (
    <Text style={s.sectionTitle}>{title}</Text>
  );
}

function StatCell({ value, label, color }: { value: string | number; label: string; color?: string }) {
  return (
    <View style={s.statCell}>
      <Text style={[s.statVal, color ? { color } : {}]}>{value}</Text>
      <Text style={s.statLbl}>{label}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  safe:        { flex: 1, backgroundColor: Colors.background },
  header:      { backgroundColor: Colors.primary, padding: Spacing.xl, alignItems: 'center', gap: 6 },
  avatar:      { width: 80, height: 80, borderRadius: 40, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  name:        { fontSize: 20, fontWeight: '800', color: Colors.white },
  zoneRow:     { flexDirection: 'row', alignItems: 'center', gap: 4 },
  zone:        { fontSize: 13, color: 'rgba(255,255,255,0.75)' },
  badgeWrap:   { backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: Radius.full, paddingHorizontal: Spacing.md, paddingVertical: 4, marginTop: 4 },
  badgeTxt:    { fontSize: 13, fontWeight: '700', color: Colors.white },
  statsTrio:   { flexDirection: 'row', backgroundColor: Colors.white, borderBottomWidth: 1, borderBottomColor: Colors.border },
  statCell:    { flex: 1, paddingVertical: Spacing.md, alignItems: 'center', borderRightWidth: 1, borderRightColor: Colors.border },
  statVal:     { fontSize: 18, fontWeight: '800', color: Colors.textDark },
  statLbl:     { fontSize: 10, color: Colors.textMuted, marginTop: 2 },
  sectionTitle:{ fontSize: 11, fontWeight: '700', color: Colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.8, paddingHorizontal: Spacing.md, paddingTop: Spacing.lg, paddingBottom: Spacing.xs },
  card:        { backgroundColor: Colors.white, marginHorizontal: Spacing.md, borderRadius: Radius.md, overflow: 'hidden', ...Shadow.sm },
  toggleRow:   { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingHorizontal: Spacing.md, paddingVertical: Spacing.md },
  toggleLabel: { fontSize: 14, fontWeight: '600', color: Colors.textDark },
  toggleSub:   { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  infoRow:     { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm + 4, borderBottomWidth: 1, borderBottomColor: Colors.background },
  infoLabel:   { flex: 1, fontSize: 13, color: Colors.textDark },
  infoValue:   { fontSize: 13, fontWeight: '600', color: Colors.textDark },
  menuGroup:   { backgroundColor: Colors.white, marginHorizontal: Spacing.md, borderRadius: Radius.md, overflow: 'hidden', ...Shadow.sm },
  menuItem:    { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm + 4, borderBottomWidth: 1, borderBottomColor: Colors.background },
  menuLabel:   { flex: 1, fontSize: 14, color: Colors.textDark },
  logoutBtn:   { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginHorizontal: Spacing.md, marginTop: Spacing.lg, borderWidth: 1.5, borderColor: Colors.redLight, borderRadius: Radius.md, paddingVertical: Spacing.md },
  logoutTxt:   { fontSize: 15, fontWeight: '700', color: Colors.red },
  footer:      { textAlign: 'center', fontSize: 11, color: Colors.textMuted, marginTop: Spacing.lg },
});
