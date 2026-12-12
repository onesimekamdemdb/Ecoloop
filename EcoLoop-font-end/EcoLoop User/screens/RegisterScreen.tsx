// ─────────────────────────────────────────────────────────────────────────────
// EcoLoop — screens/RegisterScreen.tsx
// Inscription 3 étapes : Coordonnées → OTP email → Profil
// ─────────────────────────────────────────────────────────────────────────────

import React, { useState, useRef, useEffect } from 'react';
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
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return res.json();
}

type Step = 'form' | 'otp' | 'profile';

export default function RegisterScreen({
  onSuccess,
  onGoLogin,
}: {
  onSuccess: () => void;
  onGoLogin: () => void;
}) {
  const { login, showToast } = useUser();
  const [step, setStep] = useState<Step>('form');

  // Etape 1
  const [phone,   setPhone]   = useState('');
  const [email,   setEmail]   = useState('');
  const [pin,     setPin]     = useState('');
  const [showPin, setShowPin] = useState(false);

  // Etape 2 - OTP
  const [otp,       setOtp]       = useState(['', '', '', '', '', '']);
  const [countdown, setCountdown] = useState(300);
  const otpRefs = useRef<(TextInput | null)[]>([]);

  // Etape 3 - Profil
  const [firstName, setFirstName] = useState('');
  const [lastName,  setLastName]  = useState('');
  const [city,      setCity]      = useState('');

  const [loading, setLoading] = useState(false);
  const STEPS: Step[] = ['form', 'otp', 'profile'];
  const si = STEPS.indexOf(step);

  useEffect(() => {
    if (step !== 'otp') return;
    setCountdown(300);
    const t = setInterval(() => setCountdown(c => (c > 0 ? c - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, [step]);

  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  // ── Etape 1 : Envoyer OTP ────────────────────────────────────────────────
  const sendCode = async () => {
    const phoneClean = phone.trim();
    const emailClean = email.trim().toLowerCase();
    if (!phoneClean) { showToast('error', 'Entrez votre numero de telephone.'); return; }
    if (!emailClean.includes('@') || !emailClean.includes('.')) {
      showToast('error', 'Email invalide (ex: nom@gmail.com).');
      return;
    }
    if (pin.length < 4) { showToast('error', 'PIN de 4 a 6 chiffres requis.'); return; }

    setLoading(true);
    try {
      const r = await apiPost('/auth/send-otp', { phone: phoneClean, email: emailClean, purpose: 'register' });
      if (!r.success) { showToast('error', r.error || "Erreur d'envoi."); return; }
      if (r.devCode) {
        console.log('[DEV] Code OTP :', r.devCode);
        showToast('info', `[DEV] Code : ${r.devCode}`);
      } else {
        showToast('success', `Code envoye a ${emailClean}`);
      }
      setStep('otp');
    } catch { showToast('error', 'Serveur inaccessible.'); }
    finally { setLoading(false); }
  };

  // ── Etape 2 : Verifier OTP ────────────────────────────────────────────────
  const verifyCode = async () => {
    const code = otp.join('');
    if (code.length < 6) { showToast('error', 'Entrez les 6 chiffres du code.'); return; }
    setLoading(true);
    try {
      const r = await apiPost('/auth/verify-otp', { phone: phone.trim(), code });
      if (!r.success) { showToast('error', r.error || 'Code incorrect.'); return; }
      showToast('success', 'Email verifie !');
      setStep('profile');
    } catch { showToast('error', 'Serveur inaccessible.'); }
    finally { setLoading(false); }
  };

  // ── Etape 3 : Creer compte ────────────────────────────────────────────────
  const createAccount = async () => {
    if (!firstName.trim()) { showToast('error', 'Prenom requis.'); return; }
    if (!lastName.trim())  { showToast('error', 'Nom requis.'); return; }
    if (!city.trim())      { showToast('error', 'Ville requise.'); return; }
    setLoading(true);
    try {
      const r = await apiPost('/auth/register', {
        firstName: firstName.trim(),
        lastName:  lastName.trim(),
        phone:     phone.trim(),
        pin,
        city:      city.trim(),
        email:     email.trim().toLowerCase(),
      });
      if (!r.success) { showToast('error', r.error || 'Erreur inscription.'); return; }
      await login(r.user, r.token);
      onSuccess();
    } catch { showToast('error', 'Serveur inaccessible.'); }
    finally { setLoading(false); }
  };

  const handleOtp = (v: string, i: number) => {
    const n = [...otp]; n[i] = v; setOtp(n);
    if (v && i < 5) otpRefs.current[i + 1]?.focus();
    if (!v && i > 0) otpRefs.current[i - 1]?.focus();
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={s.wrap} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">

        <View style={s.header}>
          <Image source={require('../assets/images/ecoloop-logo.png')} style={s.logo} resizeMode="contain" />
          <Text style={s.appName}>Eco<Text style={{ color: Colors.amber }}>Loop</Text></Text>
        </View>

        {/* Stepper */}
        <View style={s.stepsRow}>
          {STEPS.map((st, i) => (
            <React.Fragment key={st}>
              <View style={[s.stepCircle, i <= si && s.stepActive]}>
                {i < si
                  ? <Text style={s.stepCheck}>✓</Text>
                  : <Text style={[s.stepNum, i <= si && s.stepNumActive]}>{i + 1}</Text>}
              </View>
              {i < 2 && <View style={[s.stepLine, i < si && s.stepLineActive]} />}
            </React.Fragment>
          ))}
        </View>

        {/* ETAPE 1 */}
        {step === 'form' && (
          <View>
            <Text style={s.title}>Creer votre compte</Text>
            <Text style={s.sub}>Vous recevrez un code de verification par email.</Text>

            <Field label="Telephone *" placeholder="+237 6XX XXX XXX" icon="phone"
              keyboardType="phone-pad" value={phone} onChangeText={setPhone} />

            <Field label="Email * (recevra le code)" placeholder="votre@email.com" icon="info"
              keyboardType="email-address" autoCapitalize="none" autoCorrect={false}
              value={email} onChangeText={setEmail} />

            <View style={s.fg}>
              <Text style={s.label}>PIN (4-6 chiffres) *</Text>
              <View style={s.row}>
                <Icon name="pin" size={18} color={Colors.textMuted} />
                <TextInput style={[s.input, { flex: 1 }]} placeholder="Code secret de connexion"
                  placeholderTextColor={Colors.textLight} keyboardType="numeric"
                  secureTextEntry={!showPin} maxLength={6} value={pin} onChangeText={setPin} />
                <TouchableOpacity onPress={() => setShowPin(!showPin)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                  <Icon name={showPin ? 'eye-off' : 'eye'} size={18} color={Colors.textMuted} />
                </TouchableOpacity>
              </View>
              <Text style={s.hint}>Retenez ce PIN - il servira a vous connecter.</Text>
            </View>

            <Btn label="Recevoir le code par email →" loading={loading} onPress={sendCode} />

            <TouchableOpacity onPress={onGoLogin} style={s.sw}>
              <Text style={s.swText}>Deja un compte ? <Text style={s.swLink}>Se connecter</Text></Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ETAPE 2 - OTP */}
        {step === 'otp' && (
          <View>
            <Text style={s.title}>Verifiez votre email</Text>
            <Text style={s.sub}>
              Code envoye a{' '}
              <Text style={{ color: Colors.primary, fontWeight: '700' }}>{email}</Text>
              {'\n'}Verifiez vos spams si necessaire.
            </Text>

            <View style={s.otpRow}>
              {otp.map((d, i) => (
                <TextInput key={i} ref={r => { otpRefs.current[i] = r; }}
                  style={[s.otpBox, d ? s.otpFilled : null]}
                  keyboardType="numeric" maxLength={1} value={d}
                  onChangeText={v => handleOtp(v, i)} selectTextOnFocus />
              ))}
            </View>

            <Btn label="Verifier le code ✓" loading={loading} onPress={verifyCode} />

            <TouchableOpacity style={s.resend} disabled={countdown > 0}
              onPress={countdown === 0 ? sendCode : undefined}>
              <Text style={[s.resendTxt, countdown > 0 && { color: Colors.textMuted }]}>
                {countdown > 0 ? `Renvoyer dans ${fmt(countdown)}` : '↺ Renvoyer le code'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => setStep('form')} style={s.sw}>
              <Text style={s.swText}>← Modifier l'email</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ETAPE 3 - Profil */}
        {step === 'profile' && (
          <View>
            <Text style={s.title}>Votre profil</Text>
            <Text style={s.sub}>Ces infos personnalisent votre experience EcoLoop.</Text>

            <Field label="Prenom *" placeholder="Ex : Amadou" icon="profile"
              autoCapitalize="words" value={firstName} onChangeText={setFirstName} />

            <Field label="Nom de famille *" placeholder="Ex : Diallo" icon="profile"
              autoCapitalize="words" value={lastName} onChangeText={setLastName} />

            <Field label="Ville *" placeholder="Ex : Maroua" icon="location"
              autoCapitalize="words" value={city} onChangeText={setCity} />

            <Btn label="Creer mon compte 🌍" loading={loading} onPress={createAccount} />
          </View>
        )}

      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Field({ label, icon, ...p }: any) {
  return (
    <View style={s.fg}>
      <Text style={s.label}>{label}</Text>
      <View style={s.row}>
        <Icon name={icon} size={18} color={Colors.textMuted} />
        <TextInput style={s.input} placeholderTextColor={Colors.textLight} {...p} />
      </View>
    </View>
  );
}

function Btn({ label, loading, onPress }: any) {
  return (
    <TouchableOpacity style={[s.btn, loading && { opacity: 0.65 }]}
      onPress={onPress} disabled={loading} activeOpacity={0.85}>
      {loading
        ? <ActivityIndicator color={Colors.white} />
        : <Text style={s.btnText}>{label}</Text>}
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  wrap:         { flex: 1, backgroundColor: Colors.white },
  content:      { padding: Spacing.lg, paddingTop: 60, paddingBottom: 40 },
  header:       { alignItems: 'center', marginBottom: Spacing.lg },
  logo:         { width: 60, height: 60, marginBottom: 8 },
  appName:      { fontSize: 26, fontWeight: '800', color: Colors.primary },
  stepsRow:     { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.xl },
  stepCircle:   { width: 34, height: 34, borderRadius: 17, backgroundColor: Colors.border, alignItems: 'center', justifyContent: 'center' },
  stepActive:   { backgroundColor: Colors.primary },
  stepCheck:    { color: Colors.white, fontSize: 16, fontWeight: '800' },
  stepNum:      { fontSize: 14, fontWeight: '700', color: Colors.textMuted },
  stepNumActive:{ color: Colors.white },
  stepLine:     { flex: 1, height: 2, backgroundColor: Colors.border, maxWidth: 60 },
  stepLineActive:{ backgroundColor: Colors.primary },
  title:        { fontSize: 22, fontWeight: '800', color: Colors.textDark, marginBottom: 6 },
  sub:          { fontSize: 13, color: Colors.textMuted, marginBottom: Spacing.lg, lineHeight: 20 },
  fg:           { marginBottom: Spacing.md },
  label:        { fontSize: 11, color: Colors.textMuted, fontWeight: '700', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 },
  row:          { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderColor: Colors.border, borderRadius: Radius.sm, height: 52, paddingHorizontal: Spacing.md, gap: Spacing.sm },
  input:        { flex: 1, fontSize: 15, color: Colors.textDark },
  hint:         { fontSize: 11, color: Colors.textMuted, marginTop: 5, fontStyle: 'italic' },
  btn:          { backgroundColor: Colors.primary, borderRadius: Radius.md, height: 54, alignItems: 'center', justifyContent: 'center', marginTop: Spacing.sm },
  btnText:      { color: Colors.white, fontSize: 16, fontWeight: '700' },
  otpRow:       { flexDirection: 'row', gap: 10, justifyContent: 'center', marginBottom: Spacing.lg },
  otpBox:       { width: 46, height: 56, borderWidth: 2, borderColor: Colors.border, borderRadius: Radius.sm, textAlign: 'center', fontSize: 24, fontWeight: '800', color: Colors.textDark },
  otpFilled:    { borderColor: Colors.primary, backgroundColor: '#EBF5EB' },
  resend:       { alignItems: 'center', paddingVertical: 12 },
  resendTxt:    { fontSize: 14, color: Colors.primary, fontWeight: '700' },
  sw:           { alignItems: 'center', paddingVertical: 14 },
  swText:       { fontSize: 14, color: Colors.textMuted },
  swLink:       { color: Colors.primary, fontWeight: '700' },
});
