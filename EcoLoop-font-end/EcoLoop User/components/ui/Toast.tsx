import React, { useEffect, useRef } from 'react';
import { Animated, View, Text, StyleSheet } from 'react-native';
import { Colors, Spacing, Radius } from '../../constants/theme';
import { Icon } from './Icon';

const CFG = {
  success: { bg: Colors.primaryLight, color: Colors.primary, icon: 'check'  as const },
  error:   { bg: Colors.redLight,     color: Colors.red,     icon: 'alert'  as const },
  info:    { bg: Colors.blueLight,    color: Colors.blue,    icon: 'info'   as const },
};

interface Props { type: 'success' | 'error' | 'info'; message: string; visible: boolean; }

export default function Toast({ type, message, visible }: Props) {
  const opac = useRef(new Animated.Value(0)).current;
  const ty   = useRef(new Animated.Value(-20)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(opac, { toValue: 1, duration: 220, useNativeDriver: true }),
        Animated.timing(ty,   { toValue: 0, duration: 220, useNativeDriver: true }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(opac, { toValue: 0, duration: 180, useNativeDriver: true }),
        Animated.timing(ty,   { toValue: -20, duration: 180, useNativeDriver: true }),
      ]).start();
    }
  }, [visible]);

  const cfg = CFG[type];
  return (
    <Animated.View
      style={[s.toast, { backgroundColor: cfg.bg, opacity: opac, transform: [{ translateY: ty }] }]}
      pointerEvents="none"
    >
      <View style={[s.icon, { backgroundColor: cfg.color }]}>
        <Icon name={cfg.icon} size={14} color={Colors.white} />
      </View>
      <Text style={[s.msg, { color: cfg.color }]} numberOfLines={2}>{message}</Text>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  toast: {
    position: 'absolute', top: 60, left: Spacing.md, right: Spacing.md,
    borderRadius: Radius.md, padding: Spacing.sm + 4,
    flexDirection: 'row', alignItems: 'center', gap: Spacing.sm,
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15, shadowRadius: 12, elevation: 8, zIndex: 9999,
  },
  icon: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  msg:  { flex: 1, fontSize: 13, fontWeight: '600' },
});
