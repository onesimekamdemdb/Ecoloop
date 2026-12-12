// ─────────────────────────────────────────────────────────────────────────────
// EcoLoop User — Système d'icônes vectorielles
// Remplace tous les emojis par des icônes Ionicons + MaterialCommunityIcons.
// Compatible iOS (style SF Symbols) et Android.
// ─────────────────────────────────────────────────────────────────────────────

import React, { useEffect, useRef } from 'react';
import { Animated, View } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';

// Catalogue de toutes les icônes utilisées dans l'application
export type IconName =
  | 'home' | 'recycle' | 'requests' | 'rewards' | 'profile'
  | 'map' | 'notifications' | 'settings' | 'back' | 'next' | 'close' | 'add'
  | 'camera' | 'scan-qr' | 'check' | 'share' | 'copy' | 'navigate' | 'edit' | 'trash'
  | 'pending' | 'inprogress' | 'validated' | 'rejected' | 'expired'
  | 'plastic' | 'metal' | 'glass' | 'other-waste'
  | 'quality-bad' | 'quality-ok' | 'quality-good'
  | 'star' | 'streak' | 'level' | 'trophy' | 'gift'
  | 'bell' | 'info' | 'alert' | 'lock' | 'leaf' | 'co2'
  | 'phone' | 'pin' | 'eye' | 'eye-off'
  | 'weight' | 'timer' | 'list' | 'stats' | 'location' | 'worker';

const MAP: Record<IconName, { lib: 'ion' | 'mci'; name: string }> = {
  home:          { lib: 'ion', name: 'home' },
  recycle:       { lib: 'mci', name: 'recycle' },
  requests:      { lib: 'ion', name: 'list' },
  rewards:       { lib: 'ion', name: 'gift' },
  profile:       { lib: 'ion', name: 'person' },
  map:           { lib: 'ion', name: 'map' },
  notifications: { lib: 'ion', name: 'notifications' },
  settings:      { lib: 'ion', name: 'settings' },
  back:          { lib: 'ion', name: 'chevron-back' },
  next:          { lib: 'ion', name: 'chevron-forward' },
  close:         { lib: 'ion', name: 'close' },
  add:           { lib: 'ion', name: 'add-circle' },
  camera:        { lib: 'ion', name: 'camera' },
  'scan-qr':     { lib: 'mci', name: 'qrcode-scan' },
  check:         { lib: 'ion', name: 'checkmark-circle' },
  share:         { lib: 'ion', name: 'share-social' },
  copy:          { lib: 'ion', name: 'copy' },
  navigate:      { lib: 'ion', name: 'navigate' },
  edit:          { lib: 'ion', name: 'pencil' },
  trash:         { lib: 'ion', name: 'trash' },
  pending:       { lib: 'ion', name: 'time' },
  inprogress:    { lib: 'ion', name: 'sync' },
  validated:     { lib: 'ion', name: 'checkmark-circle' },
  rejected:      { lib: 'ion', name: 'close-circle' },
  expired:       { lib: 'ion', name: 'alert-circle' },
  plastic:       { lib: 'mci', name: 'bottle-soda' },
  metal:         { lib: 'mci', name: 'silverware-fork-knife' },
  glass:         { lib: 'mci', name: 'glass-fragile' },
  'other-waste': { lib: 'mci', name: 'package-variant' },
  'quality-bad': { lib: 'ion', name: 'sad' },
  'quality-ok':  { lib: 'ion', name: 'remove-circle' },
  'quality-good':{ lib: 'ion', name: 'happy' },
  star:          { lib: 'ion', name: 'star' },
  streak:        { lib: 'ion', name: 'flame' },
  level:         { lib: 'mci', name: 'crown' },
  trophy:        { lib: 'ion', name: 'trophy' },
  gift:          { lib: 'ion', name: 'gift' },
  bell:          { lib: 'ion', name: 'notifications' },
  info:          { lib: 'ion', name: 'information-circle' },
  alert:         { lib: 'ion', name: 'warning' },
  lock:          { lib: 'ion', name: 'lock-closed' },
  leaf:          { lib: 'ion', name: 'leaf' },
  co2:           { lib: 'mci', name: 'molecule-co2' },
  phone:         { lib: 'ion', name: 'call' },
  pin:           { lib: 'mci', name: 'numeric' },
  eye:           { lib: 'ion', name: 'eye' },
  'eye-off':     { lib: 'ion', name: 'eye-off' },
  weight:        { lib: 'mci', name: 'scale' },
  timer:         { lib: 'ion', name: 'timer' },
  list:          { lib: 'ion', name: 'list' },
  stats:         { lib: 'ion', name: 'bar-chart' },
  location:      { lib: 'ion', name: 'location' },
  worker:        { lib: 'mci', name: 'account-hard-hat' },
};

interface IconProps {
  name:     IconName;
  size?:    number;
  color?:   string;
  /** Animation d'entrée (spring depuis 0) */
  animated?: boolean;
  /** Pulsation continue (ex: notification non lue) */
  pulse?:    boolean;
  /** Rebond unique à l'apparition */
  bounce?:   boolean;
  /** Rotation continue (ex: chargement) */
  spin?:     boolean;
}

export function Icon({
  name, size = 24, color = '#2D2D2D',
  animated: anim = false, pulse = false, bounce = false, spin = false,
}: IconProps) {
  const def   = MAP[name] ?? { lib: 'ion', name: 'help-circle' };
  const scale = useRef(new Animated.Value(anim || bounce ? 0 : 1)).current;
  const rot   = useRef(new Animated.Value(0)).current;
  const opac  = useRef(new Animated.Value(anim ? 0 : 1)).current;

  useEffect(() => {
    if (anim || bounce) {
      Animated.parallel([
        Animated.spring(scale, { toValue: 1, tension: 70, friction: 7, useNativeDriver: true }),
        Animated.timing(opac, { toValue: 1, duration: 200, useNativeDriver: true }),
      ]).start();
    }
    if (pulse) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(scale, { toValue: 1.2, duration: 700, useNativeDriver: true }),
          Animated.timing(scale, { toValue: 1.0, duration: 700, useNativeDriver: true }),
        ])
      ).start();
    }
    if (spin) {
      Animated.loop(
        Animated.timing(rot, { toValue: 1, duration: 1000, useNativeDriver: true })
      ).start();
    }
  }, []);

  const rotStr = rot.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const Comp   = def.lib === 'ion' ? Ionicons : MaterialCommunityIcons;
  const node   = <Comp name={def.name as any} size={size} color={color} />;

  if (!anim && !pulse && !bounce && !spin) return node;

  return (
    <Animated.View style={{
      transform: [{ scale }, ...(spin ? [{ rotate: rotStr }] : [])],
      opacity: opac,
    }}>
      {node}
    </Animated.View>
  );
}

/** Icône dans un cercle coloré */
export function IconBadge({
  name, size = 22, color = '#fff', bg = '#1B6B3A',
  radius = 999, padding = 10, animated: anim = false,
}: IconProps & { bg?: string; radius?: number; padding?: number }) {
  const scale = useRef(new Animated.Value(anim ? 0 : 1)).current;
  useEffect(() => {
    if (anim) Animated.spring(scale, { toValue: 1, tension: 65, friction: 6, useNativeDriver: true }).start();
  }, []);
  return (
    <Animated.View style={{
      width: size + padding * 2, height: size + padding * 2, borderRadius: radius,
      backgroundColor: bg, alignItems: 'center', justifyContent: 'center',
      transform: [{ scale }],
    }}>
      <Icon name={name} size={size} color={color} />
    </Animated.View>
  );
}
