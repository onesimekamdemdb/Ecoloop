import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Image } from 'react-native';
import { Colors } from '../constants/theme';

export default function SplashScreen({ onFinish }: { onFinish: () => void }) {
  const scale = useRef(new Animated.Value(0.5)).current;
  const opac  = useRef(new Animated.Value(0)).current;
  const textO = useRef(new Animated.Value(0)).current;
  const subO  = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.spring(scale, { toValue: 1, tension: 60, friction: 8, useNativeDriver: true }),
        Animated.timing(opac,  { toValue: 1, duration: 600, useNativeDriver: true }),
      ]),
      Animated.timing(textO, { toValue: 1, duration: 350, useNativeDriver: true }),
      Animated.timing(subO,  { toValue: 1, duration: 350, useNativeDriver: true }),
    ]).start(() => setTimeout(onFinish, 800));
  }, []);

  return (
    <View style={s.bg}>
      <View style={s.content}>
        <Animated.View style={{ transform: [{ scale }], opacity: opac }}>
          <Image source={require('../assets/images/ecoloop-logo.png')} style={s.logo} resizeMode="contain" />
        </Animated.View>
        <Animated.Text style={[s.name, { opacity: textO }]}>
          Eco<Text style={{ color: Colors.amber }}>Loop</Text>
        </Animated.Text>
        <Animated.Text style={[s.tagline, { opacity: subO }]}>
          Recyclez. Gagnez. Recommencez.
        </Animated.Text>
      </View>
      <Animated.Text style={[s.brand, { opacity: subO }]}>by EcoVision</Animated.Text>
    </View>
  );
}

const s = StyleSheet.create({
  bg:      { flex: 1, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' },
  content: { alignItems: 'center', gap: 12, flex: 1, justifyContent: 'center' },
  logo:    { width: 100, height: 100 },
  name:    { fontSize: 38, fontWeight: '800', color: Colors.white, letterSpacing: -1 },
  tagline: { fontSize: 15, color: Colors.primaryLight, textAlign: 'center' },
  brand:   { paddingBottom: 48, color: 'rgba(255,255,255,0.4)', fontSize: 12 },
});
