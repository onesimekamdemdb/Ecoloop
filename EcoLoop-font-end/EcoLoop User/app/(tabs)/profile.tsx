import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Switch } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Spacing, Radius, Shadow } from '../../constants/theme';
import { Icon } from '../../components/ui/Icon';
import { useUser } from '../../context/UserContext';

export default function ProfileScreen() {
  const { user, logout, showToast } = useUser();
  const [notifs, setNotifs] = useState(true);
  if (!user) return null;

  const handleLogout = () => Alert.alert('Déconnexion', 'Voulez-vous vraiment vous déconnecter ?', [
    { text: 'Annuler', style: 'cancel' },
    { text: 'Déconnexion', style: 'destructive', onPress: logout },
  ]);

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 48 }}>
        <View style={s.header}>
          <View style={s.avatar}><Text style={s.avatarEmoji}>{user.avatar}</Text></View>
          <Text style={s.name}>{user.firstName} {user.lastName}</Text>
          <Text style={s.city}><Icon name="location" size={12} color="rgba(255,255,255,0.7)" /> {user.city}</Text>
          <View style={s.levelBadge}><Text style={s.levelTxt}>Niveau {user.level} — {user.levelName}</Text></View>
        </View>

        <View style={s.statsTrio}>
          {[{ v: user.totalRecyclings, l: 'Recyclages' },{ v: user.totalPoints.toLocaleString('fr-FR'), l: 'EcoPoints', c: Colors.primary },{ v: `${user.co2Saved}kg`, l: 'CO₂ évité' }].map(st => (
            <View key={st.l} style={s.statCell}>
              <Text style={[s.statVal, st.c ? { color: st.c } : {}]}>{st.v}</Text>
              <Text style={s.statLbl}>{st.l}</Text>
            </View>
          ))}
        </View>

        <TouchableOpacity style={s.referralCard} onPress={() => showToast('success', 'Code copié !')}>
          <Icon name="gift" size={22} color={Colors.primary} />
          <View style={{ flex: 1 }}>
            <Text style={s.referralTitle}>Code de parrainage</Text>
            <Text style={s.referralCode}>{user.referralCode}</Text>
            <Text style={s.referralNote}>+30 pts par ami parrainé · Appuyer pour copier</Text>
          </View>
          <Icon name="copy" size={18} color={Colors.primary} />
        </TouchableOpacity>

        <SectionTitle title="Ma progression" />
        <View style={s.card}>
          {[['Streak actuel', `${user.streak} jours`],['Rang local','Top 15%'],['Total recyclages',`${user.totalRecyclings} validés`]].map(([l,v]) => (
            <View key={l} style={s.cardRow}><Text style={s.cardLbl}>{l}</Text><Text style={s.cardVal}>{v}</Text></View>
          ))}
        </View>

        <SectionTitle title="Préférences" />
        <View style={s.menuGroup}>
          <View style={s.menuItem}>
            <Icon name="bell" size={16} color={Colors.textDark} />
            <Text style={s.menuLbl}>Notifications push</Text>
            <Switch value={notifs} onValueChange={setNotifs} trackColor={{ false: Colors.border, true: Colors.primaryLight }} thumbColor={notifs ? Colors.primary : Colors.white} />
          </View>
          <TouchableOpacity style={s.menuItem}><Icon name="settings" size={16} color={Colors.textDark} /><Text style={s.menuLbl}>Langue</Text><Text style={s.menuVal}>Français</Text><Icon name="next" size={16} color={Colors.border} /></TouchableOpacity>
          <TouchableOpacity style={s.menuItem}><Icon name="lock" size={16} color={Colors.textDark} /><Text style={s.menuLbl}>Confidentialité</Text><Icon name="next" size={16} color={Colors.border} /></TouchableOpacity>
        </View>

        <SectionTitle title="Compte" />
        <View style={s.menuGroup}>
          <TouchableOpacity style={s.menuItem}><Icon name="edit" size={16} color={Colors.textDark} /><Text style={s.menuLbl}>Modifier le profil</Text><Icon name="next" size={16} color={Colors.border} /></TouchableOpacity>
          <TouchableOpacity style={s.menuItem}><Icon name="info" size={16} color={Colors.textDark} /><Text style={s.menuLbl}>EcoLoop</Text><Icon name="next" size={16} color={Colors.border} /></TouchableOpacity>
        </View>

        <TouchableOpacity style={s.logoutBtn} onPress={handleLogout}>
          <Icon name="back" size={16} color={Colors.red} /><Text style={s.logoutTxt}>Se déconnecter</Text>
        </TouchableOpacity>
        <Text style={s.footer}>EcoLoop v1.5.1 · by EcoVision · Mars 2026</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function SectionTitle({ title }: { title: string }) {
  return <Text style={s.sectionTitle}>{title}</Text>;
}

const s = StyleSheet.create({
  safe:         { flex: 1, backgroundColor: Colors.background },
  header:       { backgroundColor: Colors.primary, padding: Spacing.xl, alignItems: 'center', gap: 6 },
  avatar:       { width: 72, height: 72, borderRadius: 36, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  avatarEmoji:  { fontSize: 36 },
  name:         { fontSize: 20, fontWeight: '800', color: Colors.white },
  city:         { fontSize: 13, color: 'rgba(255,255,255,0.7)' },
  levelBadge:   { backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: Radius.full, paddingHorizontal: Spacing.md, paddingVertical: 4, marginTop: 4 },
  levelTxt:     { fontSize: 12, fontWeight: '700', color: Colors.white },
  statsTrio:    { flexDirection: 'row', backgroundColor: Colors.white, borderBottomWidth: 1, borderBottomColor: Colors.border },
  statCell:     { flex: 1, paddingVertical: Spacing.md, alignItems: 'center', borderRightWidth: 1, borderRightColor: Colors.border },
  statVal:      { fontSize: 18, fontWeight: '800', color: Colors.textDark },
  statLbl:      { fontSize: 10, color: Colors.textMuted, marginTop: 2 },
  referralCard: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, backgroundColor: Colors.primaryLight, marginHorizontal: Spacing.md, marginTop: Spacing.md, borderRadius: Radius.md, padding: Spacing.md },
  referralTitle:{ fontSize: 12, fontWeight: '700', color: Colors.primary },
  referralCode: { fontSize: 20, fontWeight: '800', color: Colors.primary, letterSpacing: 3, marginVertical: 3 },
  referralNote: { fontSize: 11, color: Colors.primary, opacity: 0.7 },
  sectionTitle: { fontSize: 11, fontWeight: '700', color: Colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.8, paddingHorizontal: Spacing.md, paddingTop: Spacing.lg, paddingBottom: Spacing.xs },
  card:         { backgroundColor: Colors.white, marginHorizontal: Spacing.md, borderRadius: Radius.md, overflow: 'hidden', ...Shadow.sm },
  cardRow:      { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm + 4, borderBottomWidth: 1, borderBottomColor: Colors.background },
  cardLbl:      { fontSize: 13, color: Colors.textDark },
  cardVal:      { fontSize: 13, fontWeight: '700', color: Colors.primary },
  menuGroup:    { backgroundColor: Colors.white, marginHorizontal: Spacing.md, borderRadius: Radius.md, overflow: 'hidden', ...Shadow.sm },
  menuItem:     { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm + 4, borderBottomWidth: 1, borderBottomColor: Colors.background },
  menuLbl:      { flex: 1, fontSize: 14, color: Colors.textDark },
  menuVal:      { fontSize: 13, color: Colors.textMuted },
  logoutBtn:    { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginHorizontal: Spacing.md, marginTop: Spacing.lg, borderWidth: 1.5, borderColor: Colors.redLight, borderRadius: Radius.md, paddingVertical: Spacing.md },
  logoutTxt:    { fontSize: 15, fontWeight: '700', color: Colors.red },
  footer:       { textAlign: 'center', fontSize: 11, color: Colors.textMuted, marginTop: Spacing.lg },
});
