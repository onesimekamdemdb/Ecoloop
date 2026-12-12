// ─────────────────────────────────────────────────────────────────────────────
// EcoLoop — app/(tabs)/recycler.tsx
// Caméra/Galerie via expo-image-picker + Analyse Gemini IA
// ─────────────────────────────────────────────────────────────────────────────

import React, { useState, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  Animated, ActivityIndicator, Alert, Image, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { Colors, Spacing, Radius, Shadow } from '../../constants/theme';
import { Icon } from '../../components/ui/Icon';
import { useUser } from '../../context/UserContext';
import { createRequest, calculatePoints } from '../../services/api';
import { API_BASE_URL } from '../../constants/config';
import type { WasteType, RequestMode, AIAnalysisResult } from '../../constants/types';

// ── Config URL ────────────────────────────────────────────────────────────────
// Centralisée dans constants/config.ts (une seule IP à maintenir pour tout le projet)
const getApiBase = () => API_BASE_URL;

type Step = 'capture' | 'analyzing' | 'result' | 'mode' | 'confirm' | 'success';
const cap = (s: string) => s ? s.charAt(0).toUpperCase() + s.slice(1) : '';

// ── Envoi de l'image au backend ───────────────────────────────────────────────
async function sendImageToGemini(
  base64: string,
  mediaType: string,
  mode: RequestMode
): Promise<AIAnalysisResult> {
  const token = await AsyncStorage.getItem('ecoloop_access_token');

  const response = await fetch(`${getApiBase()}/ai/analyze`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({
      // On envoie UNIQUEMENT la chaîne base64 pure, sans le préfixe data:...
      imageBase64: base64,
      mediaType,
      mode,
    }),
  });

  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Erreur d'analyse IA");
  return data as AIAnalysisResult;
}

// ── Composant principal ───────────────────────────────────────────────────────
export default function RecyclerScreen() {
  const { user, addPoints } = useUser();

  const [step,       setStep]    = useState<Step>('capture');
  const [imageUri,   setImageUri] = useState<string | null>(null);
  const [aiResult,   setAiResult] = useState<AIAnalysisResult | null>(null);
  const [selType,    setSelType]  = useState<WasteType>('plastique');
  const [mode,       setMode]     = useState<RequestMode>('depot');
  const [estKg,      setEstKg]    = useState(1.0);
  const [submitting, setSubm]     = useState(false);
  const [qrCode,     setQrCode]   = useState('');
  const [earnedPts,  setEarned]   = useState(0);

  const scanAnim     = useRef(new Animated.Value(0)).current;
  const successScale = useRef(new Animated.Value(0)).current;

  // ── Animation scan ──────────────────────────────────────────────────────────
  const startScanAnim = () => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(scanAnim, { toValue: 1, duration: 1200, useNativeDriver: true }),
        Animated.timing(scanAnim, { toValue: 0, duration: 1200, useNativeDriver: true }),
      ])
    ).start();
  };

  // ── Ouvrir caméra ───────────────────────────────────────────────────────────
  const openCamera = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission refusée', 'Autorisez l\'accès à la caméra dans les paramètres.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,       // Qualité réduite = base64 plus léger
      base64: true,       // ← CRUCIAL : expo-image-picker encode directement en base64
      allowsEditing: true,
      aspect: [4, 3],
    });
    if (!result.canceled && result.assets[0]) {
      await processPickedImage(result.assets[0]);
    }
  };

  // ── Ouvrir galerie ──────────────────────────────────────────────────────────
  const openGallery = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission refusée', 'Autorisez l\'accès à la galerie dans les paramètres.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
      base64: true,       // ← CRUCIAL
      allowsEditing: true,
      aspect: [4, 3],
    });
    if (!result.canceled && result.assets[0]) {
      await processPickedImage(result.assets[0]);
    }
  };

  // ── Traiter l'image choisie ──────────────────────────────────────────────────
  const processPickedImage = async (asset: ImagePicker.ImagePickerAsset) => {
    if (!asset.base64) {
      Alert.alert('Erreur', 'Impossible de lire l\'image. Réessayez.');
      return;
    }

    setImageUri(asset.uri);
    setStep('analyzing');
    startScanAnim();

    try {
      // Déduire le type MIME depuis l'URI
      const ext = asset.uri.split('.').pop()?.toLowerCase() || 'jpeg';
      const mediaType = ext === 'png' ? 'image/png' : 'image/jpeg';

      // asset.base64 est déjà pur (sans le préfixe data:...)
      const result = await sendImageToGemini(asset.base64, mediaType, mode);

      if (result.is_recyclable === false) {
        Alert.alert(
          'Non recyclable',
          result.explanation || 'EcoLoop ne collecte pas ce type de déchet.',
          [{ text: 'OK', onPress: reset }]
        );
        return;
      }

      // Mettre à jour le type détecté
      if (result.waste_type) setSelType(result.waste_type as WasteType);
      setAiResult(result);
      setStep('result');

    } catch (err: any) {
      console.error('Erreur IA:', err);
      Alert.alert('Erreur IA', err.message || 'Analyse impossible. Réessayez.');
      setStep('capture');
    }
  };

  // ── Soumettre la demande ─────────────────────────────────────────────────────
  const handleSubmit = async () => {
    if (!aiResult) return;
    setSubm(true);
    try {
      const res = await createRequest({
        wasteType:   selType,
        quality:     aiResult.quality || 'moyen',
        mode,
        estimatedKg: estKg,
      });

      const pts = calculatePoints({
        mode,
        quality:          aiResult.quality || 'moyen',
        weightKg:         estKg,
        streak:           user?.streak || 0,
        actionsLast30Days: user?.monthlyRecyclings || 0,
      });

      setEarned(pts);
      setQrCode(res.qrCode || 'ECO-SCAN');
      addPoints(pts);
      setStep('success');
      Animated.spring(successScale, { toValue: 1, tension: 50, useNativeDriver: true }).start();
    } catch (e: any) {
      Alert.alert('Erreur', e.message || 'La soumission a échoué.');
    } finally {
      setSubm(false);
    }
  };

  const reset = () => {
    setStep('capture');
    setAiResult(null);
    setImageUri(null);
    setEstKg(1.0);
    successScale.setValue(0);
    scanAnim.setValue(0);
  };

  const scanY = scanAnim.interpolate({ inputRange: [0, 1], outputRange: [-70, 70] });

  // ────────────────────────────────────────────────────────────────────────────
  // ÉCRANS
  // ────────────────────────────────────────────────────────────────────────────

  // 1. CAPTURE
  if (step === 'capture') return (
    <View style={s.camera}>
      <View style={s.camHeader}>
        <Text style={s.camTitle}>Scanner un déchet ♻️</Text>
        <Text style={s.camSub}>Prenez une photo claire de l'objet</Text>
      </View>

      <View style={s.viewArea}>
        {imageUri
          ? <Image source={{ uri: imageUri }} style={s.preview} resizeMode="cover" />
          : (
            <View style={s.vf}>
              <View style={[s.corner, s.cTL]} /><View style={[s.corner, s.cTR]} />
              <View style={[s.corner, s.cBL]} /><View style={[s.corner, s.cBR]} />
              <Icon name="other-waste" size={80} color="rgba(255,255,255,0.15)" />
              <Text style={s.vfHint}>Cadrez le déchet ici</Text>
            </View>
          )
        }
      </View>

      <View style={s.camControls}>
        {/* Bouton galerie */}
        <TouchableOpacity style={s.sideBtn} onPress={openGallery}>
          <Text style={s.sideBtnIcon}>🖼️</Text>
          <Text style={s.sideBtnTxt}>Galerie</Text>
        </TouchableOpacity>

        {/* Bouton caméra principal */}
        <TouchableOpacity style={s.shutter} onPress={openCamera}>
          <View style={s.shutterInner} />
        </TouchableOpacity>

        {/* Espace symétrique */}
        <View style={s.sideBtn} />
      </View>
    </View>
  );

  // 2. ANALYSE EN COURS
  if (step === 'analyzing') return (
    <View style={s.centerScreen}>
      <View style={s.scanCard}>
        {imageUri
          ? <Image source={{ uri: imageUri }} style={s.scanPreview} resizeMode="cover" />
          : <View style={s.scanBox}><Icon name="other-waste" size={72} color={Colors.textLight} /></View>
        }
        <Animated.View style={[s.scanLine, { transform: [{ translateY: scanY }] }]} />
        <ActivityIndicator color={Colors.primary} size="large" style={{ marginTop: 20 }} />
        <Text style={s.analyzingTitle}>Analyse IA en cours...</Text>
        <Text style={s.analyzingSubtitle}>Gemini identifie le déchet</Text>
      </View>
    </View>
  );

  // 3. RÉSULTAT
  if (step === 'result' && aiResult) return (
    <SafeAreaView style={s.safe}>
      <ScrollView contentContainerStyle={{ padding: Spacing.md }}>
        <Text style={s.headerTitle}>✅ Résultat du scan</Text>

        {imageUri && <Image source={{ uri: imageUri }} style={s.resultImg} resizeMode="cover" />}

        <View style={s.resultCard}>
          <Row label="Type détecté"    value={cap(aiResult.waste_type || '')} />
          <Row label="Qualité"         value={cap(aiResult.quality || 'moyen')} color={Colors.primary} />
          <Row label="Points estimés"  value={`${aiResult.estimated_points?.min || 0} – ${aiResult.estimated_points?.max || 0} pts`} color={Colors.amber} />
          {aiResult.explanation && (
            <Text style={s.explication}>{aiResult.explanation}</Text>
          )}
        </View>

        <Text style={s.corrTitle}>Ajuster le poids estimé</Text>
        <View style={s.kgRow}>
          <TouchableOpacity style={s.kgBtn} onPress={() => setEstKg(Math.max(0.1, parseFloat((estKg - 0.5).toFixed(1))))}>
            <Text style={s.kgBtnTxt}>−</Text>
          </TouchableOpacity>
          <Text style={s.kgVal}>{estKg.toFixed(1)} kg</Text>
          <TouchableOpacity style={s.kgBtn} onPress={() => setEstKg(parseFloat((estKg + 0.5).toFixed(1)))}>
            <Text style={s.kgBtnTxt}>+</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={s.btnPrimary} onPress={() => setStep('mode')}>
          <Text style={s.btnPrimaryTxt}>Continuer →</Text>
        </TouchableOpacity>

        <TouchableOpacity style={s.btnSecondary} onPress={reset}>
          <Text style={s.btnSecondaryTxt}>Rescanner</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );

  // 4. SUCCÈS
  if (step === 'success') return (
    <SafeAreaView style={s.safe}>
      <View style={s.centerScreen}>
        <Animated.View style={[s.successCard, { transform: [{ scale: successScale }] }]}>
          <Text style={{ fontSize: 60 }}>✅</Text>
          <Text style={s.successTitle}>Demande créée !</Text>
          <Text style={s.successPts}>+{earnedPts} EcoPoints</Text>
          <View style={s.qrBox}>
            <Text style={s.qrCode}>{qrCode}</Text>
            <Text style={s.qrNote}>Présentez ce code à l'agent EcoLoop</Text>
          </View>
        </Animated.View>
        <TouchableOpacity style={[s.btnPrimary, { width: '80%' }]} onPress={reset}>
          <Text style={s.btnPrimaryTxt}>Nouveau scan</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );

  // 5. MODE & CONFIRMATION
  return (
    <SafeAreaView style={s.safe}>
      <View style={s.modeScreen}>
        <Text style={s.headerTitle}>
          {step === 'mode' ? '🚛 Mode de recyclage' : '✔️ Confirmation'}
        </Text>

        <TouchableOpacity
          style={[s.modeCard, mode === 'depot' && s.modeCardActive]}
          onPress={() => setMode('depot')}
        >
          <Text style={s.modeEmoji}>🏪</Text>
          <Text style={s.modeName}>Dépôt au centre</Text>
          <Text style={s.modeDesc}>+50% de points bonus</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[s.modeCard, mode === 'collecte' && s.modeCardActive]}
          onPress={() => setMode('collecte')}
        >
          <Text style={s.modeEmoji}>🏠</Text>
          <Text style={s.modeName}>Collecte à domicile</Text>
          <Text style={s.modeDesc}>Un agent vient chez vous</Text>
        </TouchableOpacity>

        <View style={{ flex: 1 }} />

        <TouchableOpacity
          style={s.btnPrimary}
          onPress={step === 'mode' ? () => setStep('confirm') : handleSubmit}
          disabled={submitting}
        >
          {submitting
            ? <ActivityIndicator color="#fff" />
            : <Text style={s.btnPrimaryTxt}>
                {step === 'mode' ? 'Vérifier →' : '♻️ Confirmer le recyclage'}
              </Text>
          }
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

// ── Composant Row ─────────────────────────────────────────────────────────────
function Row({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <View style={s.resultRow}>
      <Text style={s.resultLbl}>{label}</Text>
      <Text style={[s.resultValTxt, color ? { color } : {}]}>{value}</Text>
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  safe:             { flex: 1, backgroundColor: Colors.background },

  // Caméra
  camera:           { flex: 1, backgroundColor: '#111' },
  camHeader:        { paddingTop: 60, alignItems: 'center', paddingBottom: 10 },
  camTitle:         { color: '#fff', fontSize: 20, fontWeight: 'bold' },
  camSub:           { color: 'rgba(255,255,255,0.6)', fontSize: 13, marginTop: 4 },
  viewArea:         { flex: 1, justifyContent: 'center', alignItems: 'center' },
  vf:               { width: 260, height: 260, alignItems: 'center', justifyContent: 'center' },
  vfHint:           { color: 'rgba(255,255,255,0.5)', fontSize: 13, marginTop: 12 },
  corner:           { position: 'absolute', width: 44, height: 44, borderColor: Colors.amber, borderWidth: 4 },
  cTL:              { top: 0, left: 0, borderRightWidth: 0, borderBottomWidth: 0 },
  cTR:              { top: 0, right: 0, borderLeftWidth: 0, borderBottomWidth: 0 },
  cBL:              { bottom: 0, left: 0, borderRightWidth: 0, borderTopWidth: 0 },
  cBR:              { bottom: 0, right: 0, borderLeftWidth: 0, borderTopWidth: 0 },
  preview:          { width: 280, height: 280, borderRadius: 12 },
  camControls:      { height: 150, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', paddingHorizontal: 30 },
  shutter:          { width: 80, height: 80, borderRadius: 40, backgroundColor: '#fff', padding: 5 },
  shutterInner:     { flex: 1, borderRadius: 40, borderWidth: 3, borderColor: '#333' },
  sideBtn:          { width: 70, alignItems: 'center' },
  sideBtnIcon:      { fontSize: 28 },
  sideBtnTxt:       { color: '#fff', fontSize: 12, marginTop: 4 },

  // Analyse
  centerScreen:     { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  scanCard:         { padding: 30, backgroundColor: '#fff', borderRadius: 20, alignItems: 'center', width: '100%', overflow: 'hidden' },
  scanPreview:      { width: 180, height: 180, borderRadius: 12 },
  scanBox:          { width: 180, height: 180, borderWidth: 2, borderColor: Colors.amber, overflow: 'hidden', justifyContent: 'center', alignItems: 'center', borderRadius: 12 },
  scanLine:         { position: 'absolute', width: '100%', height: 3, backgroundColor: Colors.amber, opacity: 0.8 },
  analyzingTitle:   { marginTop: 20, fontSize: 18, fontWeight: 'bold', color: Colors.textDark },
  analyzingSubtitle:{ marginTop: 6, fontSize: 13, color: Colors.textMuted },

  // Résultat
  headerTitle:      { fontSize: 22, fontWeight: 'bold', marginBottom: 16, color: Colors.textDark },
  resultImg:        { width: '100%', height: 180, borderRadius: 12, marginBottom: 16 },
  resultCard:       { backgroundColor: '#fff', borderRadius: 16, padding: 16, marginBottom: 20, ...(Shadow as any).sm },
  resultRow:        { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 0.5, borderBottomColor: '#eee' },
  resultLbl:        { color: Colors.textMuted, fontSize: 14 },
  resultValTxt:     { fontWeight: '700', color: Colors.textDark, fontSize: 14 },
  explication:      { marginTop: 10, fontSize: 13, color: Colors.textMuted, fontStyle: 'italic', lineHeight: 18 },
  corrTitle:        { fontSize: 16, fontWeight: '700', marginBottom: 12, color: Colors.textDark },
  kgRow:            { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 24, marginBottom: 24 },
  kgBtn:            { width: 48, height: 48, borderRadius: 24, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  kgBtnTxt:         { fontSize: 24, fontWeight: 'bold', color: Colors.primary },
  kgVal:            { fontSize: 26, fontWeight: 'bold', color: Colors.textDark, minWidth: 80, textAlign: 'center' },

  // Mode
  modeScreen:       { flex: 1, padding: 20 },
  modeCard:         { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 18, backgroundColor: '#fff', borderRadius: 14, marginBottom: 12, borderWidth: 2, borderColor: 'transparent', ...(Shadow as any).sm },
  modeCardActive:   { borderColor: Colors.primary, backgroundColor: '#EBF5EB' },
  modeEmoji:        { fontSize: 28 },
  modeName:         { fontWeight: '700', fontSize: 15, color: Colors.textDark },
  modeDesc:         { fontSize: 12, color: Colors.textMuted, marginTop: 2 },

  // Boutons
  btnPrimary:       { backgroundColor: Colors.primary, height: 54, borderRadius: 14, justifyContent: 'center', alignItems: 'center', width: '100%', marginBottom: 10 },
  btnPrimaryTxt:    { color: '#fff', fontSize: 16, fontWeight: '700' },
  btnSecondary:     { height: 46, borderRadius: 14, justifyContent: 'center', alignItems: 'center', width: '100%', borderWidth: 1.5, borderColor: Colors.primary },
  btnSecondaryTxt:  { color: Colors.primary, fontSize: 15, fontWeight: '600' },

  // Succès
  successCard:      { backgroundColor: '#fff', padding: 32, borderRadius: 24, alignItems: 'center', width: '100%', marginBottom: 24, ...(Shadow as any).sm },
  successTitle:     { fontSize: 24, fontWeight: 'bold', marginTop: 10, color: Colors.textDark },
  successPts:       { fontSize: 34, fontWeight: 'bold', color: Colors.primary, marginVertical: 10 },
  qrBox:            { backgroundColor: Colors.background, padding: 16, borderRadius: 14, alignItems: 'center', width: '100%', marginTop: 10 },
  qrCode:           { fontSize: 20, fontWeight: 'bold', letterSpacing: 3, color: Colors.textDark },
  qrNote:           { fontSize: 12, color: Colors.textMuted, marginTop: 6, textAlign: 'center' },
});
