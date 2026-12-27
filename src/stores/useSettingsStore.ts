import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { secureStorage } from '../data/storage/secureStorage';
import { initializeAI, resetAI, initializeManagedAI } from '../services/AIChatbotService';
import { getProvider } from '../services/AIProviderConfig';
import {
  setSerperApiKey as configureSerperApi,
  configureSearchMode,
  setFreeSearchQuota,
} from '../services/WebSearchService';
import { MANAGED_SEARCH_WEEKLY_LIMIT } from '../config/managedTier';
import {
  computeEntitlementStatus,
  hasActiveManagedAccess,
  setManagedAccessChecker,
  subscriptionService,
  type EntitlementRecord,
  type EntitlementStatus,
} from '../services/billing/SubscriptionService';

export type AiMode = 'managed' | 'byok';
export type SearchMode = 'managed' | 'byok';
export type OnboardingChoice = 'trial' | 'byok';
export type ThemePreference = 'system' | 'light' | 'dark';

function normalizeMode(mode: unknown): 'managed' | 'byok' {
  return mode === 'byok' ? 'byok' : 'managed';
}

function weekStartKey(date: Date): string {
  const d = new Date(date);
  const day = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - day);
  d.setHours(0, 0, 0, 0);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const dayOfMonth = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${dayOfMonth}`;
}

interface SettingsState {
  apiKey: string;
  providerId: string;
  modelId: string;
  serperApiKey: string;
  aiMode: AiMode;
  searchMode: SearchMode;
  freeSearchesUsed: number;
  freeSearchWeekStart: string;
  hasCompletedOnboarding: boolean;
  onboardingChoice: OnboardingChoice | null;
  trialStartedAt: string | null;
  trialExpiresAt: string | null;
  proExpiresAt: string | null;
  subscriptionStatus: EntitlementStatus;
  themePreference: ThemePreference;
  hasAcceptedTerms: boolean;
  dismissedUpdateVersion: string | null;
  lastUpdateCheckAt: number | null;
  setApiKey: (key: string) => void;
  clearApiKey: () => void;
  setProviderId: (id: string) => void;
  setModelId: (id: string) => void;
  setSerperApiKey: (key: string) => void;
  setAiMode: (mode: AiMode) => void;
  setSearchMode: (mode: SearchMode) => void;
  setThemePreference: (pref: ThemePreference) => void;
  acceptTerms: () => void;
  dismissUpdateVersion: (version: string) => void;
  setLastUpdateCheckAt: (timestamp: number) => void;
  resetFreeSearchIfNewWeek: () => void;
  completeOnboarding: (choice: OnboardingChoice) => void;
  resetOnboarding: () => void;
  applyEntitlement: (record: EntitlementRecord) => void;
  activateTrial: (userId: string, clerkToken?: string | null) => Promise<EntitlementRecord>;
  refreshEntitlement: (userId: string, clerkToken?: string | null) => Promise<EntitlementRecord>;
  recomputeLocalEntitlement: () => EntitlementRecord;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set, get) => {
      const registerQuotaAndAccess = () => {
        setManagedAccessChecker(() => {
          const state = get();
          const computed = computeEntitlementStatus(
            state.trialStartedAt,
            state.trialExpiresAt,
            state.proExpiresAt,
          );
          if (computed.status !== state.subscriptionStatus) {
            set({ subscriptionStatus: computed.status });
          }
          return hasActiveManagedAccess(computed.status);
        });

        setFreeSearchQuota({
          canUse: () => {
            const state = get();
            const computed = computeEntitlementStatus(
              state.trialStartedAt,
              state.trialExpiresAt,
              state.proExpiresAt,
            );
            // Pro plan has no weekly search quota
            if (computed.status === 'pro_active') {
              return true;
            }
            const week = weekStartKey(new Date());
            if (state.freeSearchWeekStart !== week) {
              set({ freeSearchWeekStart: week, freeSearchesUsed: 0 });
              return true;
            }
            return state.freeSearchesUsed < MANAGED_SEARCH_WEEKLY_LIMIT;
          },
          record: () => {
            const state = get();
            const computed = computeEntitlementStatus(
              state.trialStartedAt,
              state.trialExpiresAt,
              state.proExpiresAt,
            );
            if (computed.status === 'pro_active') {
              return;
            }
            const week = weekStartKey(new Date());
            const used = state.freeSearchWeekStart === week ? state.freeSearchesUsed + 1 : 1;
            set({ freeSearchWeekStart: week, freeSearchesUsed: used });
          },
        });
      };

      registerQuotaAndAccess();

      return {
        apiKey: '',
        providerId: 'openai',
        modelId: 'gpt-4o-mini',
        serperApiKey: '',
        aiMode: 'managed',
        searchMode: 'managed',
        freeSearchesUsed: 0,
        freeSearchWeekStart: '',
        hasCompletedOnboarding: false,
        onboardingChoice: null,
        trialStartedAt: null,
        trialExpiresAt: null,
        proExpiresAt: null,
        subscriptionStatus: 'none',
        themePreference: 'system',
        hasAcceptedTerms: false,
        dismissedUpdateVersion: null,
        lastUpdateCheckAt: null,

        setApiKey: (key: string) => {
          const trimmed = key.trim();
          const state = get();
          const provider = getProvider(state.providerId);
          const model = state.modelId || provider.defaultModel;

          set({
            apiKey: trimmed,
            modelId: model,
            aiMode: trimmed ? 'byok' : state.aiMode,
          });

          if (trimmed) {
            initializeAI(trimmed, state.providerId, model);
          } else if (state.aiMode === 'managed') {
            initializeManagedAI();
          } else {
            resetAI();
          }
        },

        clearApiKey: () => {
          const state = get();
          set({ apiKey: '' });
          if (state.aiMode === 'managed') {
            initializeManagedAI();
          } else {
            resetAI();
          }
        },

        setProviderId: (id: string) => {
          const state = get();
          const provider = getProvider(id);

          set({ providerId: id, modelId: provider.defaultModel });

          if (state.apiKey) {
            initializeAI(state.apiKey, id, provider.defaultModel);
          }
        },

        setModelId: (id: string) => {
          const state = get();
          set({ modelId: id });

          if (state.apiKey) {
            initializeAI(state.apiKey, state.providerId, id);
          }
        },

        setSerperApiKey: (key: string) => {
          const trimmed = key.trim();
          set({ serperApiKey: trimmed });
          configureSerperApi(trimmed);
        },

        setAiMode: (mode: AiMode) => {
          set({ aiMode: mode });

          if (mode === 'managed') {
            initializeManagedAI();
          } else {
            const state = get();
            if (state.apiKey) {
              const provider = getProvider(state.providerId);
              const model = state.modelId || provider.defaultModel;
              initializeAI(state.apiKey, state.providerId, model);
            } else {
              resetAI();
            }
          }
        },

        setSearchMode: (mode: SearchMode) => {
          set({ searchMode: mode });
          configureSearchMode(mode);

          if (mode === 'byok') {
            const state = get();
            if (state.serperApiKey) {
              configureSerperApi(state.serperApiKey);
            }
          }
        },

        setThemePreference: (pref: ThemePreference) => {
          set({ themePreference: pref });
        },

        acceptTerms: () => {
          set({ hasAcceptedTerms: true });
        },

        resetFreeSearchIfNewWeek: () => {
          const state = get();
          const week = weekStartKey(new Date());
          if (state.freeSearchWeekStart !== week) {
            set({ freeSearchWeekStart: week, freeSearchesUsed: 0 });
          }
        },

        completeOnboarding: (choice: OnboardingChoice) => {
          set({
            hasCompletedOnboarding: true,
            onboardingChoice: choice,
          });
        },

        resetOnboarding: () => {
          set({ hasCompletedOnboarding: false });
        },

        applyEntitlement: (record: EntitlementRecord) => {
          set({
            trialStartedAt: record.trialStartedAt,
            trialExpiresAt: record.trialExpiresAt,
            proExpiresAt: record.proExpiresAt,
            subscriptionStatus: record.status,
          });
        },

        activateTrial: async (userId: string, clerkToken?: string | null) => {
          const state = get();
          const localExisting = computeEntitlementStatus(
            state.trialStartedAt,
            state.trialExpiresAt,
            state.proExpiresAt,
          );
          const remoteRecord = await subscriptionService.startTrial(userId, clerkToken);
          const effective =
            remoteRecord.status !== 'none'
              ? remoteRecord
              : localExisting.status !== 'none'
                ? localExisting
                : remoteRecord;

          get().applyEntitlement(effective);
          get().setAiMode('managed');
          get().setSearchMode('managed');
          return effective;
        },

        refreshEntitlement: async (userId: string, clerkToken?: string | null) => {
          const state = get();
          const remoteRecord = await subscriptionService.getEntitlementStatus(userId, clerkToken);
          if (remoteRecord.status !== 'none') {
            get().applyEntitlement(remoteRecord);
            return remoteRecord;
          }
          const localComputed = computeEntitlementStatus(
            state.trialStartedAt,
            state.trialExpiresAt,
            state.proExpiresAt,
          );
          get().applyEntitlement(localComputed);
          return localComputed;
        },

        recomputeLocalEntitlement: () => {
          const state = get();
          const computed = computeEntitlementStatus(
            state.trialStartedAt,
            state.trialExpiresAt,
            state.proExpiresAt,
          );
          if (computed.status !== state.subscriptionStatus) {
            set({ subscriptionStatus: computed.status });
          }
          return computed;
        },

        dismissUpdateVersion: (version: string) => {
          set({ dismissedUpdateVersion: version });
        },

        setLastUpdateCheckAt: (timestamp: number) => {
          set({ lastUpdateCheckAt: timestamp });
        },
      };
    },
    {
      name: 'settings',
      storage: createJSONStorage(() => secureStorage),
      skipHydration: true,
      merge: (persistedState, currentState) => {
        const raw = (persistedState ?? {}) as Partial<SettingsState> & {
          aiMode?: string;
          searchMode?: string;
        };
        const merged: SettingsState = {
          ...currentState,
          ...raw,
          aiMode: normalizeMode(raw.aiMode ?? currentState.aiMode),
          searchMode: normalizeMode(raw.searchMode ?? currentState.searchMode),
        };

        // Preserve existing configured users so they are not blocked by onboarding
        if (raw.hasCompletedOnboarding === undefined) {
          if (Boolean(merged.apiKey) || Boolean(merged.serperApiKey)) {
            merged.hasCompletedOnboarding = true;
            merged.onboardingChoice = 'byok';
          } else if (Boolean(merged.trialStartedAt) || Boolean(merged.proExpiresAt)) {
            merged.hasCompletedOnboarding = true;
            merged.onboardingChoice = 'trial';
          }
        }

        const computed = computeEntitlementStatus(
          merged.trialStartedAt,
          merged.trialExpiresAt,
          merged.proExpiresAt,
        );
        merged.subscriptionStatus = computed.status;

        return merged;
      },
      partialize: (state) => ({
        apiKey: state.apiKey,
        providerId: state.providerId,
        modelId: state.modelId,
        serperApiKey: state.serperApiKey,
        aiMode: state.aiMode,
        searchMode: state.searchMode,
        freeSearchesUsed: state.freeSearchesUsed,
        freeSearchWeekStart: state.freeSearchWeekStart,
        hasCompletedOnboarding: state.hasCompletedOnboarding,
        onboardingChoice: state.onboardingChoice,
        trialStartedAt: state.trialStartedAt,
        trialExpiresAt: state.trialExpiresAt,
        proExpiresAt: state.proExpiresAt,
        subscriptionStatus: state.subscriptionStatus,
        themePreference: state.themePreference,
        hasAcceptedTerms: state.hasAcceptedTerms,
        dismissedUpdateVersion: state.dismissedUpdateVersion,
        lastUpdateCheckAt: state.lastUpdateCheckAt,
      }),
    },
  ),
);
