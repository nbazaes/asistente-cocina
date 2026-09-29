import 'react-native-url-polyfill/auto';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { secureStorage } from '../../data/storage/secureStorage';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';

let client: SupabaseClient | null = null;

const supabaseStorage = {
  getItem: async (key: string): Promise<string | null> => {
    const val = await secureStorage.getItem(key);
    return typeof val === 'string' ? val : null;
  },
  setItem: async (key: string, value: string): Promise<void> => {
    await secureStorage.setItem(key, value);
  },
  removeItem: async (key: string): Promise<void> => {
    await secureStorage.removeItem(key);
  },
};

export function getSupabaseClient(clerkToken?: string | null): SupabaseClient | null {
  if (!supabaseUrl || !supabaseAnonKey) {
    return null;
  }

  if (!client) {
    client = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        storage: supabaseStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
      global: {
        headers: clerkToken ? { Authorization: `Bearer ${clerkToken}` } : {},
      },
    });
  } else if (clerkToken) {
    client.auth.setSession({
      access_token: clerkToken,
      refresh_token: '',
    }).catch(() => {});
  }

  return client;
}

export function isCloudConfigured(): boolean {
  return Boolean(supabaseUrl && supabaseAnonKey);
}
