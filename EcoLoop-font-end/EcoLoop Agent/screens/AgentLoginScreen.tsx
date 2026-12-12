import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, KeyboardAvoidingView, Platform, Image, ActivityIndicator } from 'react-native';
import { Colors, Spacing, Radius, Shadow } from '../constants/theme';
import { Icon } from '../components/ui/Icon';
import { loginAgent } from '../services/api';
import { useAgent } from '../context/AgentContext';

export default function AgentLoginScreen() {
  const { login, showToast } = useAgent();
  const [phone, setPhone]   = useState('');
  const [pin, setPin]       = useState('');
  const [showPin, setShow]  = useState(false);
  const [loading, setLoading] = useState(false);

  const handle = async () => {
    if (!phone || pin.length < 4) { showToast('error', 'Téléphone et PIN requis.'); return; }
    setLoading(true);
    const r = await loginAgent({ phone, pin });
    setLoading(false);
    if (r.success && r.agent) { login(r.agent, r.token!); }
    else showToast('error', r.error || 'Identifiants incorrects.');
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={s.wrap} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        <View style={s.header}>
          <Image source={require('../assets/images/ecoloop-logo.png')} style={s.logo} resizeMode="contain" />
          <Text style={s.appName}>EcoLoop <Text style={s.agentTag}>Agent</Text></Text>
          <Text style={s.tagline}>Interface terrain · Agents validateurs</Text>
        </View>

        <View style={s.badgeCard}>
          <Icon name="worker" size={28} color={Colors.primary} animated />
          <View>
            <Text style={s.badgeTitle}>Espace Agent EcoVision</Text>
            <Text style={s.badgeDesc}>Accès réservé aux agents terrain autorisés</Text>
          </View>
        </View>

        <View style={s.form}>
          <Text style={s.label}>Numéro de téléphone agent</Text>
          <View style={s.row}><Icon name="phone" size={18} color={Colors.textMuted} /><TextInput style={s.input} placeholder="+237 6YY YYY YYY" placeholderTextColor={Colors.textLight} keyboardType="phone-pad" value={phone} onChangeText={setPhone} /></View>
          <Text style={s.label}>Code PIN</Text>
          <View style={s.row}>
            <Icon name="pin" size={18} color={Colors.textMuted} />
            <TextInput style={[s.input, { flex: 1 }]} placeholder="••••••" placeholderTextColor={Colors.textLight} keyboardType="numeric" secureTextEntry={!showPin} maxLength={6} value={pin} onChangeText={setPin} />
            <TouchableOpacity onPress={() => setShow(!showPin)}><Icon name={showPin ? 'eye-off' : 'eye'} size={18} color={Colors.textMuted} /></TouchableOpacity>
          </View>
          <TouchableOpacity style={s.btn} onPress={handle} disabled={loading} activeOpacity={0.85}>
            {loading ? <ActivityIndicator color={Colors.white} /> : (
              <><Icon name="worker" size={18} color={Colors.white} /><Text style={s.btnText}>Accéder à mon espace</Text></>
            )}
          </TouchableOpacity>
        </View>
        <Text style={s.footer}>EcoLoop Agent v1.0 · by EcoVision</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  wrap:       { flex: 1, backgroundColor: Colors.white },
  content:    { padding: Spacing.lg, paddingTop: 80 },
  header:     { alignItems: 'center', marginBottom: Spacing.xl },
  logo:       { width: 72, height: 72, marginBottom: Spacing.sm },
  appName:    { fontSize: 28, fontWeight: '800', color: Colors.primary },
  agentTag:   { color: Colors.amber },
  tagline:    { fontSize: 13, color: Colors.textMuted, marginTop: 4 },
  badgeCard:  { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, backgroundColor: Colors.primaryLight, borderRadius: Radius.md, padding: Spacing.md, marginBottom: Spacing.xl, borderLeftWidth: 4, borderLeftColor: Colors.primary },
  badgeTitle: { fontSize: 14, fontWeight: '700', color: Colors.primary },
  badgeDesc:  { fontSize: 12, color: Colors.primary, opacity: 0.75, marginTop: 2 },
  form:       { gap: 4 },
  label:      { fontSize: 12, color: Colors.textMuted, fontWeight: '600', marginBottom: 6, marginTop: Spacing.sm },
  row:        { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderColor: Colors.border, borderRadius: Radius.sm, height: 50, paddingHorizontal: Spacing.md, gap: Spacing.sm, marginBottom: 4 },
  input:      { flex: 1, fontSize: 15, color: Colors.textDark },
  btn:        { flexDirection: 'row', gap: 8, backgroundColor: Colors.primary, borderRadius: Radius.md, height: 52, alignItems: 'center', justifyContent: 'center', marginTop: Spacing.md, ...Shadow.primary },
  btnText:    { color: Colors.white, fontSize: 16, fontWeight: '700' },
  footer:     { textAlign: 'center', fontSize: 11, color: Colors.textMuted, marginTop: Spacing.xl },
});
