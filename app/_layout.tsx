import React, { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View, Text, ActivityIndicator } from 'react-native';
import Constants from 'expo-constants';
import { RepositoryProvider } from '../src/data/repositories/RepositoryProvider';
import { runMigrations } from '../src/data/database/migrations';
import { seedIfEmpty } from '../src/data/database/seed';
import { useSettingsStore } from '../src/stores/useSettingsStore';
import { initializeAI, initializeFreeAI } from '../src/services/AIChatbotService';
import { setSerperApiKey, configureSearchMode } from '../src/services/WebSearchService';
import { colors, fonts } from '../src/theme';

import { ClerkProvider, useAuth, useUser } from '@clerk/expo';
import { tokenCache } from '../src/services/auth/tokenCache';
import { CloudSyncService } from '../src/services/sync/CloudSyncService';
import { useRepositories } from '../src/data/repositories/RepositoryProvider';
import { useRecipeStore } from '../src/stores/useRecipeStore';
import { CustomAlertModal } from '../src/components/common/CustomAlertModal';
import { ErrorBoundary } from '../src/components/common/ErrorBoundary';

const CLERK_PUBLISHABLE_KEY =
  process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY ||
  (Constants.expoConfig?.extra?.clerkPublishableKey as string | undefined) ||
  'pk_test_Y2hlZXJmdWwtc2FpbGZpc2gtNDIxNi5jbGVyay5hY2NvdW50cy5kZXYk';

function AppContent() {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { recipeRepository } = useRepositories();
  const { syncWithCloud, loadRecipes } = useRecipeStore();
  const { isSignedIn, userId, getToken } = useAuth();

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

        if (aiMode === 'free') {
          initializeFreeAI();
        } else if (apiKey) {
          initializeAI(apiKey, providerId, modelId);
        }

        configureSearchMode(searchMode);
        if (searchMode === 'byok' && serperApiKey) {
          setSerperApiKey(serperApiKey);
        }

        useSettingsStore.getState().resetFreeSearchIfNewWeek();

        setReady(true);
      } catch (e) {
        setError((e as Error).message);
      }
    }
    init();
  }, []);

  // Automatically migrate guest recipes and sync when user signs in
  useEffect(() => {
    if (ready && isSignedIn && userId) {
      (async () => {
        try {
          await CloudSyncService.migrateGuestRecipesToUser(userId, recipeRepository);
          const token = await getToken();
          await syncWithCloud(recipeRepository, userId, token);
          await loadRecipes(recipeRepository);
        } catch (syncErr) {
          console.warn('Initial cloud sync warning:', syncErr);
        }
      })();
    }
  }, [ready, isSignedIn, userId]);

  if (error) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32, backgroundColor: colors.background }}>
        <Text style={{ color: colors.error, fontSize: 16, textAlign: 'center', fontFamily: fonts.body }}>{error}</Text>
      </View>
    );
  }

  if (!ready) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={{ marginTop: 16, color: colors.textSecondary, fontSize: 16, fontFamily: fonts.body }}>Preparando todo...</Text>
      </View>
    );
  }

  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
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
      </Stack>
      <CustomAlertModal />
    </>
  );
}

export default function RootLayout() {
  return (
    <ErrorBoundary>
      <ClerkProvider publishableKey={CLERK_PUBLISHABLE_KEY} tokenCache={tokenCache}>
        <RepositoryProvider>
          <AppContent />
        </RepositoryProvider>
      </ClerkProvider>
    </ErrorBoundary>
  );
}
