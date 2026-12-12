import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  Modal, ScrollView, ActivityIndicator, TextInput, Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Spacing, Radius, Shadow } from '../../constants/theme';
import { Icon } from '../../components/ui/Icon';
import { useUser } from '../../context/UserContext';
import { getRewards, redeemReward, getPartnerStores, requestCashout } from '../../services/api';
import type { Reward, PartnerStore } from '../../constants/types';

const CATS = ["Tous", "Bons d'achat", "Services", "Produits physiques", "Don caritatif", "Cashback"];

// ── Taux de conversion EcoPoints → FCFA ──────────────────────────────────────
// 1 EcoPoint = 0.7 FCFA en retrait Mobile Money (vs 1 FCFA en bon d'achat)
const CASH_RATE = 0.7;
const MIN_WITHDRAW = 100; // points minimum pour un retrait

// Étapes du flux de retrait
type WithdrawStep = 'amount' | 'summary' | 'phone' | 'done';

export default function RewardsScreen() {
  const { user, addPoints, showToast } = useUser();
  const [rewards, setRewards]   = useState<Reward[]>([]);
  const [cat, setCat]           = useState('Tous');
  const [loading, setLoading]   = useState(true);
  const [selected, setSelected] = useState<Reward | null>(null);
  const [confirming, setConf]   = useState(false);

  // Services : crédit téléphonique
  const [phone, setPhone]           = useState('');
  const [phoneError, setPhoneError] = useState('');

  // Bons d'achat : choix du supermarché
  const [stores, setStores]               = useState<PartnerStore[]>([]);
  const [storesLoading, setStoresLoading] = useState(false);
  const [storeId, setStoreId]             = useState<string | null>(null);

  // ── Retrait Mobile Money ────────────────────────────────────────────────────
  const [withdrawOpen, setWithdrawOpen]   = useState(false);
  const [withdrawStep, setWithdrawStep]   = useState<WithdrawStep>('amount');
  const [withdrawPoints, setWithdrawPoints] = useState('');
  const [withdrawPointsError, setWithdrawPointsError] = useState('');
  const [withdrawPhone, setWithdrawPhone] = useState('');
  const [withdrawPhoneError, setWithdrawPhoneError]   = useState('');
  const [withdrawName, setWithdrawName]   = useState('');
  const [withdrawNameError, setWithdrawNameError]     = useState('');
  const [withdrawOperator, setWithdrawOperator] = useState<'orange' | 'mtn' | null>(null);
  const [withdrawLoading, setWithdrawLoading] = useState(false);

  useEffect(() => { getRewards().then(r => { setRewards(r); setLoading(false); }); }, []);

  useEffect(() => {
    if (!selected) return;
    if (selected.category === 'Services') {
      setPhone(user?.phone || '');
      setPhoneError('');
    }
    if (selected.category === "Bons d'achat") {
      setStoreId(null);
      setStoresLoading(true);
      getPartnerStores().then(s => { setStores(s); setStoresLoading(false); });
    }
  }, [selected]);

  const filtered  = cat === 'Tous' ? rewards : rewards.filter(r => r.category === cat);
  const canAfford = (r: Reward) => (user?.totalPoints ?? 0) >= r.pointsCost;
  const isLocked  = (r: Reward) => (user?.level ?? 0) < r.minLevel;
  const isPhoneValid = (p: string) => /^(\+237)?6\d{8}$/.test(p.replace(/\s/g, ''));

  const closeModal = () => {
    setSelected(null); setPhone(''); setPhoneError(''); setStoreId(null); setStores([]);
  };

  const handleRedeem = async () => {
    if (!selected) return;
    if (selected.category === 'Services') {
      if (!isPhoneValid(phone)) { setPhoneError('Numéro invalide. Format : 6XXXXXXXX'); return; }
    }
    if (selected.category === "Bons d'achat" && !storeId) {
      showToast('error', 'Veuillez choisir un supermarché.'); return;
    }
    setConf(true);
    const res = await redeemReward(selected.id, {
      phoneNumber: selected.category === 'Services' ? phone.replace(/\s/g, '') : undefined,
      storeId:     selected.category === "Bons d'achat" ? storeId || undefined : undefined,
    });
    setConf(false);
    if (res.success) {
      addPoints(-selected.pointsCost);
      showToast('success', res.info || `${selected.name} obtenu !`);
      closeModal();
    } else {
      showToast('error', res.error || "Erreur lors de l'échange.");
    }
  };

  // ── Helpers retrait ─────────────────────────────────────────────────────────
  const parsedPoints   = parseInt(withdrawPoints, 10) || 0;
  const fcfaAmount     = Math.floor(parsedPoints * CASH_RATE);
  const userPoints     = user?.totalPoints ?? 0;

  const openWithdraw = () => {
    setWithdrawOpen(true);
    setWithdrawStep('amount');
    setWithdrawPoints('');
    setWithdrawPointsError('');
    setWithdrawPhone(user?.phone || '');
    setWithdrawPhoneError('');
    setWithdrawName('');
    setWithdrawNameError('');
    setWithdrawOperator(null);
  };

  const closeWithdraw = () => { setWithdrawOpen(false); };

  const handleWithdrawNextFromAmount = () => {
    if (!parsedPoints || parsedPoints < MIN_WITHDRAW) {
      setWithdrawPointsError(`Minimum ${MIN_WITHDRAW} EcoPoints requis.`); return;
    }
    if (parsedPoints > userPoints) {
      setWithdrawPointsError(`Vous n'avez que ${userPoints} EcoPoints.`); return;
    }
    setWithdrawPointsError('');
    setWithdrawStep('summary');
  };

  const handleWithdrawNextFromSummary = () => setWithdrawStep('phone');

  const handleWithdrawConfirm = async () => {
    let valid = true;
    if (!isPhoneValid(withdrawPhone)) { setWithdrawPhoneError('Numéro invalide. Format : 6XXXXXXXX'); valid = false; }
    if (!withdrawName.trim()) { setWithdrawNameError('Veuillez saisir le nom de votre compte.'); valid = false; }
    if (!withdrawOperator) { showToast('error', 'Veuillez sélectionner un opérateur.'); valid = false; }
    if (!valid) return;

    setWithdrawLoading(true);
    // Appel API retrait
    try {
      const res = await requestCashout({
        points:      parsedPoints,
        phoneNumber: withdrawPhone.replace(/\s/g, ''),
        accountName: withdrawName.trim(),
        operator:    withdrawOperator!,
      });
      setWithdrawLoading(false);
      if (res.success) {
        addPoints(-parsedPoints);
        setWithdrawStep('done');
      } else {
        showToast('error', res.error || 'Erreur lors du retrait.');
      }
    } catch {
      setWithdrawLoading(false);
      showToast('error', 'Erreur réseau. Réessayez.');
    }
  };

  // ── Rendu de l'étape "Saisir le montant" ────────────────────────────────────
  const renderWithdrawAmount = () => (
    <ScrollView contentContainerStyle={s.wContent} showsVerticalScrollIndicator={false}>
      <View style={s.wEmojiBox}><Text style={{ fontSize: 42 }}>💸</Text></View>
      <Text style={s.wTitle}>Convertir en argent</Text>
      <Text style={s.wSubtitle}>
        Transformez vos EcoPoints en FCFA, transférés directement sur votre Mobile Money.
      </Text>

      {/* Taux info */}
      <View style={s.rateBox}>
        <View style={s.rateRow}>
          <Text style={s.rateLbl}>Taux de conversion</Text>
          <Text style={s.rateVal}>1 pt = {CASH_RATE} FCFA</Text>
        </View>
        <View style={s.rateDivider} />
        <View style={s.rateRow}>
          <Text style={s.rateLbl}>Solde disponible</Text>
          <Text style={[s.rateVal, { color: Colors.primary }]}>{userPoints.toLocaleString('fr-FR')} pts</Text>
        </View>
        <View style={s.rateDivider} />
        <View style={s.rateRow}>
          <Text style={s.rateLbl}>Montant minimum</Text>
          <Text style={s.rateVal}>{MIN_WITHDRAW} pts</Text>
        </View>
      </View>

      {/* Saisie des points */}
      <View style={s.fieldBlock}>
        <Text style={s.fieldLabel}>EcoPoints à convertir</Text>
        <TextInput
          style={[s.input, withdrawPointsError ? s.inputError : null]}
          value={withdrawPoints}
          onChangeText={t => { setWithdrawPoints(t.replace(/[^0-9]/g, '')); setWithdrawPointsError(''); }}
          placeholder={`Min. ${MIN_WITHDRAW} pts`}
          keyboardType="number-pad"
          placeholderTextColor={Colors.textLight}
        />
        {withdrawPointsError
          ? <Text style={s.fieldError}>{withdrawPointsError}</Text>
          : parsedPoints > 0
            ? <Text style={s.fieldHint}>Vous recevrez <Text style={{ fontWeight: '700', color: Colors.primary }}>{fcfaAmount.toLocaleString('fr-FR')} FCFA</Text></Text>
            : null
        }
      </View>

      {/* Aperçu dynamique */}
      {parsedPoints >= MIN_WITHDRAW && parsedPoints <= userPoints && (
        <View style={s.previewBox}>
          <Text style={s.previewLabel}>Vous recevrez</Text>
          <Text style={s.previewAmount}>{fcfaAmount.toLocaleString('fr-FR')} FCFA</Text>
          <Text style={s.previewSub}>Solde après : {(userPoints - parsedPoints).toLocaleString('fr-FR')} pts</Text>
        </View>
      )}

      <TouchableOpacity style={s.btnConfirm} onPress={handleWithdrawNextFromAmount}>
        <Text style={s.btnConfirmTxt}>Continuer</Text>
      </TouchableOpacity>
      <TouchableOpacity style={s.btnCancel} onPress={closeWithdraw}>
        <Text style={s.btnCancelTxt}>Annuler</Text>
      </TouchableOpacity>
    </ScrollView>
  );

  // ── Rendu de l'étape "Récapitulatif" ────────────────────────────────────────
  const renderWithdrawSummary = () => (
    <ScrollView contentContainerStyle={s.wContent} showsVerticalScrollIndicator={false}>
      <View style={s.wEmojiBox}><Text style={{ fontSize: 42 }}>📋</Text></View>
      <Text style={s.wTitle}>Récapitulatif</Text>
      <Text style={s.wSubtitle}>Vérifiez les détails avant de continuer.</Text>

      <View style={s.summaryBox}>
        <View style={s.summaryRow}>
          <Text style={s.summaryLbl}>EcoPoints dépensés</Text>
          <Text style={s.summaryVal}>{parsedPoints.toLocaleString('fr-FR')} pts</Text>
        </View>
        <View style={s.summaryDivider} />
        <View style={s.summaryRow}>
          <Text style={s.summaryLbl}>Montant à recevoir</Text>
          <Text style={[s.summaryVal, { color: Colors.primary, fontSize: 20 }]}>{fcfaAmount.toLocaleString('fr-FR')} FCFA</Text>
        </View>
        <View style={s.summaryDivider} />
        <View style={s.summaryRow}>
          <Text style={s.summaryLbl}>Solde restant</Text>
          <Text style={s.summaryVal}>{(userPoints - parsedPoints).toLocaleString('fr-FR')} pts</Text>
        </View>
      </View>

      <View style={s.noticeBox}>
        <Text style={s.noticeTxt}>
          💡 Le taux appliqué est de {CASH_RATE} FCFA par EcoPoint. Un bon d'achat vous offrirait 1 FCFA/pt — le retrait est légèrement inférieur mais disponible immédiatement sur votre Mobile Money.
        </Text>
      </View>

      <TouchableOpacity style={s.btnConfirm} onPress={handleWithdrawNextFromSummary}>
        <Text style={s.btnConfirmTxt}>Confirmer le montant</Text>
      </TouchableOpacity>
      <TouchableOpacity style={s.btnCancel} onPress={() => setWithdrawStep('amount')}>
        <Text style={s.btnCancelTxt}>Modifier</Text>
      </TouchableOpacity>
    </ScrollView>
  );

  // ── Rendu de l'étape "Numéro de téléphone" ──────────────────────────────────
  const renderWithdrawPhone = () => (
    <ScrollView contentContainerStyle={s.wContent} showsVerticalScrollIndicator={false}>
      <View style={s.wEmojiBox}><Text style={{ fontSize: 42 }}>📲</Text></View>
      <Text style={s.wTitle}>Infos de réception</Text>
      <Text style={s.wSubtitle}>Sur quel numéro Mobile Money souhaitez-vous recevoir vos {fcfaAmount.toLocaleString('fr-FR')} FCFA ?</Text>

      {/* Choix opérateur */}
      <View style={s.fieldBlock}>
        <Text style={s.fieldLabel}>Opérateur</Text>
        <View style={s.operatorRow}>
          <TouchableOpacity
            style={[s.operatorBtn, withdrawOperator === 'orange' && s.operatorBtnActive]}
            onPress={() => setWithdrawOperator('orange')}
            activeOpacity={0.8}
          >
            <Text style={s.operatorEmoji}>🟠</Text>
            <Text style={[s.operatorTxt, withdrawOperator === 'orange' && s.operatorTxtActive]}>Orange Money</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[s.operatorBtn, withdrawOperator === 'mtn' && s.operatorBtnActive]}
            onPress={() => setWithdrawOperator('mtn')}
            activeOpacity={0.8}
          >
            <Text style={s.operatorEmoji}>🟡</Text>
            <Text style={[s.operatorTxt, withdrawOperator === 'mtn' && s.operatorTxtActive]}>MTN MoMo</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Numéro */}
      <View style={s.fieldBlock}>
        <Text style={s.fieldLabel}>Numéro {withdrawOperator === 'orange' ? 'Orange Money' : withdrawOperator === 'mtn' ? 'MTN MoMo' : 'Mobile Money'}</Text>
        <TextInput
          style={[s.input, withdrawPhoneError ? s.inputError : null]}
          value={withdrawPhone}
          onChangeText={t => { setWithdrawPhone(t); setWithdrawPhoneError(''); }}
          placeholder="6XXXXXXXX"
          keyboardType="phone-pad"
          placeholderTextColor={Colors.textLight}
        />
        {withdrawPhoneError ? <Text style={s.fieldError}>{withdrawPhoneError}</Text> : (
          <Text style={s.fieldHint}>Entrez le numéro sans indicatif (+237).</Text>
        )}
      </View>

      {/* Nom du compte */}
      <View style={s.fieldBlock}>
        <Text style={s.fieldLabel}>Nom du compte Mobile Money</Text>
        <TextInput
          style={[s.input, withdrawNameError ? s.inputError : null]}
          value={withdrawName}
          onChangeText={t => { setWithdrawName(t); setWithdrawNameError(''); }}
          placeholder="Ex : Jean Dupont"
          placeholderTextColor={Colors.textLight}
          autoCapitalize="words"
        />
        {withdrawNameError ? <Text style={s.fieldError}>{withdrawNameError}</Text> : (
          <Text style={s.fieldHint}>Tel qu'il apparaît sur votre compte Mobile Money.</Text>
        )}
      </View>

      <TouchableOpacity
        style={[s.btnConfirm, withdrawLoading && { opacity: 0.6 }]}
        onPress={handleWithdrawConfirm}
        disabled={withdrawLoading}
      >
        {withdrawLoading
          ? <ActivityIndicator color={Colors.white} />
          : <Text style={s.btnConfirmTxt}>Envoyer {fcfaAmount.toLocaleString('fr-FR')} FCFA</Text>
        }
      </TouchableOpacity>
      <TouchableOpacity style={s.btnCancel} onPress={() => setWithdrawStep('summary')}>
        <Text style={s.btnCancelTxt}>Retour</Text>
      </TouchableOpacity>
    </ScrollView>
  );

  // ── Rendu de l'étape "Succès" ────────────────────────────────────────────────
  const renderWithdrawDone = () => (
    <View style={s.wContent}>
      <View style={[s.wEmojiBox, { backgroundColor: Colors.primaryLight }]}>
        <Text style={{ fontSize: 42 }}>✅</Text>
      </View>
      <Text style={s.wTitle}>Dépôt en cours !</Text>
      <Text style={[s.wSubtitle, { textAlign: 'center' }]}>
        Votre demande de retrait de{' '}
        <Text style={{ fontWeight: '800', color: Colors.primary }}>{fcfaAmount.toLocaleString('fr-FR')} FCFA</Text>
        {' '}vers le{'\n'}
        <Text style={{ fontWeight: '700' }}>{withdrawOperator === 'orange' ? 'Orange Money' : 'MTN MoMo'} {withdrawPhone}</Text>
        {'\n'}({withdrawName})
        {'\n\n'}a bien été soumise. Vous recevrez votre argent sous 5 à 30 minutes.
      </Text>
      <TouchableOpacity style={[s.btnConfirm, { marginTop: Spacing.xl }]} onPress={closeWithdraw}>
        <Text style={s.btnConfirmTxt}>Fermer</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <View style={s.header}>
        <Text style={s.title}>Récompenses</Text>
        <View style={s.headerRight}>
          {/* Bouton retrait rapide */}
          <TouchableOpacity style={s.withdrawBtn} onPress={openWithdraw}>
            <Text style={s.withdrawBtnTxt}>💸 Retrait</Text>
          </TouchableOpacity>
          <View style={s.balanceChip}>
            <Icon name="star" size={14} color={Colors.primary} />
            <Text style={s.balanceTxt}>{user?.totalPoints.toLocaleString('fr-FR')} pts</Text>
          </View>
        </View>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.filterScroll} contentContainerStyle={s.filterContent}>
        {CATS.map(c => (
          <TouchableOpacity key={c} style={[s.chip, cat === c && s.chipActive]} onPress={() => setCat(c)}>
            <Text style={[s.chipTxt, cat === c && s.chipTxtActive]}>{c}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {loading ? (
        <View style={s.loadingBox}><ActivityIndicator color={Colors.primary} size="large" /></View>
      ) : (
        <FlatList
          data={filtered} keyExtractor={r => r.id} numColumns={2}
          contentContainerStyle={s.grid} columnWrapperStyle={s.gridRow}
          renderItem={({ item }) => (
            <TouchableOpacity style={[s.card, isLocked(item) && { opacity: 0.5 }]} onPress={() => setSelected(item)} disabled={isLocked(item)} activeOpacity={0.78}>
              <View style={[s.cardImg, { backgroundColor: item.bgColor }]}>
                <Text style={s.cardEmoji}>{item.emoji}</Text>
              </View>
              <Text style={s.cardName} numberOfLines={2}>{item.name}</Text>
              <Text style={s.cardCat}>{item.category}</Text>
              <View style={[s.ptsBadge, !canAfford(item) && { backgroundColor: Colors.border }]}>
                <Icon name="star" size={9} color={Colors.white} />
                <Text style={s.ptsBadgeTxt}>{item.pointsCost}</Text>
              </View>
              {isLocked(item) && <Text style={s.lockTxt}><Icon name="lock" size={10} color={Colors.textMuted} /> Niv. {item.minLevel}</Text>}
              {!isLocked(item) && !canAfford(item) && <Text style={s.insuffTxt}>Points insuffisants</Text>}
            </TouchableOpacity>
          )}
        />
      )}

      {/* ── Modal récompense normale ─────────────────────────────────────────── */}
      <Modal visible={!!selected} transparent animationType="slide" onRequestClose={closeModal}>
        <View style={s.overlay}>
          <View style={s.sheet}>
            {selected && (
              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.sheetContent}>
                <View style={[s.sheetEmoji, { backgroundColor: selected.bgColor }]}>
                  <Text style={{ fontSize: 42 }}>{selected.emoji}</Text>
                </View>
                <Text style={s.sheetTitle}>Confirmer l'échange ?</Text>
                <Text style={s.sheetName}>{selected.name}</Text>
                <Text style={s.sheetDesc}>{selected.description}</Text>

                <View style={s.sheetInfoBox}>
                  <View style={s.sheetRow}>
                    <Text style={s.sheetLbl}>Coût</Text>
                    <Text style={s.sheetVal}>{selected.pointsCost} pts</Text>
                  </View>
                  <View style={s.sheetDivider} />
                  <View style={s.sheetRow}>
                    <Text style={s.sheetLbl}>Solde après</Text>
                    <Text style={[s.sheetVal, { color: (user?.totalPoints ?? 0) - selected.pointsCost < 0 ? Colors.red : Colors.primary }]}>
                      {(user?.totalPoints ?? 0) - selected.pointsCost} pts
                    </Text>
                  </View>
                </View>

                {/* Services : numéro à recharger */}
                {selected.category === 'Services' && (
                  <View style={s.fieldBlock}>
                    <Text style={s.fieldLabel}>Numéro à recharger</Text>
                    <TextInput
                      style={[s.input, phoneError ? s.inputError : null]}
                      value={phone}
                      onChangeText={t => { setPhone(t); setPhoneError(''); }}
                      placeholder="6XXXXXXXX"
                      keyboardType="phone-pad"
                      placeholderTextColor={Colors.textLight}
                    />
                    {phoneError
                      ? <Text style={s.fieldError}>{phoneError}</Text>
                      : <Text style={s.fieldHint}>SMS de confirmation envoyé sous 2 min.</Text>
                    }
                  </View>
                )}

                {/* Bons d'achat : choix du supermarché */}
                {selected.category === "Bons d'achat" && (
                  <View style={s.fieldBlock}>
                    <Text style={s.fieldLabel}>Choisissez un supermarché partenaire</Text>
                    {storesLoading ? (
                      <ActivityIndicator color={Colors.primary} style={{ marginTop: Spacing.sm }} />
                    ) : (
                      <View style={s.storeList}>
                        {stores.map(st => (
                          <TouchableOpacity
                            key={st.id}
                            style={[s.storeItem, storeId === st.id && s.storeItemActive]}
                            onPress={() => setStoreId(st.id)}
                            activeOpacity={0.75}
                          >
                            <View style={s.storeLogoBox}>
                              <Text style={s.storeEmoji}>{st.logo}</Text>
                            </View>
                            <View style={{ flex: 1 }}>
                              <Text style={s.storeName}>{st.name}</Text>
                              <Text style={s.storeCity}>{st.city}</Text>
                            </View>
                            {storeId === st.id && (
                              <View style={s.storeCheck}>
                                <Icon name="check" size={14} color={Colors.white} />
                              </View>
                            )}
                          </TouchableOpacity>
                        ))}
                      </View>
                    )}
                  </View>
                )}

                <TouchableOpacity
                  style={[s.btnConfirm, (!canAfford(selected) || isLocked(selected)) && { opacity: 0.4 }]}
                  onPress={handleRedeem}
                  disabled={confirming || !canAfford(selected) || isLocked(selected)}
                >
                  {confirming ? <ActivityIndicator color={Colors.white} /> : <Text style={s.btnConfirmTxt}>Confirmer l'échange</Text>}
                </TouchableOpacity>
                <TouchableOpacity style={s.btnCancel} onPress={closeModal}>
                  <Text style={s.btnCancelTxt}>Annuler</Text>
                </TouchableOpacity>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      {/* ── Modal retrait Mobile Money ───────────────────────────────────────── */}
      <Modal visible={withdrawOpen} transparent animationType="slide" onRequestClose={closeWithdraw}>
        <View style={s.overlay}>
          <View style={s.sheet}>
            {withdrawStep === 'amount'  && renderWithdrawAmount()}
            {withdrawStep === 'summary' && renderWithdrawSummary()}
            {withdrawStep === 'phone'   && renderWithdrawPhone()}
            {withdrawStep === 'done'    && renderWithdrawDone()}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe:         { flex: 1, backgroundColor: Colors.background },

  // Header
  header:       { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: Colors.white, paddingHorizontal: Spacing.md, paddingVertical: Spacing.md },
  title:        { fontSize: 22, fontWeight: '800', color: Colors.textDark },
  headerRight:  { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  withdrawBtn:  { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF9C4', borderRadius: Radius.full, paddingHorizontal: 12, paddingVertical: 6, borderWidth: 1, borderColor: '#F0A500' },
  withdrawBtnTxt:{ fontSize: 12, fontWeight: '700', color: '#7A5200' },
  balanceChip:  { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: Colors.primaryLight, borderRadius: Radius.full, paddingHorizontal: Spacing.md, paddingVertical: 6 },
  balanceTxt:   { fontSize: 13, fontWeight: '700', color: Colors.primary },

  // Filtres
  filterScroll:   { backgroundColor: Colors.white, borderBottomWidth: 1, borderBottomColor: Colors.border, flexGrow: 0 },
  filterContent:  { paddingHorizontal: Spacing.md, paddingVertical: 10, gap: 8, alignItems: 'center' },
  chip:           { height: 34, paddingHorizontal: 14, borderRadius: 8, borderWidth: 1.5, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center' },
  chipActive:     { backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipTxt:        { fontSize: 12, fontWeight: '600', color: Colors.textMuted },
  chipTxtActive:  { color: Colors.white, fontWeight: '700' },

  loadingBox:   { flex: 1, alignItems: 'center', justifyContent: 'center' },

  // Grille de récompenses
  grid:         { padding: Spacing.md, paddingBottom: 32 },
  gridRow:      { gap: Spacing.sm, marginBottom: Spacing.sm },
  card:         { flex: 1, backgroundColor: Colors.white, borderRadius: Radius.md, padding: Spacing.sm, ...Shadow.sm },
  cardImg:      { height: 72, borderRadius: Radius.sm, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  cardEmoji:    { fontSize: 32 },
  cardName:     { fontSize: 12, fontWeight: '700', color: Colors.textDark, lineHeight: 16, marginBottom: 2 },
  cardCat:      { fontSize: 10, color: Colors.textMuted, marginBottom: 6 },
  ptsBadge:     { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: Colors.primary, borderRadius: Radius.full, paddingHorizontal: 8, paddingVertical: 2, alignSelf: 'flex-start' },
  ptsBadgeTxt:  { fontSize: 10, fontWeight: '700', color: Colors.white },
  lockTxt:      { fontSize: 10, color: Colors.textMuted, marginTop: 3 },
  insuffTxt:    { fontSize: 9, color: Colors.red, marginTop: 3 },

  // Overlay & sheet
  overlay:      { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet:        { backgroundColor: Colors.white, borderTopLeftRadius: Radius.xl, borderTopRightRadius: Radius.xl, padding: Spacing.xl, paddingBottom: 48, alignItems: 'center', maxHeight: '90%' },
  sheetContent: { alignItems: 'center', width: '100%' },

  // Modal récompense
  sheetEmoji:   { width: 80, height: 80, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.sm },
  sheetTitle:   { fontSize: 20, fontWeight: '800', color: Colors.textDark, marginBottom: Spacing.xs, textAlign: 'center' },
  sheetName:    { fontSize: 16, fontWeight: '600', color: Colors.textDark, marginBottom: Spacing.xs, textAlign: 'center' },
  sheetDesc:    { fontSize: 13, color: Colors.textMuted, textAlign: 'center', lineHeight: 19, marginBottom: Spacing.md },
  sheetInfoBox: { width: '100%', backgroundColor: Colors.background, borderRadius: Radius.md, padding: Spacing.md, marginBottom: Spacing.xs },
  sheetRow:     { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 4 },
  sheetDivider: { height: 1, backgroundColor: Colors.border, marginVertical: 4 },
  sheetLbl:     { fontSize: 14, color: Colors.textMuted },
  sheetVal:     { fontSize: 15, fontWeight: '700', color: Colors.textDark },

  // Supermarché
  storeList:      { width: '100%', gap: Spacing.sm, marginTop: Spacing.xs },
  storeItem:      { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, padding: Spacing.sm, borderRadius: Radius.md, borderWidth: 1.5, borderColor: Colors.border, backgroundColor: Colors.white },
  storeItemActive:{ borderColor: Colors.primary, backgroundColor: Colors.primaryLight },
  storeLogoBox:   { width: 44, height: 44, borderRadius: Radius.sm, backgroundColor: Colors.background, alignItems: 'center', justifyContent: 'center' },
  storeEmoji:     { fontSize: 24 },
  storeName:      { fontSize: 14, fontWeight: '700', color: Colors.textDark },
  storeCity:      { fontSize: 12, color: Colors.textMuted, marginTop: 1 },
  storeCheck:     { width: 24, height: 24, borderRadius: 12, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' },

  // Champs communs
  fieldBlock:   { width: '100%', marginTop: Spacing.md },
  fieldLabel:   { fontSize: 13, fontWeight: '700', color: Colors.textDark, marginBottom: 6 },
  input:        { height: 50, borderRadius: Radius.md, borderWidth: 1.5, borderColor: Colors.border, paddingHorizontal: Spacing.md, fontSize: 15, color: Colors.textDark, backgroundColor: Colors.background },
  inputError:   { borderColor: Colors.red },
  fieldHint:    { fontSize: 11, color: Colors.textMuted, marginTop: 6, lineHeight: 16 },
  fieldError:   { fontSize: 11, color: Colors.red, marginTop: 6 },

  // Boutons
  btnConfirm:    { backgroundColor: Colors.primary, borderRadius: Radius.md, height: 52, alignItems: 'center', justifyContent: 'center', width: '100%', marginTop: Spacing.lg, ...Shadow.primary },
  btnConfirmTxt: { color: Colors.white, fontSize: 16, fontWeight: '700' },
  btnCancel:     { height: 44, alignItems: 'center', justifyContent: 'center', width: '100%', marginTop: Spacing.xs },
  btnCancelTxt:  { color: Colors.textMuted, fontSize: 15 },

  // ── Retrait Mobile Money ───────────────────────────────────────────────────
  wContent:     { alignItems: 'center', width: '100%', paddingBottom: Spacing.sm },
  wEmojiBox:    { width: 80, height: 80, borderRadius: 20, backgroundColor: '#FFF9C4', alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.sm },
  wTitle:       { fontSize: 20, fontWeight: '800', color: Colors.textDark, marginBottom: Spacing.xs, textAlign: 'center' },
  wSubtitle:    { fontSize: 13, color: Colors.textMuted, textAlign: 'center', lineHeight: 19, marginBottom: Spacing.md },

  rateBox:      { width: '100%', backgroundColor: Colors.background, borderRadius: Radius.md, padding: Spacing.md, marginBottom: Spacing.xs },
  rateRow:      { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  rateLbl:      { fontSize: 13, color: Colors.textMuted },
  rateVal:      { fontSize: 13, fontWeight: '700', color: Colors.textDark },
  rateDivider:  { height: 1, backgroundColor: Colors.border, marginVertical: 4 },

  previewBox:   { width: '100%', backgroundColor: Colors.primaryLight, borderRadius: Radius.md, padding: Spacing.md, alignItems: 'center', marginTop: Spacing.md },
  previewLabel: { fontSize: 12, color: Colors.primary, fontWeight: '600', marginBottom: 4 },
  previewAmount:{ fontSize: 28, fontWeight: '800', color: Colors.primary },
  previewSub:   { fontSize: 12, color: Colors.textMuted, marginTop: 4 },

  summaryBox:   { width: '100%', backgroundColor: Colors.background, borderRadius: Radius.md, padding: Spacing.md, marginBottom: Spacing.md },
  summaryRow:   { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 6 },
  summaryDivider:{ height: 1, backgroundColor: Colors.border, marginVertical: 2 },
  summaryLbl:   { fontSize: 14, color: Colors.textMuted },
  summaryVal:   { fontSize: 15, fontWeight: '700', color: Colors.textDark },

  noticeBox:    { width: '100%', backgroundColor: '#FFF9C4', borderRadius: Radius.md, padding: Spacing.md, borderLeftWidth: 3, borderLeftColor: '#F0A500' },
  noticeTxt:    { fontSize: 12, color: '#7A5200', lineHeight: 18 },

  operatorRow:  { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.xs },
  operatorBtn:  { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, padding: Spacing.sm, borderRadius: Radius.md, borderWidth: 1.5, borderColor: Colors.border, backgroundColor: Colors.background },
  operatorBtnActive: { borderColor: Colors.primary, backgroundColor: Colors.primaryLight },
  operatorEmoji:{ fontSize: 18 },
  operatorTxt:  { fontSize: 13, fontWeight: '600', color: Colors.textMuted },
  operatorTxtActive: { color: Colors.primary },
});
