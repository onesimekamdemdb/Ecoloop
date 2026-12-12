import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Stack } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AgentProvider, useAgent } from '../context/AgentContext';
import AgentLoginScreen from '../screens/AgentLoginScreen';
import Toast from '../components/ui/Toast';
import { Colors } from '../constants/theme';

function AppGate() {
  const { isAuthenticated, toast } = useAgent();
  if (isAuthenticated) {
    return (
      <>
        <Stack screenOptions={{ headerShown: false }}><Stack.Screen name="(tabs)" /></Stack>
        {toast && <Toast type={toast.type} message={toast.message} visible />}
      </>
    );
  }
  return (
    <View style={s.fill}>
      <AgentLoginScreen />
      {toast && <Toast type={toast.type} message={toast.message} visible />}
    </View>
  );
}

export default function AgentRootLayout() {
  return (
    <GestureHandlerRootView style={s.fill}>
      <SafeAreaProvider><AgentProvider><AppGate /></AgentProvider></SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
const s = StyleSheet.create({ fill: { flex: 1, backgroundColor: Colors.white } });
