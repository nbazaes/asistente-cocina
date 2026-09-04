import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { secureStorage } from '../data/storage/secureStorage';
import { initializeAI, resetAI, initializeFreeAI } from '../services/AIChatbotService';
import { detectProvider, getProvider } from '../services/AIProviderConfig';
import {
  setSerperApiKey as configureSerperApi,
  configureSearchMode,
  setFreeSearchQuota,
} from '../services/WebSearchService';
import { FREE_SEARCH_WEEKLY_LIMIT } from '../config/freeTier';

export type AiMode = 'free' | 'byok';
export type SearchMode = 'free' | 'byok';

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
  setApiKey: (key: string) => void;
  clearApiKey: () => void;
  setProviderId: (id: string) => void;
  setModelId: (id: string) => void;
  setSerperApiKey: (key: string) => void;
  setAiMode: (mode: AiMode) => void;
  setSearchMode: (mode: SearchMode) => void;
  resetFreeSearchIfNewWeek: () => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set, get) => {
      const registerFreeSearchQuota = () => {
        setFreeSearchQuota({
          canUse: () => {
            const state = get();
            const week = weekStartKey(new Date());
            if (state.freeSearchWeekStart !== week) {
              set({ freeSearchWeekStart: week, freeSearchesUsed: 0 });
              return true;
            }
            return state.freeSearchesUsed < FREE_SEARCH_WEEKLY_LIMIT;
          },
          record: () => {
            const state = get();
            const week = weekStartKey(new Date());
            const used = state.freeSearchWeekStart === week ? state.freeSearchesUsed + 1 : 1;
            set({ freeSearchWeekStart: week, freeSearchesUsed: used });
          },
        });
      };

      registerFreeSearchQuota();

      return {
        apiKey: '',
        providerId: 'openai',
        modelId: '',
        serperApiKey: '',
        aiMode: 'free',
        searchMode: 'free',
        freeSearchesUsed: 0,
        freeSearchWeekStart: '',

        setApiKey: (key: string) => {
          const trimmed = key.trim();
          const detectedProvider = trimmed ? detectProvider(trimmed) : 'openai';
          const provider = getProvider(detectedProvider);
          const state = get();

          const providerChanged = detectedProvider !== state.providerId;
          const model = providerChanged || !state.modelId ? provider.defaultModel : state.modelId;

          set({
            apiKey: trimmed,
            providerId: detectedProvider,
            modelId: model,
            aiMode: trimmed ? 'byok' : state.aiMode,
          });

          if (trimmed) {
            initializeAI(trimmed, detectedProvider, model);
          } else if (state.aiMode === 'free') {
            initializeFreeAI();
          } else {
            resetAI();
          }
        },

        clearApiKey: () => {
          const state = get();
          set({ apiKey: '', providerId: 'openai', modelId: '' });
          if (state.aiMode === 'free') {
            initializeFreeAI();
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

          if (mode === 'free') {
            initializeFreeAI();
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

        resetFreeSearchIfNewWeek: () => {
          const state = get();
          const week = weekStartKey(new Date());
          if (state.freeSearchWeekStart !== week) {
            set({ freeSearchWeekStart: week, freeSearchesUsed: 0 });
          }
        },
      };
    },
    {
      name: 'settings',
      storage: createJSONStorage(() => secureStorage),
      skipHydration: true,
      partialize: (state) => ({
        apiKey: state.apiKey,
        providerId: state.providerId,
        modelId: state.modelId,
        serperApiKey: state.serperApiKey,
        aiMode: state.aiMode,
        searchMode: state.searchMode,
        freeSearchesUsed: state.freeSearchesUsed,
        freeSearchWeekStart: state.freeSearchWeekStart,
      }),
    }
  )
);