import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { Colors, Spacing, Radius } from '../../constants/theme';

/** Spinner inline */
export function Spinner({ size = 32, color = Colors.primary }: { size?: number; color?: string }) {
  const rot = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.loop(
      Animated.timing(rot, { toValue: 1, duration: 900, useNativeDriver: true })
    ).start();
  }, []);
  const rotate = rot.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  return (
    <Animated.View style={[{
      width: size, height: size, borderRadius: size / 2,
      borderWidth: 3, borderColor: color + '30',
      borderTopColor: color, transform: [{ rotate }],
    }]} />
  );
}

/** Overlay plein écran pendant un chargement */
export function FullScreenLoader({ message = 'Chargement...' }: { message?: string }) {
  return (
    <View style={s.overlay}>
      <View style={s.card}>
        <Spinner size={40} />
        <Text style={s.msg}>{message}</Text>
      </View>
    </View>
  );
}

/** Bloc skeleton animé */
export function Skeleton({ width = '100%' as any, height = 16, borderRadius = 6, style = {} }: any) {
  const opac = useRef(new Animated.Value(0.4)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(opac, { toValue: 0.8, duration: 750, useNativeDriver: true }),
        Animated.timing(opac, { toValue: 0.4, duration: 750, useNativeDriver: true }),
      ])
    ).start();
  }, []);
  return <Animated.View style={[{ width, height, borderRadius, backgroundColor: Colors.border, opacity: opac }, style]} />;
}

/** Skeleton du dashboard */
export function DashboardSkeleton() {
  return (
    <View style={{ padding: Spacing.md, gap: Spacing.sm }}>
      <Skeleton height={20} width="60%" />
      <Skeleton height={120} borderRadius={16} />
      <Skeleton height={50} borderRadius={12} />
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {[1,2,3].map(i => <Skeleton key={i} height={70} width="30%" borderRadius={10} />)}
      </View>
      <Skeleton height={16} width="40%" />
      {[1,2,3].map(i => <Skeleton key={i} height={60} borderRadius={12} />)}
    </View>
  );
}

const s = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.4)', alignItems: 'center', justifyContent: 'center', zIndex: 999 },
  card:    { backgroundColor: Colors.white, borderRadius: Radius.lg, padding: Spacing.xl, alignItems: 'center', gap: Spacing.md, minWidth: 160 },
  msg:     { fontSize: 14, color: Colors.textMuted },
});
