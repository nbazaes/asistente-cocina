import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import type { StateStorage } from 'zustand/middleware';

export const secureStorage: StateStorage = {
  getItem: async (name: string) => {
    if (Platform.OS === 'web') {
      try {
        return typeof localStorage !== 'undefined' ? localStorage.getItem(name) : null;
      } catch {
        return null;
      }
    }
    try {
      return await SecureStore.getItemAsync(name);
    } catch (e) {
      console.warn('Error reading from SecureStore', e);
      return null;
    }
  },
  setItem: async (name: string, value: string) => {
    if (Platform.OS === 'web') {
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(name, value);
        }
      } catch {}
      return;
    }
    try {
      await SecureStore.setItemAsync(name, value);
    } catch (e) {
      console.warn('Error saving to SecureStore', e);
    }
  },
  removeItem: async (name: string) => {
    if (Platform.OS === 'web') {
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.removeItem(name);
        }
      } catch {}
      return;
    }
    try {
      await SecureStore.deleteItemAsync(name);
    } catch (e) {
      console.warn('Error removing from SecureStore', e);
    }
  },
};

