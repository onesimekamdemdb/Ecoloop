import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Platform } from 'react-native';
import { Tabs } from 'expo-router';
import { Colors, Shadow } from '../../constants/theme';
import { Icon, IconName } from '../../components/ui/Icon';

function AgentTabIcon({ iconName, label, focused }: { iconName: IconName; label: string; focused: boolean }) {
  const scale = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.sequence([
      Animated.timing(scale, { toValue: 0.85, duration: 80, useNativeDriver: true }),
      Animated.spring(scale,  { toValue: 1, tension: 120, friction: 6, useNativeDriver: true }),
    ]).start();
  }, [focused]);
  return (
    <Animated.View style={[s.tabItem, { transform: [{ scale }] }]}>
      <View style={[s.iconWrap, focused && s.iconWrapActive]}>
        <Icon name={iconName} size={22} color={focused ? Colors.primary : Colors.textLight} />
      </View>
      <Text style={[s.label, focused && s.labelActive]}>{label}</Text>
    </Animated.View>
  );
}

export default function AgentTabLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarStyle: s.tabBar, tabBarShowLabel: false }}>
      <Tabs.Screen name="index"   options={{ tabBarIcon: ({ focused }) => <AgentTabIcon iconName="home"   focused={focused} /> }} />
      <Tabs.Screen name="queue"   options={{ tabBarIcon: ({ focused }) => <AgentTabIcon iconName="list"    focused={focused} /> }} />
      <Tabs.Screen name="scan"    options={{ tabBarIcon: ({ focused }) => <AgentTabIcon iconName="scan-qr"   focused={focused} /> }} />
      <Tabs.Screen name="history" options={{ tabBarIcon: ({ focused }) => <AgentTabIcon iconName="stats"   focused={focused} /> }} />
      <Tabs.Screen name="profile" options={{ tabBarIcon: ({ focused }) => <AgentTabIcon iconName="worker"   focused={focused} /> }} />
    </Tabs>
  );
}

const s = StyleSheet.create({
  tabBar:       { backgroundColor: Colors.white, borderTopWidth: 0, height: Platform.OS === 'ios' ? 84 : 64, paddingBottom: Platform.OS === 'ios' ? 24 : 8, paddingTop: 8, ...Shadow.md },
  tabItem:      { alignItems: 'center', gap: 2 },
  iconWrap:     { position: 'relative', padding: 4, borderRadius: 15, backgroundColor: Colors.white },
  iconWrapActive:{ backgroundColor: Colors.primaryLight },
  label:        { fontSize: 10, color: Colors.textLight, fontWeight: '500' },
  labelActive:  { color: Colors.primary, fontWeight: '700' },
});
