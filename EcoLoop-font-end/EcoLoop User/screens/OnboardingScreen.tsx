import React, { useState, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, Dimensions, Animated } from 'react-native';
import { Colors, Spacing, Radius } from '../constants/theme';
import { Icon } from '../components/ui/Icon';

const { width } = Dimensions.get('window');

const SLIDES = [
  { id: '1', icon: 'recycle' as const,       title: 'Recyclez et gagnez des EcoPoints',        desc: 'Chaque déchet recyclé vous rapporte des points échangeables contre de vraies récompenses locales.', bg: Colors.primaryLight },
  { id: '2', icon: 'info' as const,          title: "L'IA analyse vos déchets en 3 secondes",  desc: 'Notre intelligence artificielle identifie automatiquement le type et la qualité de votre déchet.', bg: Colors.blueLight },
  { id: '3', icon: 'location' as const,      title: 'Dépôt ou collecte à domicile',            desc: "Choisissez de déposer votre déchet ou faites-vous collecter directement chez vous.", bg: Colors.amberLight },
  { id: '4', icon: 'gift' as const,          title: 'Échangez vos points',                      desc: "Crédit téléphonique, bons d'achat, cashback — des récompenses utiles au quotidien.", bg: '#F3E5F5' },
];

export default function OnboardingScreen({ onComplete }: { onComplete: () => void }) {
  const [idx, setIdx] = useState(0);
  const ref = useRef<FlatList>(null);

  const next = () => {
    if (idx < SLIDES.length - 1) {
      ref.current?.scrollToIndex({ index: idx + 1, animated: true });
      setIdx(idx + 1);
    } else onComplete();
  };

  return (
    <View style={s.container}>
      <FlatList
        ref={ref} data={SLIDES} keyExtractor={i => i.id}
        horizontal pagingEnabled scrollEnabled={false} showsHorizontalScrollIndicator={false}
        renderItem={({ item }) => (
          <View style={s.slide}>
            <View style={[s.illus, { backgroundColor: item.bg }]}>
              <Icon name={item.icon} size={72} color={Colors.primary} animated />
            </View>
            <View style={s.dots}>
              {SLIDES.map((_, i) => <View key={i} style={[s.dot, i === idx && s.dotActive]} />)}
            </View>
            <Text style={s.title}>{item.title}</Text>
            <Text style={s.desc}>{item.desc}</Text>
          </View>
        )}
      />
      <View style={s.footer}>
        <TouchableOpacity style={s.btn} onPress={next} activeOpacity={0.85}>
          <Text style={s.btnText}>{idx === SLIDES.length - 1 ? 'Commencer' : 'Suivant'}</Text>
          <Icon name="next" size={18} color={Colors.white} />
        </TouchableOpacity>
        {idx < SLIDES.length - 1 && (
          <TouchableOpacity onPress={onComplete} style={s.skip}>
            <Text style={s.skipText}>Passer</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.white },
  slide:     { width, flex: 1, paddingHorizontal: Spacing.lg },
  illus:     { height: 220, marginTop: 48, borderRadius: Radius.xl, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.lg },
  dots:      { flexDirection: 'row', justifyContent: 'center', gap: 6, marginBottom: Spacing.lg },
  dot:       { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.border },
  dotActive: { width: 20, backgroundColor: Colors.primary },
  title:     { fontSize: 22, fontWeight: '800', color: Colors.textDark, textAlign: 'center', lineHeight: 28, marginBottom: Spacing.sm },
  desc:      { fontSize: 14, color: Colors.textMuted, textAlign: 'center', lineHeight: 21 },
  footer:    { padding: Spacing.lg, paddingBottom: 48, gap: Spacing.sm },
  btn:       { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: Colors.primary, borderRadius: Radius.md, height: 52, shadowColor: Colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 5 },
  btnText:   { color: Colors.white, fontSize: 16, fontWeight: '700' },
  skip:      { alignItems: 'center', paddingVertical: 8 },
  skipText:  { color: Colors.textMuted, fontSize: 14 },
});
