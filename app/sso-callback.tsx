import React, { useEffect } from 'react';
import { View, ActivityIndicator, Text } from 'react-native';
import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useAuth } from '@clerk/expo';
import { useSettingsStore } from '../src/stores/useSettingsStore';
import { useTheme, fonts } from '../src/theme';

WebBrowser.maybeCompleteAuthSession();

export default function SsoCallbackScreen() {
  const router = useRouter();
  const { isLoaded, isSignedIn } = useAuth();
  const { colors } = useTheme();

  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;

    const navigate = () => {
      const completed = useSettingsStore.getState().hasCompletedOnboarding;
      router.replace(completed ? '/(tabs)' : '/onboarding?step=3&choice=trial');
    };

    if (useSettingsStore.persist.hasHydrated()) {
      navigate();
      return;
    }

    const unsubscribe = useSettingsStore.persist.onFinishHydration(navigate);
    return unsubscribe;
  }, [isLoaded, isSignedIn, router]);

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.background,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
      }}
    >
      <ActivityIndicator size="large" color={colors.primary} />
      <Text
        style={{
          marginTop: 14,
          color: colors.textSecondary,
          fontFamily: fonts.body,
          fontSize: 15,
        }}
      >
        Completando inicio de sesión...
      </Text>
    </View>
  );
}
