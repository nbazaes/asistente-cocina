import { describe, it, beforeEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { installRnTestHooks, mockEnv } from './helpers/rnLoader.mjs';

installRnTestHooks();

const { useSettingsStore } = await import('../src/stores/useSettingsStore.ts');

function seedPersistedSettings(state) {
  mockEnv.secureStore.data.set(
    'settings',
    JSON.stringify({ state, version: 0 }),
  );
}

function resetStoreState() {
  useSettingsStore.setState({
    apiKey: '',
    providerId: 'openai',
    modelId: 'gpt-4o-mini',
    serperApiKey: '',
    aiMode: 'managed',
    searchMode: 'managed',
    freeSearchesUsed: 0,
    hasCompletedOnboarding: false,
    onboardingChoice: null,
    trialStartedAt: null,
    trialExpiresAt: null,
    proExpiresAt: null,
    subscriptionStatus: 'none',
    themePreference: 'system',
    hasAcceptedTerms: false,
  });
}

describe('useSettingsStore hydration & onboarding migration', () => {
  beforeEach(() => {
    mockEnv.reset();
    resetStoreState();
  });

  it('starts unhydrated because skipHydration is enabled, and notifies onFinishHydration on rehydrate', async () => {
    let finishedCount = 0;
    const unsubscribe = useSettingsStore.persist.onFinishHydration(() => {
      finishedCount += 1;
    });

    try {
      await useSettingsStore.persist.rehydrate();
      assert.equal(useSettingsStore.persist.hasHydrated(), true);
      assert.equal(finishedCount, 1);
    } finally {
      unsubscribe();
    }
  });

  it('keeps hasCompletedOnboarding false for a brand new user with empty storage', async () => {
    await useSettingsStore.persist.rehydrate();
    const state = useSettingsStore.getState();

    assert.equal(state.hasCompletedOnboarding, false);
    assert.equal(state.onboardingChoice, null);
    assert.equal(state.subscriptionStatus, 'none');
  });

  it('preserves legacy BYOK users (apiKey or serperApiKey) when hasCompletedOnboarding is undefined', async () => {
    seedPersistedSettings({
      apiKey: 'sk-test-123',
      providerId: 'openai',
    });

    await useSettingsStore.persist.rehydrate();
    const state = useSettingsStore.getState();

    assert.equal(state.hasCompletedOnboarding, true);
    assert.equal(state.onboardingChoice, 'byok');
  });

  it('preserves legacy trial users (trialStartedAt) when hasCompletedOnboarding is undefined', async () => {
    const now = Date.now();
    const started = new Date(now - 24 * 60 * 60 * 1000).toISOString();
    const expires = new Date(now + 13 * 24 * 60 * 60 * 1000).toISOString();

    seedPersistedSettings({
      trialStartedAt: started,
      trialExpiresAt: expires,
    });

    await useSettingsStore.persist.rehydrate();
    const state = useSettingsStore.getState();

    assert.equal(state.hasCompletedOnboarding, true);
    assert.equal(state.onboardingChoice, 'trial');
    assert.equal(state.subscriptionStatus, 'trial_active');
  });

  it('preserves legacy Pro users (proExpiresAt) when hasCompletedOnboarding is undefined', async () => {
    const future = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

    seedPersistedSettings({
      proExpiresAt: future,
    });

    await useSettingsStore.persist.rehydrate();
    const state = useSettingsStore.getState();

    assert.equal(state.hasCompletedOnboarding, true);
    assert.equal(state.onboardingChoice, 'trial');
    assert.equal(state.subscriptionStatus, 'pro_active');
  });

  it('respects explicit hasCompletedOnboarding: false even if trialStartedAt or apiKey is persisted', async () => {
    seedPersistedSettings({
      hasCompletedOnboarding: false,
      trialStartedAt: new Date().toISOString(),
      apiKey: 'sk-test-123',
    });

    await useSettingsStore.persist.rehydrate();
    const state = useSettingsStore.getState();

    assert.equal(state.hasCompletedOnboarding, false);
  });

  it('handles SecureStore read failure gracefully during rehydrate without crashing', async () => {
    mockEnv.secureStore.getItemError = new Error('SecureStore unavailable');
    const warnMock = mock.method(console, 'warn', () => {});

    try {
      await useSettingsStore.persist.rehydrate();
      const state = useSettingsStore.getState();

      assert.equal(useSettingsStore.persist.hasHydrated(), true);
      assert.equal(state.hasCompletedOnboarding, false);
      assert.ok(warnMock.mock.callCount() >= 1);
    } finally {
      warnMock.mock.restore();
    }
  });

  it('persists completeOnboarding and resetOnboarding transitions', async () => {
    useSettingsStore.getState().completeOnboarding('trial');
    assert.equal(useSettingsStore.getState().hasCompletedOnboarding, true);
    assert.equal(useSettingsStore.getState().onboardingChoice, 'trial');

    // Wait a microtask for async persist setItem
    await new Promise((r) => setTimeout(r, 10));
    const rawSaved = mockEnv.secureStore.data.get('settings');
    assert.ok(rawSaved);
    const parsed = JSON.parse(rawSaved);
    assert.equal(parsed.state.hasCompletedOnboarding, true);
    assert.equal(parsed.state.onboardingChoice, 'trial');

    useSettingsStore.getState().resetOnboarding();
    assert.equal(useSettingsStore.getState().hasCompletedOnboarding, false);
  });
});
