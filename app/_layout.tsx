import React, { useCallback, useEffect, useState } from 'react';
import { Stack, useRootNavigationState, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { Platform, View, Text } from 'react-native';
import Constants from 'expo-constants';
import { RepositoryProvider } from '../src/data/repositories/RepositoryProvider';
import { runMigrations } from '../src/data/database/migrations';
import { seedIfEmpty } from '../src/data/database/seed';
import { useSettingsStore } from '../src/stores/useSettingsStore';
import { initializeAI, initializeManagedAI } from '../src/services/AIChatbotService';
import { setSerperApiKey, configureSearchMode } from '../src/services/WebSearchService';
import { setManagedAuthTokenProvider } from '../src/services/billing/SubscriptionService';
import {
  AUTO_UPDATE_CHECK_INTERVAL_MS,
  checkForAppUpdate,
} from '../src/services/UpdateCheckService';
import { useUpdateStore } from '../src/stores/useUpdateStore';
import { ThemeProvider, useTheme, fonts } from '../src/theme';

import { ClerkProvider, useAuth } from '@clerk/expo';
import { tokenCache } from '../src/services/auth/tokenCache';
import { CloudSyncService } from '../src/services/sync/CloudSyncService';
import { useRepositories } from '../src/data/repositories/RepositoryProvider';
import { useRecipeStore } from '../src/stores/useRecipeStore';
import { CustomAlertModal } from '../src/components/common/CustomAlertModal';
import { UpdateAvailableModal } from '../src/components/common/UpdateAvailableModal';
import { ErrorBoundary } from '../src/components/common/ErrorBoundary';
import { AnimatedSplashOverlay } from '../src/components/common/AnimatedSplashOverlay';

// Keep native splash screen visible until our animated overlay lays out
SplashScreen.preventAutoHideAsync().catch(() => {});

const CLERK_PUBLISHABLE_KEY =
  process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY ||
  (Constants.expoConfig?.extra?.clerkPublishableKey as string | undefined) ||
  'pk_live_Y2xlcmsuY2xlcmsuYmF6YWVzLmNsJA';

function AppContent() {
  const [ready, setReady] = useState(false);
  const [splashDone, setSplashDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { colors, isDark } = useTheme();
  const router = useRouter();
  const segments = useSegments();
  const rootNavigationState = useRootNavigationState();
  const { recipeRepository } = useRepositories();
  const { syncWithCloud, loadRecipes } = useRecipeStore();
  const { isSignedIn, userId, getToken } = useAuth();
  const hasCompletedOnboarding = useSettingsStore((s) => s.hasCompletedOnboarding);

  const hideNativeSplash = useCallback(() => {
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  const handleSplashFinish = useCallback(() => {
    setSplashDone(true);
  }, []);

  useEffect(() => {
    setManagedAuthTokenProvider(() => getToken());
    return () => setManagedAuthTokenProvider(null);
  }, [getToken]);

  useEffect(() => {
    async function init() {
      try {
        await runMigrations();
        await seedIfEmpty();

        await useSettingsStore.persist.rehydrate();

        const {
          apiKey,
          providerId,
          modelId,
          serperApiKey,
          aiMode,
          searchMode,
        } = useSettingsStore.getState();

        if (aiMode === 'managed') {
          initializeManagedAI();
        } else if (apiKey) {
          initializeAI(apiKey, providerId, modelId);
        }

        configureSearchMode(searchMode);
        if (searchMode === 'byok' && serperApiKey) {
          setSerperApiKey(serperApiKey);
        }

        useSettingsStore.getState().resetFreeSearchIfNewWeek();
        useSettingsStore.getState().recomputeLocalEntitlement();

        setReady(true);
      } catch (e) {
        setError((e as Error).message);
      }
    }
    init();
  }, []);

  useEffect(() => {
    if (error) {
      hideNativeSplash();
    }
  }, [error, hideNativeSplash]);

  useEffect(() => {
    if (!ready || !rootNavigationState?.key || !useSettingsStore.persist.hasHydrated()) return;
    const inOnboarding =
      segments[0] === 'onboarding' || segments[0] === 'sso-callback' || segments[0] === 'legal';
    if (!hasCompletedOnboarding && !inOnboarding) {
      router.replace('/onboarding');
    }
  }, [ready, rootNavigationState?.key, hasCompletedOnboarding, segments, router]);

  // Automatically migrate guest recipes, refresh entitlement, and sync when user signs in
  useEffect(() => {
    if (ready && isSignedIn && userId) {
      (async () => {
        try {
          await CloudSyncService.migrateGuestRecipesToUser(userId, recipeRepository);
          const token = await getToken();
          await useSettingsStore.getState().refreshEntitlement(userId, token);
          await syncWithCloud(recipeRepository, userId, token);
          await loadRecipes(recipeRepository);
        } catch (syncErr) {
          console.warn('Initial cloud sync warning:', syncErr);
        }
      })();
    }
  }, [ready, isSignedIn, userId]);

  // Silently check for newer published Android releases after splash finishes
  useEffect(() => {
    if (Platform.OS !== 'android' || !ready || !splashDone || !hasCompletedOnboarding) {
      return;
    }

    const { lastUpdateCheckAt, dismissedUpdateVersion, setLastUpdateCheckAt } =
      useSettingsStore.getState();
    const now = Date.now();
    if (lastUpdateCheckAt && now - lastUpdateCheckAt < AUTO_UPDATE_CHECK_INTERVAL_MS) {
      return;
    }

    let cancelled = false;
    const currentVersion = Constants.expoConfig?.version ?? '1.0.0';

    (async () => {
      const update = await checkForAppUpdate(currentVersion, { silent: true });
      if (cancelled) return;
      setLastUpdateCheckAt(Date.now());
      if (update && update.version !== dismissedUpdateVersion) {
        useUpdateStore.getState().showUpdate(update);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [ready, splashDone, hasCompletedOnboarding]);

  if (error) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32, backgroundColor: colors.background }}>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <Text style={{ color: colors.error, fontSize: 16, textAlign: 'center', fontFamily: fonts.body }}>{error}</Text>
      </View>
    );
  }

  const inOnboardingRoute = segments[0] === 'onboarding' || segments[0] === 'sso-callback';
  const initialRouteSettled = ready && (hasCompletedOnboarding || inOnboardingRoute);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      {ready && (
        <>
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen
              name="onboarding"
              options={{
                headerShown: false,
                animation: 'fade',
                gestureEnabled: false,
              }}
            />
            <Stack.Screen
              name="recipe/[id]"
              options={{
                presentation: 'card',
                animation: 'slide_from_right',
              }}
            />
            <Stack.Screen
              name="recipe/add"
              options={{
                presentation: 'modal',
                animation: 'slide_from_bottom',
              }}
            />
            <Stack.Screen
              name="chatbot"
              options={{
                presentation: 'card',
                animation: 'slide_from_right',
              }}
            />
            <Stack.Screen
              name="legal/politica-privacidad"
              options={{
                presentation: 'card',
                animation: 'slide_from_right',
              }}
            />
            <Stack.Screen
              name="legal/terminos"
              options={{
                presentation: 'card',
                animation: 'slide_from_right',
              }}
            />
          </Stack>
          <CustomAlertModal />
          <UpdateAvailableModal />
        </>
      )}
      {!splashDone && (
        <AnimatedSplashOverlay
          appReady={initialRouteSettled}
          onReadyToHideNative={hideNativeSplash}
          onFinish={handleSplashFinish}
        />
      )}
    </View>
  );
}

export default function RootLayout() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <ClerkProvider publishableKey={CLERK_PUBLISHABLE_KEY} tokenCache={tokenCache}>
          <RepositoryProvider>
            <AppContent />
          </RepositoryProvider>
        </ClerkProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
