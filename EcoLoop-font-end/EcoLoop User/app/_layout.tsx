// ─────────────────────────────────────────────────────────────────────────────
// EcoLoop User — Root Layout (CORRIGÉ)
// ─────────────────────────────────────────────────────────────────────────────

import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ActivityIndicator } from 'react-native';
import { Stack } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { UserProvider, useUser } from '../context/UserContext';
import SplashScreen from '../screens/SplashScreen';
import OnboardingScreen from '../screens/OnboardingScreen';
import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import Toast from '../components/ui/Toast';
import { Colors } from '../constants/theme';

type Flow = 'splash' | 'onboarding' | 'login' | 'register' | 'app';

function AppGate() {
  const { isAuthenticated, isLoading, toast } = useUser();
  const [flow, setFlow] = useState<Flow>('splash');
  const [splashDone, setSplashDone] = useState(false);

  // Une fois le splash terminé ET le contexte chargé, on décide où aller
  useEffect(() => {
    if (!splashDone || isLoading) return;

    if (isAuthenticated) {
      setFlow('app');
    } else {
      setFlow('onboarding');
    }
  }, [splashDone, isLoading, isAuthenticated]);

  // Si l'utilisateur se connecte pendant qu'on est sur login/register → app
  useEffect(() => {
    if (isAuthenticated && (flow === 'login' || flow === 'register')) {
      setFlow('app');
    }
  }, [isAuthenticated]);

  // ── Écran de chargement pendant la restauration de session ────────────────
  // Cela empêche d'afficher "Amadou" d'un ancien compte pendant 1 seconde
  if (isLoading) {
    return (
      <View style={s.loadingScreen}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  // ── App principale (tabs) ─────────────────────────────────────────────────
  if (flow === 'app' && isAuthenticated) {
    return (
      <>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(tabs)" />
        </Stack>
        {toast && <Toast type={toast.type} message={toast.message} visible />}
      </>
    );
  }

  // ── Flux d'authentification ───────────────────────────────────────────────
  return (
    <View style={s.fill}>
      {flow === 'splash' && (
        <SplashScreen onFinish={() => setSplashDone(true)} />
      )}
      {flow === 'onboarding' && (
        <OnboardingScreen onComplete={() => setFlow('login')} />
      )}
      {flow === 'login' && (
        <LoginScreen
          onSuccess={() => setFlow('app')}
          onGoRegister={() => setFlow('register')}
        />
      )}
      {flow === 'register' && (
        <RegisterScreen
          onSuccess={() => setFlow('app')}
          onGoLogin={() => setFlow('login')}
        />
      )}
      {toast && <Toast type={toast.type} message={toast.message} visible />}
    </View>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={s.fill}>
      <SafeAreaProvider>
        <UserProvider>
          <AppGate />
        </UserProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const s = StyleSheet.create({
  fill:          { flex: 1, backgroundColor: Colors.white },
  loadingScreen: { flex: 1, backgroundColor: Colors.white, justifyContent: 'center', alignItems: 'center' },
});
