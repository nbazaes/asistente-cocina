import { registerHooks } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import ts from 'typescript';

/**
 * Shared mutable mock state so individual tests can configure RN/Expo/Router/Clerk
 * behavior while importing real TypeScript source modules directly in Node.
 */
export const mockEnv = {
  platformOS: 'android',
  secureStore: {
    data: new Map(),
    getItemError: null,
    setItemError: null,
    deleteItemError: null,
  },
  router: {
    replaceCalls: [],
    pushCalls: [],
  },
  localSearchParams: {},
  auth: {
    isLoaded: true,
    isSignedIn: false,
    userId: null,
    token: 'mock-clerk-token',
  },
  reset() {
    this.platformOS = 'android';
    this.secureStore.data = new Map();
    this.secureStore.getItemError = null;
    this.secureStore.setItemError = null;
    this.secureStore.deleteItemError = null;
    this.router.replaceCalls = [];
    this.router.pushCalls = [];
    this.localSearchParams = {};
    this.auth = {
      isLoaded: true,
      isSignedIn: false,
      userId: null,
      token: 'mock-clerk-token',
    };
  },
};

globalThis.__SONIA_TEST_ENV__ = mockEnv;

const VIRTUAL_MODULES = {
  'react-native': `
    export const Platform = {
      get OS() { return globalThis.__SONIA_TEST_ENV__.platformOS; },
      select(obj) { return obj[globalThis.__SONIA_TEST_ENV__.platformOS] ?? obj.default; },
    };
    export const StyleSheet = { create: (s) => s };
    export const View = 'View';
    export const Text = 'Text';
    export const ActivityIndicator = 'ActivityIndicator';
    export const ScrollView = 'ScrollView';
    export const TouchableOpacity = 'TouchableOpacity';
    export const KeyboardAvoidingView = 'KeyboardAvoidingView';
    export const Modal = 'Modal';
    export const TextInput = 'TextInput';
    export const Appearance = { getColorScheme: () => 'light', addChangeListener: () => ({ remove() {} }) };
    export function useColorScheme() { return 'light'; }
    export default { Platform, StyleSheet, View, Text, ActivityIndicator, Appearance, useColorScheme };
  `,
  'expo-secure-store': `
    export async function getItemAsync(key) {
      const s = globalThis.__SONIA_TEST_ENV__.secureStore;
      if (s.getItemError) throw s.getItemError;
      return s.data.has(key) ? s.data.get(key) : null;
    }
    export async function setItemAsync(key, value) {
      const s = globalThis.__SONIA_TEST_ENV__.secureStore;
      if (s.setItemError) throw s.setItemError;
      s.data.set(key, value);
    }
    export async function deleteItemAsync(key) {
      const s = globalThis.__SONIA_TEST_ENV__.secureStore;
      if (s.deleteItemError) throw s.deleteItemError;
      s.data.delete(key);
    }
  `,
  'expo-constants': `
    export const ExecutionEnvironment = { StoreClient: 'storeClient', Standalone: 'standalone' };
    export default { expoConfig: { extra: {} }, executionEnvironment: 'standalone' };
  `,
  'expo-web-browser': `
    export function maybeCompleteAuthSession() { return { type: 'dismiss' }; }
    export async function warmUpAsync() {}
    export async function coolDownAsync() {}
  `,
  'expo-router': `
    export function useRouter() {
      return {
        replace: (href) => globalThis.__SONIA_TEST_ENV__.router.replaceCalls.push(href),
        push: (href) => globalThis.__SONIA_TEST_ENV__.router.pushCalls.push(href),
      };
    }
    export function useLocalSearchParams() {
      return globalThis.__SONIA_TEST_ENV__.localSearchParams;
    }
    export function useSegments() { return []; }
    export function useRootNavigationState() { return { key: 'root' }; }
    export const Stack = { Screen: 'Stack.Screen' };
  `,
  '@clerk/expo': `
    export function useAuth() {
      const a = globalThis.__SONIA_TEST_ENV__.auth;
      return {
        isLoaded: a.isLoaded,
        isSignedIn: a.isSignedIn,
        userId: a.userId,
        getToken: async () => a.token,
      };
    }
    export function useUser() { return { user: null }; }
    export const ClerkProvider = 'ClerkProvider';
  `,
  'openai': `
    export class APIError extends Error {
      constructor(status, message) { super(message); this.status = status; }
    }
    export default class OpenAI {
      constructor(opts) { this.opts = opts; }
      chat = { completions: { create: async () => ({ choices: [] }) } };
    }
  `,
};

let hooksRegistered = false;

export function installRnTestHooks() {
  if (hooksRegistered) return;
  hooksRegistered = true;

  registerHooks({
    resolve(specifier, context, nextResolve) {
      if (specifier in VIRTUAL_MODULES) {
        return {
          url: `virtual-mock:${specifier}`,
          shortCircuit: true,
        };
      }

      if (
        (specifier.startsWith('./') || specifier.startsWith('../')) &&
        context.parentURL &&
        context.parentURL.startsWith('file:')
      ) {
        const parentDir = path.dirname(fileURLToPath(context.parentURL));
        const base = path.resolve(parentDir, specifier);
        for (const candidate of [
          `${base}.ts`,
          `${base}.tsx`,
          path.join(base, 'index.ts'),
          path.join(base, 'index.tsx'),
        ]) {
          if (existsSync(candidate)) {
            return {
              url: pathToFileURL(candidate).href,
              shortCircuit: true,
            };
          }
        }
      }

      return nextResolve(specifier, context);
    },
    load(url, context, nextLoad) {
      if (url.startsWith('virtual-mock:')) {
        const key = url.slice('virtual-mock:'.length);
        return {
          format: 'module',
          source: VIRTUAL_MODULES[key],
          shortCircuit: true,
        };
      }
      if (url.startsWith('file:') && url.endsWith('.tsx')) {
        const sourceText = readFileSync(fileURLToPath(url), 'utf8');
        const transpiled = ts.transpileModule(sourceText, {
          compilerOptions: {
            module: ts.ModuleKind.ESNext,
            target: ts.ScriptTarget.ES2022,
            jsx: ts.JsxEmit.React,
          },
          fileName: fileURLToPath(url),
        });
        return {
          format: 'module',
          source: transpiled.outputText,
          shortCircuit: true,
        };
      }
      return nextLoad(url, context);
    },
  });
}
