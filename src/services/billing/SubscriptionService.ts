import { TRIAL_DURATION_DAYS, TRIAL_EXPIRED_MESSAGE } from '../../config/managedTier';
import { getSupabaseClient, isCloudConfigured } from '../cloud/cloudClient';

export class TrialExpiredError extends Error {
  constructor(message: string = TRIAL_EXPIRED_MESSAGE) {
    super(message);
    this.name = 'TrialExpiredError';
  }
}

type AuthTokenProvider = () => Promise<string | null>;
type ManagedAccessChecker = () => boolean;

let authTokenProvider: AuthTokenProvider | null = null;
let managedAccessChecker: ManagedAccessChecker | null = null;

export function setManagedAuthTokenProvider(provider: AuthTokenProvider | null): void {
  authTokenProvider = provider;
}

export async function getManagedAuthToken(): Promise<string | null> {
  if (!authTokenProvider) return null;
  try {
    return await authTokenProvider();
  } catch {
    return null;
  }
}

export function setManagedAccessChecker(checker: ManagedAccessChecker | null): void {
  managedAccessChecker = checker;
}

export function checkManagedAccess(): boolean {
  if (!managedAccessChecker) return true;
  return managedAccessChecker();
}

export type EntitlementStatus = 'none' | 'trial_active' | 'trial_expired' | 'pro_active';

export interface EntitlementRecord {
  status: EntitlementStatus;
  trialStartedAt: string | null;
  trialExpiresAt: string | null;
  proExpiresAt: string | null;
  daysRemaining: number;
}

export interface PurchaseResult {
  status: 'purchased' | 'cancelled' | 'coming_soon' | 'error';
  message?: string;
}

export interface ISubscriptionService {
  getEntitlementStatus(userId: string, clerkToken?: string | null): Promise<EntitlementRecord>;
  startTrial(userId: string, clerkToken?: string | null): Promise<EntitlementRecord>;
  purchasePro(userId: string): Promise<PurchaseResult>;
  restorePurchases(userId: string, clerkToken?: string | null): Promise<EntitlementRecord>;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

interface EntitlementRow {
  user_id: string;
  trial_started_at: string | null;
  trial_expires_at: string | null;
  subscription_status: string | null;
  pro_expires_at: string | null;
  updated_at?: string;
}

export function computeEntitlementStatus(
  trialStartedAt: string | null,
  trialExpiresAt: string | null,
  proExpiresAt: string | null,
  now: Date = new Date(),
): EntitlementRecord {
  const nowMs = now.getTime();

  if (proExpiresAt) {
    const proEndMs = Date.parse(proExpiresAt);
    if (!Number.isNaN(proEndMs) && proEndMs > nowMs) {
      return {
        status: 'pro_active',
        trialStartedAt,
        trialExpiresAt,
        proExpiresAt,
        daysRemaining: Math.max(1, Math.ceil((proEndMs - nowMs) / MS_PER_DAY)),
      };
    }
  }

  if (trialStartedAt) {
    const startMs = Date.parse(trialStartedAt);
    const derivedEndMs = trialExpiresAt
      ? Date.parse(trialExpiresAt)
      : Number.isNaN(startMs)
        ? Number.NaN
        : startMs + TRIAL_DURATION_DAYS * MS_PER_DAY;

    if (!Number.isNaN(derivedEndMs)) {
      const normalizedExpiresAt = new Date(derivedEndMs).toISOString();
      if (derivedEndMs > nowMs) {
        return {
          status: 'trial_active',
          trialStartedAt,
          trialExpiresAt: normalizedExpiresAt,
          proExpiresAt,
          daysRemaining: Math.max(1, Math.ceil((derivedEndMs - nowMs) / MS_PER_DAY)),
        };
      }
      return {
        status: 'trial_expired',
        trialStartedAt,
        trialExpiresAt: normalizedExpiresAt,
        proExpiresAt,
        daysRemaining: 0,
      };
    }
  }

  return {
    status: 'none',
    trialStartedAt: null,
    trialExpiresAt: null,
    proExpiresAt: null,
    daysRemaining: 0,
  };
}

export function createLocalTrialRecord(now: Date = new Date()): EntitlementRecord {
  const startIso = now.toISOString();
  const expiresIso = new Date(now.getTime() + TRIAL_DURATION_DAYS * MS_PER_DAY).toISOString();
  return computeEntitlementStatus(startIso, expiresIso, null, now);
}

export function hasActiveManagedAccess(status: EntitlementStatus): boolean {
  return status === 'trial_active' || status === 'pro_active';
}

export class SupabaseSubscriptionService implements ISubscriptionService {
  async getEntitlementStatus(
    userId: string,
    clerkToken?: string | null,
  ): Promise<EntitlementRecord> {
    if (!isCloudConfigured()) {
      return computeEntitlementStatus(null, null, null);
    }

    const supabase = getSupabaseClient(clerkToken);
    if (!supabase) {
      return computeEntitlementStatus(null, null, null);
    }

    const { data, error } = await supabase
      .from('user_entitlements')
      .select('user_id, trial_started_at, trial_expires_at, subscription_status, pro_expires_at')
      .eq('user_id', userId)
      .maybeSingle<EntitlementRow>();

    if (error || !data) {
      return computeEntitlementStatus(null, null, null);
    }

    return computeEntitlementStatus(
      data.trial_started_at,
      data.trial_expires_at,
      data.pro_expires_at,
    );
  }

  async startTrial(userId: string, clerkToken?: string | null): Promise<EntitlementRecord> {
    const existing = await this.getEntitlementStatus(userId, clerkToken);
    if (existing.status !== 'none') {
      return existing;
    }

    const freshRecord = createLocalTrialRecord();

    if (!isCloudConfigured()) {
      return freshRecord;
    }

    const supabase = getSupabaseClient(clerkToken);
    if (!supabase) {
      return freshRecord;
    }

    // Use server-side SECURITY DEFINER RPC so client RLS never allows direct INSERT/UPDATE on user_entitlements
    const { data, error } = await supabase
      .rpc('start_user_trial')
      .maybeSingle<EntitlementRow>();

    if (!error && data) {
      return computeEntitlementStatus(
        data.trial_started_at,
        data.trial_expires_at,
        data.pro_expires_at,
      );
    }

    if (error) {
      console.warn('Supabase start_user_trial RPC unavailable; falling back to local trial:', error.message);
    }

    return freshRecord;
  }

  async purchasePro(_userId: string): Promise<PurchaseResult> {
    return {
      status: 'coming_soon',
      message:
        'La suscripción al Plan Pro estará disponible muy pronto. Mientras tanto puedes cambiar al modo BYOK con tus propias claves en cualquier momento.',
    };
  }

  async restorePurchases(
    userId: string,
    clerkToken?: string | null,
  ): Promise<EntitlementRecord> {
    return this.getEntitlementStatus(userId, clerkToken);
  }
}

export const subscriptionService: ISubscriptionService = new SupabaseSubscriptionService();
