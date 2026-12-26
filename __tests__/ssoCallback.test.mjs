import { describe, it, beforeEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { installRnTestHooks, mockEnv } from './helpers/rnLoader.mjs';

installRnTestHooks();

const { useSettingsStore } = await import('../src/stores/useSettingsStore.ts');
const { default: SsoCallbackScreen } = await import('../app/sso-callback.tsx');

/**
 * Minimal synchronous effect runner for testing a functional component's
 * useEffect/useContext hooks in Node without a full DOM renderer.
 */
function runComponentEffects(Component) {
  const cleanups = [];
  const internals = React.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;
  const prevDispatcher = internals.H;

  internals.H = {
    useContext: () => ({
      colors: {
        background: '#FAF6F0',
        primary: '#6B8E6B',
        textSecondary: '#666',
      },
      isDark: false,
    }),
    useEffect: (effect) => {
      const cleanup = effect();
      if (typeof cleanup === 'function') {
        cleanups.push(cleanup);
      }
    },
  };

  try {
    Component();
  } finally {
    internals.H = prevDispatcher;
  }

  return () => {
    for (const fn of cleanups) fn();
  };
}

describe('SsoCallbackScreen (app/sso-callback.tsx)', () => {
  beforeEach(() => {
    mockEnv.reset();
    useSettingsStore.setState({
      hasCompletedOnboarding: false,
      onboardingChoice: null,
    });
  });

  it('does not redirect while Clerk auth is not loaded or user is not signed in', () => {
    mockEnv.auth.isLoaded = false;
    mockEnv.auth.isSignedIn = false;
    runComponentEffects(SsoCallbackScreen);
    assert.deepEqual(mockEnv.router.replaceCalls, []);

    mockEnv.auth.isLoaded = true;
    mockEnv.auth.isSignedIn = false;
    runComponentEffects(SsoCallbackScreen);
    assert.deepEqual(mockEnv.router.replaceCalls, []);
  });

  it('redirects to /onboarding?step=3&choice=trial when hydrated and onboarding is not completed', () => {
    mockEnv.auth.isLoaded = true;
    mockEnv.auth.isSignedIn = true;
    useSettingsStore.setState({ hasCompletedOnboarding: false });

    const hasHydratedMock = mock.method(useSettingsStore.persist, 'hasHydrated', () => true);
    try {
      runComponentEffects(SsoCallbackScreen);
      assert.deepEqual(mockEnv.router.replaceCalls, ['/onboarding?step=3&choice=trial']);
    } finally {
      hasHydratedMock.mock.restore();
    }
  });

  it('redirects to /(tabs) when hydrated and onboarding is already completed', () => {
    mockEnv.auth.isLoaded = true;
    mockEnv.auth.isSignedIn = true;
    useSettingsStore.setState({ hasCompletedOnboarding: true });

    const hasHydratedMock = mock.method(useSettingsStore.persist, 'hasHydrated', () => true);
    try {
      runComponentEffects(SsoCallbackScreen);
      assert.deepEqual(mockEnv.router.replaceCalls, ['/(tabs)']);
    } finally {
      hasHydratedMock.mock.restore();
    }
  });

  it('waits for onFinishHydration before redirecting when store is not yet hydrated', () => {
    mockEnv.auth.isLoaded = true;
    mockEnv.auth.isSignedIn = true;
    useSettingsStore.setState({ hasCompletedOnboarding: false });

    let finishCallback = null;
    let unsubscribed = false;

    const hasHydratedMock = mock.method(useSettingsStore.persist, 'hasHydrated', () => false);
    const onFinishMock = mock.method(
      useSettingsStore.persist,
      'onFinishHydration',
      (cb) => {
        finishCallback = cb;
        return () => {
          unsubscribed = true;
        };
      },
    );

    try {
      const unmount = runComponentEffects(SsoCallbackScreen);
      assert.deepEqual(mockEnv.router.replaceCalls, []);
      assert.equal(typeof finishCallback, 'function');

      // Simulate hydration completing with hasCompletedOnboarding: true
      useSettingsStore.setState({ hasCompletedOnboarding: true });
      finishCallback();

      assert.deepEqual(mockEnv.router.replaceCalls, ['/(tabs)']);

      unmount();
      assert.equal(unsubscribed, true);
    } finally {
      hasHydratedMock.mock.restore();
      onFinishMock.mock.restore();
    }
  });

  it('waits for onFinishHydration and resumes onboarding step 3 when hydrated user has not completed onboarding', () => {
    mockEnv.auth.isLoaded = true;
    mockEnv.auth.isSignedIn = true;
    useSettingsStore.setState({ hasCompletedOnboarding: false });

    let finishCallback = null;

    const hasHydratedMock = mock.method(useSettingsStore.persist, 'hasHydrated', () => false);
    const onFinishMock = mock.method(
      useSettingsStore.persist,
      'onFinishHydration',
      (cb) => {
        finishCallback = cb;
        return () => {};
      },
    );

    try {
      runComponentEffects(SsoCallbackScreen);
      assert.deepEqual(mockEnv.router.replaceCalls, []);

      finishCallback();
      assert.deepEqual(mockEnv.router.replaceCalls, ['/onboarding?step=3&choice=trial']);
    } finally {
      hasHydratedMock.mock.restore();
      onFinishMock.mock.restore();
    }
  });
});
