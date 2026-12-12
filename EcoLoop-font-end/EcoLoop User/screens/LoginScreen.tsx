// ─────────────────────────────────────────────────────────────────────────────
// EcoLoop — screens/LoginScreen.tsx
// ─────────────────────────────────────────────────────────────────────────────

import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  ScrollView, KeyboardAvoidingView, Platform, Image, ActivityIndicator,
} from 'react-native';
import { Colors, Spacing, Radius, Shadow } from '../constants/theme';
import { Icon } from '../components/ui/Icon';
import { useUser } from '../context/UserContext';
import { API_BASE_URL } from '../constants/config';

// ── URL de l'API ───────────────────────────────────────────────────────────────
// Centralisée dans constants/config.ts (une seule IP à maintenir pour tout le projet)
const API_URL = API_BASE_URL;

async function apiPost(path: string, body: object) {
  const res = await fetch(`${API_URL}${path}`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify(body),
  });
  return res.json();
}

// ─────────────────────────────────────────────────────────────────────────────

export default function LoginScreen({
  onSuccess,
  onGoRegister,
}: {
  onSuccess:    () => void;
  onGoRegister: () => void;
}) {
  const { login, showToast } = useUser();

  const [phone,   setPhone]   = useState('');
  const [pin,     setPin]     = useState('');
  const [showPin, setShowPin] = useState(false);
  const [loading, setLoading] = useState(false);
  const [focused, setFocused] = useState('');

  const handleLogin = async () => {
    if (!phone.trim()) {
      showToast('error', 'Entrez votre numéro de téléphone.');
      return;
    }
    if (pin.length < 4) {
      showToast('error', 'Le PIN doit contenir au moins 4 chiffres.');
      return;
    }

    setLoading(true);
    try {
      const r = await apiPost('/auth/login', {
        phone: phone.trim(),
        pin,
      });

      if (r.success && r.user && r.token) {
        await login(r.user, r.token);
        onSuccess();
      } else {
        showToast('error', r.error || 'Identifiants incorrects.');
      }
    } catch {
      showToast('error', 'Impossible de contacter le serveur. Vérifiez votre connexion.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={s.wrap}
        contentContainerStyle={s.content}
        keyboardShouldPersistTaps="handled"
      >
        {/* ── Logo ── */}
        <View style={s.header}>
          <Image
            source={require('../assets/images/ecoloop-logo.png')}
            style={s.logo}
            resizeMode="contain"
          />
          <Text style={s.appName}>
            Eco<Text style={{ color: Colors.amber }}>Loop</Text>
          </Text>
          <Text style={s.welcome}>Bon retour ! 👋</Text>
          <Text style={s.sub}>Connectez-vous pour continuer</Text>
        </View>

        {/* ── Téléphone ── */}
        <View style={s.fieldGroup}>
          <Text style={s.label}>Numéro de téléphone</Text>
          <View style={[s.row, focused === 'phone' && s.rowFocused]}>
            <Icon name="phone" size={18} color={Colors.textMuted} />
            <TextInput
              style={s.input}
              placeholder="+237 6XX XXX XXX"
              placeholderTextColor={Colors.textLight}
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
              onFocus={() => setFocused('phone')}
              onBlur={() => setFocused('')}
              autoComplete="tel"
            />
          </View>
        </View>

        {/* ── PIN ── */}
        <View style={s.fieldGroup}>
          <Text style={s.label}>PIN (4–6 chiffres)</Text>
          <View style={[s.row, focused === 'pin' && s.rowFocused]}>
            <Icon name="pin" size={18} color={Colors.textMuted} />
            <TextInput
              style={[s.input, { flex: 1 }]}
              placeholder="••••••"
              placeholderTextColor={Colors.textLight}
              keyboardType="numeric"
              secureTextEntry={!showPin}
              maxLength={6}
              value={pin}
              onChangeText={setPin}
              onFocus={() => setFocused('pin')}
              onBlur={() => setFocused('')}
              onSubmitEditing={handleLogin}
            />
            <TouchableOpacity onPress={() => setShowPin(!showPin)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <Icon name={showPin ? 'eye-off' : 'eye'} size={18} color={Colors.textMuted} />
            </TouchableOpacity>
          </View>
        </View>

        {/* ── Bouton connexion ── */}
        <TouchableOpacity
          style={[s.btn, loading && s.btnDisabled]}
          onPress={handleLogin}
          disabled={loading}
          activeOpacity={0.85}
        >
          {loading
            ? <ActivityIndicator color={Colors.white} />
            : (
              <>
                <Icon name="next" size={18} color={Colors.white} />
                <Text style={s.btnText}>Se connecter</Text>
              </>
            )
          }
        </TouchableOpacity>

        {/* ── Séparateur ── */}
        <View style={s.divider}>
          <View style={s.divLine} />
          <Text style={s.divText}>OU</Text>
          <View style={s.divLine} />
        </View>

        {/* ── Lien inscription ── */}
        <TouchableOpacity style={s.registerCard} onPress={onGoRegister} activeOpacity={0.85}>
          <Icon name="leaf" size={20} color={Colors.primary} />
          <View style={{ flex: 1 }}>
            <Text style={s.registerCardTitle}>Créer un compte</Text>
            <Text style={s.registerCardSub}>Rejoignez EcoLoop et commencez à recycler</Text>
          </View>
          <Icon name="next" size={18} color={Colors.primary} />
        </TouchableOpacity>

        {/* ── Lien en bas ── */}
        <TouchableOpacity onPress={onGoRegister} style={s.regLink}>
          <Text style={s.regText}>
            Pas encore de compte ?{' '}
            <Text style={s.regLinkText}>S'inscrire gratuitement</Text>
          </Text>
        </TouchableOpacity>

      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  wrap:             { flex: 1, backgroundColor: Colors.white },
  content:          { padding: Spacing.lg, paddingTop: 60, paddingBottom: 40 },

  header:           { alignItems: 'center', marginBottom: Spacing.xl },
  logo:             { width: 72, height: 72, marginBottom: 12 },
  appName:          { fontSize: 28, fontWeight: '800', color: Colors.primary },
  welcome:          { fontSize: 20, fontWeight: '700', color: Colors.textDark, marginTop: 16 },
  sub:              { fontSize: 13, color: Colors.textMuted, marginTop: 4 },

  fieldGroup:       { marginBottom: Spacing.md },
  label:            { fontSize: 12, color: Colors.textMuted, fontWeight: '600', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 },
  row:              { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderColor: Colors.border, borderRadius: Radius.sm, height: 52, paddingHorizontal: Spacing.md, gap: Spacing.sm, backgroundColor: Colors.white },
  rowFocused:       { borderColor: Colors.primary, backgroundColor: '#F0FFF4' },
  input:            { flex: 1, fontSize: 15, color: Colors.textDark },

  btn:              { flexDirection: 'row', gap: 10, backgroundColor: Colors.primary, borderRadius: Radius.md, height: 54, alignItems: 'center', justifyContent: 'center', marginTop: Spacing.sm, ...(Shadow as any).primary },
  btnDisabled:      { opacity: 0.7 },
  btnText:          { color: Colors.white, fontSize: 16, fontWeight: '700' },

  divider:          { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginVertical: Spacing.lg },
  divLine:          { flex: 1, height: 1, backgroundColor: Colors.border },
  divText:          { fontSize: 12, color: Colors.textMuted, fontWeight: '600' },

  registerCard:     { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, backgroundColor: '#F0FFF4', borderRadius: Radius.md, padding: Spacing.md, borderWidth: 1.5, borderColor: Colors.primary + '40', marginBottom: Spacing.md },
  registerCardTitle:{ fontSize: 14, fontWeight: '700', color: Colors.primary },
  registerCardSub:  { fontSize: 12, color: Colors.primary, opacity: 0.7, marginTop: 2 },

  regLink:          { alignItems: 'center', paddingVertical: 8 },
  regText:          { fontSize: 14, color: Colors.textMuted },
  regLinkText:      { color: Colors.primary, fontWeight: '700' },
});
