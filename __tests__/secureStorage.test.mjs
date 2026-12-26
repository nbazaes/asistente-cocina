import { describe, it, beforeEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { installRnTestHooks, mockEnv } from './helpers/rnLoader.mjs';

installRnTestHooks();

const { secureStorage } = await import('../src/data/storage/secureStorage.ts');

describe('secureStorage', () => {
  beforeEach(() => {
    mockEnv.reset();
    delete globalThis.localStorage;
  });

  it('reads, writes, and removes items via SecureStore on native platforms', async () => {
    mockEnv.platformOS = 'android';

    await secureStorage.setItem('settings', '{"hasCompletedOnboarding":true}');
    assert.equal(await secureStorage.getItem('settings'), '{"hasCompletedOnboarding":true}');

    await secureStorage.removeItem('settings');
    assert.equal(await secureStorage.getItem('settings'), null);
  });

  it('logs a warning and returns null when SecureStore.getItemAsync throws', async () => {
    mockEnv.platformOS = 'ios';
    const boom = new Error('Keychain locked');
    mockEnv.secureStore.getItemError = boom;

    const warnMock = mock.method(console, 'warn', () => {});
    try {
      const result = await secureStorage.getItem('settings');
      assert.equal(result, null);
      assert.equal(warnMock.mock.callCount(), 1);
      assert.equal(warnMock.mock.calls[0].arguments[0], 'Error reading from SecureStore');
      assert.equal(warnMock.mock.calls[0].arguments[1], boom);
    } finally {
      warnMock.mock.restore();
    }
  });

  it('logs a warning without throwing when SecureStore.setItemAsync or deleteItemAsync throws', async () => {
    mockEnv.platformOS = 'android';
    mockEnv.secureStore.setItemError = new Error('Quota exceeded');
    mockEnv.secureStore.deleteItemError = new Error('Delete failed');

    const warnMock = mock.method(console, 'warn', () => {});
    try {
      await secureStorage.setItem('settings', 'value');
      await secureStorage.removeItem('settings');
      assert.equal(warnMock.mock.callCount(), 2);
      assert.equal(warnMock.mock.calls[0].arguments[0], 'Error saving to SecureStore');
      assert.equal(warnMock.mock.calls[1].arguments[0], 'Error removing from SecureStore');
    } finally {
      warnMock.mock.restore();
    }
  });

  it('uses localStorage on web and handles unavailable/throwing localStorage safely', async () => {
    mockEnv.platformOS = 'web';

    const store = new Map();
    globalThis.localStorage = {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, v),
      removeItem: (k) => store.delete(k),
    };

    await secureStorage.setItem('settings', '{"themePreference":"dark"}');
    assert.equal(await secureStorage.getItem('settings'), '{"themePreference":"dark"}');
    await secureStorage.removeItem('settings');
    assert.equal(await secureStorage.getItem('settings'), null);

    globalThis.localStorage = {
      getItem: () => {
        throw new Error('SecurityError');
      },
      setItem: () => {
        throw new Error('SecurityError');
      },
      removeItem: () => {
        throw new Error('SecurityError');
      },
    };
    assert.equal(await secureStorage.getItem('settings'), null);
    await secureStorage.setItem('settings', 'x');
    await secureStorage.removeItem('settings');
  });
});
