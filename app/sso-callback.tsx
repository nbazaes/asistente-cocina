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
  const hasCompletedOnboarding = useSettingsStore((s) => s.hasCompletedOnboarding);
  const { colors } = useTheme();

  useEffect(() => {
    if (!isLoaded) return;
    if (isSignedIn) {
      router.replace(hasCompletedOnboarding ? '/(tabs)' : '/onboarding');
    }
  }, [isLoaded, isSignedIn, hasCompletedOnboarding, router]);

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
