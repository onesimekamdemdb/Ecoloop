// ─────────────────────────────────────────────────────────────────────────────
// EcoLoop Agent — Scanner
// Flux complet : Sélection demande → Scan QR → Saisie poids → Qualité → Valider
// ─────────────────────────────────────────────────────────────────────────────

import React, { useState, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  Animated, ActivityIndicator, TextInput, Vibration,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Spacing, Radius, Shadow } from '../../constants/theme';
import { Icon } from '../../components/ui/Icon';
import { useAgent } from '../../context/AgentContext';
import { validateRequest, rejectRequest, calculatePoints } from '../../services/api';
import type { QualityLevel, RecyclingRequest } from '../../constants/types';

type Step = 'select' | 'scan' | 'weight' | 'quality' | 'confirm' | 'success';

const QUALITY_OPTS: { v: QualityLevel; icon: any; label: string; desc: string; bg: string; color: string }[] = [
  { v:'mauvais', icon:'quality-bad',  label:'Mauvais',  desc:'Déchet contaminé ou mal trié',         bg:Colors.redLight,     color:Colors.red },
  { v:'moyen',   icon:'quality-ok',   label:'Moyen',    desc:'Tri acceptable, quelques impuretés',   bg:Colors.amberLight,   color:'#854F0B' },
  { v:'bon',     icon:'quality-good', label:'Bon',      desc:'Tri exemplaire — déchet propre',        bg:Colors.greenLight,   color:Colors.green },
];

export default function AgentScanScreen() {
  const { queue, removeFromQueue, showToast, agent } = useAgent();
  const [step, setStep]       = useState<Step>('select');
  const [request, setRequest] = useState<RecyclingRequest | null>(null);
  const [weightKg, setWeight] = useState('');
  const [quality, setQuality] = useState<QualityLevel | null>(null);
  const [validating, setVal]  = useState(false);
  const [result, setResult]   = useState<{ points: number; newBalance: number } | null>(null);
  const [manualCode, setManual] = useState('');

  const scanAnim    = useRef(new Animated.Value(0)).current;
  const successScale= useRef(new Animated.Value(0)).current;

  const startScan = () => {
    Animated.loop(Animated.sequence([
      Animated.timing(scanAnim, { toValue: 1, duration: 1400, useNativeDriver: true }),
      Animated.timing(scanAnim, { toValue: 0, duration: 1400, useNativeDriver: true }),
    ])).start();
  };

  const handleSelect = (req: RecyclingRequest) => {
    setRequest(req); setStep('scan'); startScan();
  };

  // Simule le scan QR (en production : expo-barcode-scanner)
  const handleSimulateScan = () => {
    setTimeout(() => {
      if (!request) return;
      Vibration.vibrate(80);
      scanAnim.stopAnimation();
      setStep('weight');
    }, 1800);
  };

  const handleManual = () => {
    if (manualCode === request?.qrCode || manualCode.length > 4) {
      Vibration.vibrate(80); scanAnim.stopAnimation(); setStep('weight');
    } else { showToast('error', 'Code QR invalide.'); }
  };

  const handleValidate = async () => {
    if (!request || !quality || !weightKg) return;
    setVal(true);
    const res = await validateRequest({
      requestId: request.id, agentId: agent?.id || '',
      quality, weightKg: parseFloat(weightKg), qrCodeMatch: true,
    });
    setVal(false);
    if (res.success) {
      setResult({ points: res.pointsAwarded, newBalance: res.newBalance });
      removeFromQueue(request.id);
      setStep('success');
      successScale.setValue(0);
      Animated.spring(successScale, { toValue: 1, tension: 58, friction: 7, useNativeDriver: true }).start();
      Vibration.vibrate([0, 80, 60, 120]);
    } else { showToast('error', res.error || 'Erreur lors de la validation.'); setStep('select'); }
  };

  const handleReject = async () => {
    if (!request) return;
    await rejectRequest(request.id, 'Déchet non conforme');
    removeFromQueue(request.id);
    showToast('info', `Demande ${request.id} rejetée.`);
    reset();
  };

  const reset = () => { setStep('select'); setRequest(null); setWeight(''); setQuality(null); setResult(null); setManual(''); successScale.setValue(0); };

  const scanY = scanAnim.interpolate({ inputRange: [0, 1], outputRange: [-90, 90] });
  const pending = queue.filter(r => r.status === 'en_attente' || r.status === 'en_cours');

  // ── SÉLECTION ──────────────────────────────────────────────────────────────
  if (step === 'select') return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <View style={s.pageHeader}>
        <Icon name="scan-qr" size={22} color={Colors.primary} />
        <Text style={s.pageTitle}>Choisir une demande</Text>
      </View>
      {pending.length === 0 ? (
        <View style={s.empty}><Icon name="check" size={48} color={Colors.primaryLight} animated /><Text style={s.emptyTitle}>File vide</Text><Text style={s.emptyDesc}>Toutes les demandes ont été traitées.</Text></View>
      ) : (
        <ScrollView contentContainerStyle={{ padding: Spacing.md, paddingBottom: 32 }}>
          <Text style={s.queueLabel}>{pending.length} demande(s) à valider</Text>
          {pending.map(req => (
            <TouchableOpacity key={req.id} style={[s.selectCard, req.status === 'en_cours' && s.selectCardUrgent]} onPress={() => handleSelect(req)} activeOpacity={0.8}>
              <View style={s.selectIcon}><Icon name={{ plastique:'plastic', metal:'metal', verre:'glass', autre:'other-waste' }[req.wasteType] as any} size={22} color={Colors.primary} /></View>
              <View style={s.selectInfo}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={s.selectUser}>{req.userId}</Text>
                  {req.status === 'en_cours' && <View style={s.urgentBadge}><Icon name="alert" size={10} color={Colors.amber} /><Text style={s.urgentTxt}>En cours</Text></View>}
                </View>
                <Text style={s.selectType}>{req.wasteType} · {req.estimatedKg}kg · {req.mode === 'depot' ? 'Dépôt' : 'Collecte'}</Text>
                <View style={s.selectMeta}><Icon name="location" size={11} color={Colors.textMuted} /><Text style={s.selectAddr}>{req.location || '–'}</Text><Icon name="timer" size={11} color={Colors.blue} /><Text style={s.selectTime}>{req.time}</Text></View>
              </View>
              <View style={[s.modePill, req.mode === 'depot' ? s.modeDepot : s.modeCollect]}>
                <Icon name={req.mode === 'depot' ? 'location' : 'home'} size={11} color={req.mode === 'depot' ? Colors.green : Colors.blue} />
                <Text style={[s.modeTxt, { color: req.mode === 'depot' ? Colors.green : Colors.blue }]}>{req.mode === 'depot' ? 'Dépôt' : 'Collecte'}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}
    </SafeAreaView>
  );

  // ── SCANNER QR ─────────────────────────────────────────────────────────────
  if (step === 'scan') return (
    <View style={s.scanScreen}>
      <View style={s.scanTopBar}>
        <TouchableOpacity onPress={reset} style={s.backBtn}><Icon name="back" size={20} color={Colors.white} /></TouchableOpacity>
        <Text style={s.scanTitle}>Scanner le QR code</Text>
        <View style={{ width: 40 }} />
      </View>
      <View style={s.scanArea}>
        <View style={s.scanFrame}>
          {['TL','TR','BL','BR'].map(c => <View key={c} style={[s.corner, s[`c${c}` as keyof typeof s] as any]} />)}
          <Animated.View style={[s.scanLine, { transform: [{ translateY: scanY }] }]} />
          <Icon name="scan-qr" size={60} color="rgba(255,255,255,0.06)" />
        </View>
        {request && (
          <View style={s.scanInfo}>
            <Icon name={{ plastique:'plastic', metal:'metal', verre:'glass', autre:'other-waste' }[request.wasteType] as any} size={16} color={Colors.amber} />
            <Text style={s.scanInfoTxt}>{request.wasteType} · {request.userId} · {request.time}</Text>
          </View>
        )}
      </View>
      <View style={s.scanFooter}>
        <View style={s.manualRow}>
          <Icon name="scan-qr" size={16} color="rgba(255,255,255,0.5)" />
          <TextInput style={s.manualInput} placeholder="Saisir le code manuellement" placeholderTextColor="rgba(255,255,255,0.3)" value={manualCode} onChangeText={setManual} />
          <TouchableOpacity onPress={handleManual} style={s.manualBtn}><Icon name="check" size={16} color={Colors.white} /></TouchableOpacity>
        </View>
        <TouchableOpacity style={s.simulateBtn} onPress={handleSimulateScan}>
          <ActivityIndicator color={Colors.white} size="small" /><Text style={s.simulateBtnTxt}>Simuler scan (démo)</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  // ── SAISIE DU POIDS ────────────────────────────────────────────────────────
  if (step === 'weight') return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <View style={s.pageHeader}>
        <TouchableOpacity onPress={reset}><Icon name="back" size={20} color={Colors.textDark} /></TouchableOpacity>
        <Text style={s.pageTitle}>Peser les déchets</Text>
        <View style={{ width: 24 }} />
      </View>
      <View style={s.weightScreen}>
        <View style={s.qrValidated}>
          <Icon name="check" size={18} color={Colors.green} animated />
          <Text style={s.qrValidatedTxt}>QR Code validé · {request?.qrCode}</Text>
        </View>
        <View style={s.weightCard}>
          <Icon name="weight" size={40} color={Colors.primary} animated />
          <Text style={s.weightTitle}>Poids réel collecté</Text>
          <Text style={s.weightSub}>Estimé par l'utilisateur : {request?.estimatedKg || 0} kg</Text>
          <View style={s.weightInputRow}>
            <TextInput style={s.weightInput} placeholder="0.0" placeholderTextColor={Colors.textLight} keyboardType="decimal-pad" value={weightKg} onChangeText={setWeight} autoFocus />
            <Text style={s.weightUnit}>kg</Text>
          </View>
          <View style={s.quickWeights}>
            {[0.5, 1.0, 1.5, 2.0, 3.0].map(w => (
              <TouchableOpacity key={w} style={[s.quickBtn, weightKg === String(w) && s.quickBtnActive]} onPress={() => setWeight(String(w))}>
                <Text style={[s.quickBtnTxt, weightKg === String(w) && s.quickBtnTxtActive]}>{w} kg</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
        <TouchableOpacity style={[s.btnNext, !weightKg && { opacity: 0.4 }]} onPress={() => weightKg ? setStep('quality') : null} disabled={!weightKg}>
          <Icon name="next" size={18} color={Colors.white} />
          <Text style={s.btnNextTxt}>Évaluer la qualité</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );

  // ── QUALITÉ ────────────────────────────────────────────────────────────────
  if (step === 'quality') return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <View style={s.pageHeader}>
        <TouchableOpacity onPress={() => setStep('weight')}><Icon name="back" size={20} color={Colors.textDark} /></TouchableOpacity>
        <Text style={s.pageTitle}>Évaluer la qualité</Text>
        <View style={{ width: 24 }} />
      </View>
      <ScrollView contentContainerStyle={{ padding: Spacing.md, paddingBottom: 40 }}>
        <View style={s.wasteInfo}>
          <Icon name={{ plastique:'plastic', metal:'metal', verre:'glass', autre:'other-waste' }[request?.wasteType || 'autre'] as any} size={40} color={Colors.primary} />
          <View>
            <Text style={s.wasteInfoType}>{request?.wasteType} · {weightKg} kg</Text>
            <Text style={s.wasteInfoUser}>Soumis par : {request?.userId}</Text>
          </View>
        </View>
        <Text style={s.qualityQ}>Évaluez la qualité du tri :</Text>
        {QUALITY_OPTS.map(opt => (
          <TouchableOpacity key={opt.v} style={[s.qualityBtn, { backgroundColor: opt.bg }, quality === opt.v && { borderWidth: 3, borderColor: opt.color }]} onPress={() => setQuality(opt.v)} activeOpacity={0.8}>
            <Icon name={opt.icon} size={28} color={opt.color} animated={quality === opt.v} />
            <View style={{ flex: 1 }}>
              <Text style={[s.qualityBtnLabel, { color: opt.color }]}>{opt.label}</Text>
              <Text style={[s.qualityBtnDesc, { color: opt.color }]}>{opt.desc}</Text>
            </View>
            {quality === opt.v && <Icon name="check" size={20} color={opt.color} />}
          </TouchableOpacity>
        ))}
        {quality && (
          <View style={s.ptsPreview}>
            <Icon name="star" size={16} color={Colors.amber} />
            <Text style={s.ptsPrevTxt}>Points estimés : ~{calculatePoints({ mode: request?.mode || 'depot', quality, weightKg: parseFloat(weightKg)||0, actionsLast30Days:12, streak:7 })} EcoPoints</Text>
          </View>
        )}
        <TouchableOpacity style={[s.btnValidate, !quality && { opacity: 0.4 }]} onPress={() => quality && setStep('confirm')} disabled={!quality}>
          <Icon name="check" size={18} color={Colors.white} /><Text style={s.btnValidateTxt}>Confirmer la qualité</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );

  // ── CONFIRMATION ───────────────────────────────────────────────────────────
  if (step === 'confirm') return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <View style={s.pageHeader}>
        <TouchableOpacity onPress={() => setStep('quality')}><Icon name="back" size={20} color={Colors.textDark} /></TouchableOpacity>
        <Text style={s.pageTitle}>Confirmation finale</Text>
        <View style={{ width: 24 }} />
      </View>
      <View style={s.confirmScreen}>
        <View style={s.summCard}>
          {[
            { label:'Utilisateur', value: request?.userId || '', icon:'profile' },
            { label:'Type', value: request?.wasteType || '', icon:'plastic' },
            { label:'Poids réel pesé', value: `${weightKg} kg`, icon:'weight' },
            { label:'Qualité évaluée', value: quality || '', icon:'quality-good' },
            { label:'Mode', value: request?.mode === 'depot' ? 'Dépôt' : 'Collecte', icon:'location' },
            { label:'Points à créditer', value: `~${calculatePoints({ mode: request?.mode || 'depot', quality:quality!, weightKg: parseFloat(weightKg)||0, actionsLast30Days:12, streak:7 })} pts`, icon:'star', hl: true },
          ].map(row => (
            <View key={row.label} style={s.summRow}>
              <Icon name={row.icon as any} size={15} color={row.hl ? Colors.primary : Colors.textMuted} />
              <Text style={s.summLbl}>{row.label}</Text>
              <Text style={[s.summVal, row.hl && { color: Colors.primary, fontWeight: '800' }]}>{row.value}</Text>
            </View>
          ))}
        </View>
        <View style={{ flex: 1 }} />
        <TouchableOpacity style={s.btnValidate} onPress={handleValidate} disabled={validating}>
          {validating ? <ActivityIndicator color={Colors.white} /> : (
            <><Icon name="check" size={20} color={Colors.white} /><Text style={s.btnValidateTxt}>Valider définitivement</Text></>
          )}
        </TouchableOpacity>
        <TouchableOpacity style={s.btnReject} onPress={handleReject}>
          <Icon name="rejected" size={16} color={Colors.red} /><Text style={s.btnRejectTxt}>Rejeter la demande</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );

  // ── SUCCÈS ─────────────────────────────────────────────────────────────────
  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <View style={s.successScreen}>
        <Animated.View style={[s.successCard, { transform: [{ scale: successScale }] }]}>
          <Icon name="check" size={56} color={Colors.green} bounce />
          <Text style={s.successTitle}>Demande validée !</Text>
          {result && (
            <>
              <Text style={s.successPts}>+{result.points} EcoPoints</Text>
              <Text style={s.successSub}>crédités sur le compte de {request?.userId}</Text>
            </>
          )}
          <View style={s.successDetails}>
            {[['Poids validé', `${weightKg} kg`],['Qualité', quality || ''],['Nouveau solde', `${result?.newBalance || 0} pts`]].map(([l,v]) => (
              <View key={l} style={s.successRow}>
                <Text style={s.successLbl}>{l}</Text>
                <Text style={[s.successVal, l==='Nouveau solde'&&{color:Colors.primary,fontWeight:'700'}]}>{v}</Text>
              </View>
            ))}
          </View>
        </Animated.View>
        <TouchableOpacity style={s.btnNext} onPress={reset}>
          <Icon name="scan-qr" size={18} color={Colors.white} />
          <Text style={s.btnNextTxt}>Valider une autre demande</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe:          { flex: 1, backgroundColor: Colors.background },
  pageHeader:    { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: Colors.white, padding: Spacing.md, borderBottomWidth: 1, borderBottomColor: Colors.border },
  pageTitle:     { fontSize: 17, fontWeight: '700', color: Colors.textDark },
  empty:         { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.xl },
  emptyTitle:    { fontSize: 18, fontWeight: '700', color: Colors.textDark, marginTop: Spacing.sm },
  emptyDesc:     { fontSize: 14, color: Colors.textMuted, textAlign: 'center', marginTop: 4 },
  queueLabel:    { fontSize: 12, fontWeight: '700', color: Colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: Spacing.sm },
  selectCard:    { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.white, borderRadius: Radius.md, padding: Spacing.md, marginBottom: 8, gap: Spacing.sm, ...Shadow.sm },
  selectCardUrgent:{ borderLeftWidth: 3, borderLeftColor: Colors.amber },
  selectIcon:    { width: 44, height: 44, borderRadius: Radius.sm, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  selectInfo:    { flex: 1 },
  selectUser:    { fontSize: 13, fontWeight: '700', color: Colors.textDark },
  selectType:    { fontSize: 11, color: Colors.textMuted, textTransform: 'capitalize', marginTop: 1 },
  selectMeta:    { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 },
  selectAddr:    { fontSize: 10, color: Colors.textMuted, flex: 1 },
  selectTime:    { fontSize: 10, fontWeight: '600', color: Colors.blue },
  urgentBadge:   { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: Colors.amberLight, borderRadius: Radius.full, paddingHorizontal: 6, paddingVertical: 2 },
  urgentTxt:     { fontSize: 9, fontWeight: '700', color: '#854F0B' },
  modePill:      { flexDirection: 'row', alignItems: 'center', gap: 3, borderRadius: Radius.full, paddingHorizontal: 8, paddingVertical: 3 },
  modeDepot:     { backgroundColor: Colors.greenLight },
  modeCollect:   { backgroundColor: Colors.primaryLight },
  modeTxt:       { fontSize: 10, fontWeight: '600' },
  scanScreen:    { flex: 1, backgroundColor: '#0a0a14' },
  scanTopBar:    { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: Spacing.md, paddingTop: 60, backgroundColor: 'rgba(0,0,0,0.6)' },
  backBtn:       { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
  scanTitle:     { color: Colors.white, fontSize: 16, fontWeight: '700' },
  scanArea:      { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.lg },
  scanFrame:     { width: 240, height: 240, position: 'relative', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  corner:        { position: 'absolute', width: 32, height: 32, borderColor: Colors.amber, borderWidth: 3 },
  cTL: { top: 0, left: 0, borderRightWidth: 0, borderBottomWidth: 0 },
  cTR: { top: 0, right: 0, borderLeftWidth: 0, borderBottomWidth: 0 },
  cBL: { bottom: 0, left: 0, borderRightWidth: 0, borderTopWidth: 0 },
  cBR: { bottom: 0, right: 0, borderLeftWidth: 0, borderTopWidth: 0 },
  scanLine:      { position: 'absolute', left: 0, right: 0, height: 2, backgroundColor: 'rgba(240,165,0,0.85)' },
  scanInfo:      { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: Radius.full, paddingHorizontal: Spacing.md, paddingVertical: 6 },
  scanInfoTxt:   { color: 'rgba(255,255,255,0.75)', fontSize: 12, textTransform: 'capitalize' },
  scanFooter:    { padding: Spacing.lg, paddingBottom: 48, gap: Spacing.sm },
  manualRow:     { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: Radius.md, paddingHorizontal: Spacing.md, height: 46, gap: Spacing.sm },
  manualInput:   { flex: 1, color: Colors.white, fontSize: 14 },
  manualBtn:     { padding: 4 },
  simulateBtn:   { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.sm, backgroundColor: Colors.primary, borderRadius: Radius.md, height: 50, ...Shadow.primary },
  simulateBtnTxt:{ color: Colors.white, fontSize: 14, fontWeight: '700' },
  weightScreen:  { flex: 1, padding: Spacing.md, justifyContent: 'center' },
  qrValidated:   { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, backgroundColor: Colors.greenLight, borderRadius: Radius.sm, padding: Spacing.sm + 4, marginBottom: Spacing.lg },
  qrValidatedTxt:{ fontSize: 13, fontWeight: '700', color: Colors.green },
  weightCard:    { backgroundColor: Colors.white, borderRadius: Radius.xl, padding: Spacing.xl, alignItems: 'center', gap: Spacing.sm, ...Shadow.md, marginBottom: Spacing.lg },
  weightTitle:   { fontSize: 20, fontWeight: '800', color: Colors.textDark },
  weightSub:     { fontSize: 13, color: Colors.textMuted },
  weightInputRow:{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginVertical: Spacing.sm },
  weightInput:   { fontSize: 52, fontWeight: '800', color: Colors.primary, minWidth: 120, textAlign: 'center' },
  weightUnit:    { fontSize: 22, fontWeight: '600', color: Colors.textMuted, marginTop: 10 },
  quickWeights:  { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  quickBtn:      { paddingHorizontal: 14, paddingVertical: 6, borderRadius: Radius.full, borderWidth: 1.5, borderColor: Colors.border },
  quickBtnActive:{ backgroundColor: Colors.primary, borderColor: Colors.primary },
  quickBtnTxt:   { fontSize: 13, color: Colors.textMuted, fontWeight: '600' },
  quickBtnTxtActive:{ color: Colors.white },
  btnNext:       { flexDirection: 'row', gap: 8, backgroundColor: Colors.primary, borderRadius: Radius.md, height: 52, alignItems: 'center', justifyContent: 'center', ...Shadow.primary },
  btnNextTxt:    { color: Colors.white, fontSize: 16, fontWeight: '700' },
  wasteInfo:     { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, backgroundColor: Colors.white, borderRadius: Radius.md, padding: Spacing.md, marginBottom: Spacing.md, ...Shadow.sm },
  wasteInfoType: { fontSize: 15, fontWeight: '700', color: Colors.textDark, textTransform: 'capitalize' },
  wasteInfoUser: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  qualityQ:      { fontSize: 15, fontWeight: '700', color: Colors.textDark, marginBottom: Spacing.sm },
  qualityBtn:    { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, borderRadius: Radius.md, padding: Spacing.md, marginBottom: 8, borderWidth: 2, borderColor: 'transparent' },
  qualityBtnLabel:{ fontSize: 16, fontWeight: '800' },
  qualityBtnDesc: { fontSize: 12, marginTop: 2, opacity: 0.85 },
  ptsPreview:    { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: Colors.amberLight, borderRadius: Radius.sm, padding: Spacing.sm + 4, marginBottom: Spacing.md },
  ptsPrevTxt:    { fontSize: 13, fontWeight: '600', color: '#854F0B' },
  btnValidate:   { flexDirection: 'row', gap: 8, backgroundColor: Colors.primary, borderRadius: Radius.md, height: 54, alignItems: 'center', justifyContent: 'center', ...Shadow.primary },
  btnValidateTxt:{ color: Colors.white, fontSize: 16, fontWeight: '700' },
  confirmScreen: { flex: 1, padding: Spacing.md },
  summCard:      { backgroundColor: Colors.white, borderRadius: Radius.md, padding: Spacing.md, ...Shadow.sm },
  summRow:       { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.background },
  summLbl:       { flex: 1, fontSize: 13, color: Colors.textMuted, textTransform: 'capitalize' },
  summVal:       { fontSize: 14, fontWeight: '600', color: Colors.textDark, textTransform: 'capitalize' },
  btnReject:     { flexDirection: 'row', gap: 8, borderWidth: 1.5, borderColor: Colors.redLight, borderRadius: Radius.md, height: 44, alignItems: 'center', justifyContent: 'center', marginTop: Spacing.sm },
  btnRejectTxt:  { color: Colors.red, fontSize: 14, fontWeight: '600' },
  successScreen: { flex: 1, padding: Spacing.md, justifyContent: 'center', backgroundColor: Colors.background },
  successCard:   { backgroundColor: Colors.white, borderRadius: Radius.xl, padding: Spacing.xl, alignItems: 'center', marginBottom: Spacing.lg, ...Shadow.md },
  successTitle:  { fontSize: 24, fontWeight: '800', color: Colors.textDark, marginTop: Spacing.sm },
  successPts:    { fontSize: 38, fontWeight: '800', color: Colors.green },
  successSub:    { fontSize: 13, color: Colors.textMuted, marginTop: 4, marginBottom: Spacing.md, textAlign: 'center' },
  successDetails:{ width: '100%', gap: 2 },
  successRow:    { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: Colors.background },
  successLbl:    { fontSize: 13, color: Colors.textMuted },
  successVal:    { fontSize: 13, fontWeight: '600', color: Colors.textDark, textTransform: 'capitalize' },
});
