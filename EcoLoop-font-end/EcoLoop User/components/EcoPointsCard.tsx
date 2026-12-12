import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { Colors, Spacing, Radius } from '../constants/theme';
import { Icon } from './ui/Icon';
import { levelProgress, ptsToNextLevel } from '../services/api';

interface Props { points: number; level: number; levelName: string; streak: number; }

export default function EcoPointsCard({ points, level, levelName, streak }: Props) {
  const progress = levelProgress(points);
  const toNext   = ptsToNextLevel(points);
  const barAnim  = useRef(new Animated.Value(0)).current;
  const countAnim= useRef(new Animated.Value(0)).current;
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    Animated.timing(barAnim, { toValue: progress, duration: 1000, useNativeDriver: false }).start();
    Animated.timing(countAnim, { toValue: points, duration: 1200, useNativeDriver: false }).start();
    countAnim.addListener(({ value }) => setDisplay(Math.round(value)));
    return () => countAnim.removeAllListeners();
  }, [points]);

  const barW = barAnim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });

  return (
    <View style={s.card}>
      <View style={s.top}>
        <View>
          <Text style={s.label}>Mes EcoPoints</Text>
          <Text style={s.pts}>{display.toLocaleString('fr-FR')}</Text>
        </View>
        <View style={s.streakBadge}>
          <Icon name="streak" size={16} color={Colors.amber} animated />
          <Text style={s.streakText}>{streak}j</Text>
        </View>
      </View>
      <View style={s.levelRow}>
        <Icon name="level" size={12} color="rgba(255,255,255,0.8)" />
        <Text style={s.levelText}>Niv. {level} — {levelName}</Text>
      </View>
      <View style={s.barBg}>
        <Animated.View style={[s.barFill, { width: barW as any }]} />
      </View>
      <Text style={s.note}>{toNext} pts pour Niveau {level + 1}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: Colors.primary, marginHorizontal: Spacing.md, marginBottom: Spacing.sm, borderRadius: Radius.lg, padding: Spacing.md },
  top:  { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  label:{ color: Colors.primaryLight, fontSize: 11, fontWeight: '500' },
  pts:  { color: Colors.white, fontSize: 40, fontWeight: '800', fontVariant: ['tabular-nums'], lineHeight: 46 },
  streakBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: Radius.full, paddingHorizontal: Spacing.sm, paddingVertical: 4 },
  streakText:  { color: Colors.white, fontSize: 12, fontWeight: '700' },
  levelRow:    { flexDirection: 'row', alignItems: 'center', gap: 5, marginVertical: Spacing.sm },
  levelText:   { color: 'rgba(255,255,255,0.85)', fontSize: 11, fontWeight: '600' },
  barBg:       { height: 5, backgroundColor: 'rgba(255,255,255,0.25)', borderRadius: 3, overflow: 'hidden' },
  barFill:     { height: 5, backgroundColor: Colors.amber, borderRadius: 3 },
  note:        { color: Colors.primaryLight, fontSize: 9, marginTop: 4 },
});
