// ─────────────────────────────────────────────────────────────────────────────
// EcoLoop User — Tab Bar Navigation
// 5 onglets avec icônes vectorielles animées. Le bouton Recycler est central
// et proéminent (bouton CTA).
// ─────────────────────────────────────────────────────────────────────────────

import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Platform } from 'react-native';
import { Tabs } from 'expo-router';
import { Colors, Shadow, Radius } from '../../constants/theme';
import { Icon, IconName } from '../../components/ui/Icon';
import { useUser } from '../../context/UserContext';

// ─── Composant icône d'onglet ──────────────────────────────────────────────
function TabIcon({
  iconName, focused,
  badge = 0, isCta = false,
}: {
  iconName: IconName; focused: boolean;
  badge?: number; isCta?: boolean;
}) {
  const scale = useRef(new Animated.Value(1)).current;

  // Animation de rebond au focus
  useEffect(() => {
    Animated.sequence([
      Animated.timing(scale, { toValue: 0.85, duration: 80,  useNativeDriver: true }),
      Animated.spring(scale,  { toValue: 1,    tension: 120, friction: 6, useNativeDriver: true }),
    ]).start();
  }, [focused]);

  const color = focused ? Colors.primary : Colors.textLight;

  // Bouton CTA central (Recycler)
  if (isCta) {
    return (
      <Animated.View style={[styles.ctaWrap, { transform: [{ scale }] }]}>
        <View style={styles.ctaBtn}>
          <Icon name={iconName} size={26} color={Colors.white} />
        </View>
      </Animated.View>
    );
  }

  return (
    <Animated.View style={[styles.tabItem, { transform: [{ scale }] }]}>
      <View style={styles.iconWrap}>
        <Icon name={iconName} size={22} color={color} />
        {badge > 0 && (
          <View style={styles.badge}>
            <Text style={styles.badgeTxt}>{badge > 9 ? '9+' : badge}</Text>
          </View>
        )}
      </View>
      
      {focused && <View style={styles.dot} />}
    </Animated.View>
  );
}

// ─── Layout principal ──────────────────────────────────────────────────────
export default function UserTabLayout() {
  const { unreadCount } = useUser();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarShowLabel: false,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ tabBarIcon: ({ focused }) => <TabIcon iconName="home"    focused={focused} /> }}
      />
      <Tabs.Screen
        name="requests"
        options={{ tabBarIcon: ({ focused }) => <TabIcon iconName="requests"     focused={focused} /> }}
      />
      {/* Bouton central CTA */}
      <Tabs.Screen
        name="recycler"
        options={{ tabBarIcon: ({ focused }) => <TabIcon iconName="recycle"    focused={focused} isCta /> }}
      />
      <Tabs.Screen
        name="rewards"
        options={{ tabBarIcon: ({ focused }) => <TabIcon iconName="rewards"   focused={focused} /> }}
      />
      <Tabs.Screen
        name="profile"
        options={{ tabBarIcon: ({ focused }) => <TabIcon iconName="profile"     focused={focused} /> }}
      />

      {/* Écrans secondaires — cachés de la tab bar, navigables */}
      <Tabs.Screen name="map"           options={{ href: null }} />
      <Tabs.Screen name="notifications" options={{ href: null }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: Colors.white,
    borderTopWidth: 0,
    height: Platform.OS === 'ios' ? 84 : 64,
    paddingBottom: Platform.OS === 'ios' ? 24 : 8,
    paddingTop: 8,
    ...Shadow.md,
  },
  tabItem:    { alignItems: 'center', gap: 2, paddingTop: 2 },
  iconWrap:   { position: 'relative' },
  label:      { fontSize: 10, color: Colors.textLight, fontWeight: '500' },
  labelActive:{ color: Colors.primary, fontWeight: '700' },
  dot:        { width: 4, height: 4, borderRadius: 2, backgroundColor: Colors.primary, marginTop: 1 },
  badge:      { position: 'absolute', top: -4, right: -8, backgroundColor: Colors.red, borderRadius: 8, minWidth: 16, height: 16, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 },
  badgeTxt:   { color: Colors.white, fontSize: 8, fontWeight: '800' },
  ctaWrap:    { alignItems: 'center', justifyContent: 'center' },
  ctaBtn:     { width: 56, height: 56, borderRadius: 28, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center', marginBottom: Platform.OS === 'ios' ? 10 : 0, ...Shadow.primary },
});
