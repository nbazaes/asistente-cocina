import type { Env } from './types';

const TRIAL_DURATION_DAYS = 7;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

interface EntitlementRow {
  user_id: string;
  trial_started_at: string;
  trial_expires_at: string;
  subscription_status: string;
  pro_expires_at: string | null;
}

export type EntitlementStatus = 'none' | 'trial_active' | 'trial_expired' | 'pro_active';
export type EntitlementTier = 'pro' | 'trial' | 'none';

export interface EntitlementPayload {
  status: EntitlementStatus;
  tier: EntitlementTier;
  trialStartedAt: string | null;
  trialExpiresAt: string | null;
  proExpiresAt: string | null;
  daysRemaining: number;
}

export interface AccessCheckResult {
  allowed: boolean;
  reason?: 'expired' | 'rate_limited' | 'quota_exceeded';
}

function rowToPayload(row: EntitlementRow | null): EntitlementPayload {
  if (!row) {
    return {
      status: 'none',
      tier: 'none',
      trialStartedAt: null,
      trialExpiresAt: null,
      proExpiresAt: null,
      daysRemaining: 0,
    };
  }

  const nowMs = Date.now();
  const proMs = row.pro_expires_at ? Date.parse(row.pro_expires_at) : NaN;
  if (!Number.isNaN(proMs) && proMs > nowMs) {
    return {
      status: 'pro_active',
      tier: 'pro',
      trialStartedAt: row.trial_started_at,
      trialExpiresAt: row.trial_expires_at,
      proExpiresAt: row.pro_expires_at,
      daysRemaining: Math.max(1, Math.ceil((proMs - nowMs) / MS_PER_DAY)),
    };
  }

  const trialMs = Date.parse(row.trial_expires_at);
  if (!Number.isNaN(trialMs) && trialMs > nowMs) {
    return {
      status: 'trial_active',
      tier: 'trial',
      trialStartedAt: row.trial_started_at,
      trialExpiresAt: row.trial_expires_at,
      proExpiresAt: row.pro_expires_at,
      daysRemaining: Math.max(1, Math.ceil((trialMs - nowMs) / MS_PER_DAY)),
    };
  }

  return {
    status: 'trial_expired',
    tier: 'none',
    trialStartedAt: row.trial_started_at,
    trialExpiresAt: row.trial_expires_at,
    proExpiresAt: row.pro_expires_at,
    daysRemaining: 0,
  };
}

export async function getEntitlement(userId: string, env: Env): Promise<EntitlementPayload> {
  const row = await env.DB.prepare(
    'SELECT user_id, trial_started_at, trial_expires_at, subscription_status, pro_expires_at FROM user_entitlements WHERE user_id = ? LIMIT 1',
  )
    .bind(userId)
    .first<EntitlementRow>();

  return rowToPayload(row ?? null);
}

export async function startOrGetTrial(userId: string, env: Env): Promise<EntitlementPayload> {
  const now = new Date();
  const startIso = now.toISOString();
  const expiresIso = new Date(now.getTime() + TRIAL_DURATION_DAYS * MS_PER_DAY).toISOString();

  await env.DB.prepare(
    `INSERT OR IGNORE INTO user_entitlements
      (user_id, trial_started_at, trial_expires_at, subscription_status, pro_expires_at, updated_at)
     VALUES (?, ?, ?, 'trial_active', NULL, ?)`,
  )
    .bind(userId, startIso, expiresIso, startIso)
    .run();

  return getEntitlement(userId, env);
}

function getIsoWeekKey(date: Date): string {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export async function checkAndIncrementQuota(
  userId: string,
  bucket: 'ai' | 'search',
  tier: Exclude<EntitlementTier, 'none'>,
  env: Env,
): Promise<AccessCheckResult> {
  if (!env.QUOTA_KV) {
    return { allowed: true };
  }

  const now = new Date();
  const minuteBucket = Math.floor(now.getTime() / 60_000);
  const rateLimit = Number(env.RATE_LIMIT_PER_MINUTE) || 8;
  const rateKey = `rl:${userId}:${minuteBucket}`;
  const currentRate = Number((await env.QUOTA_KV.get(rateKey)) ?? '0');

  if (currentRate >= rateLimit) {
    return { allowed: false, reason: 'rate_limited' };
  }

  // Plan Pro has no daily AI or weekly search quota limits — only burst anti-abuse rate limiting
  if (tier === 'pro') {
    await env.QUOTA_KV.put(rateKey, String(currentRate + 1), { expirationTtl: 120 });
    return { allowed: true };
  }

  const quotaLimit =
    bucket === 'ai'
      ? Number(env.DAILY_AI_LIMIT) || 25
      : Number(env.WEEKLY_SEARCH_LIMIT) || 10;

  const periodKey =
    bucket === 'ai' ? now.toISOString().slice(0, 10) : getIsoWeekKey(now);
  const quotaKey = `q:${bucket}:${userId}:${periodKey}`;
  const currentQuota = Number((await env.QUOTA_KV.get(quotaKey)) ?? '0');

  if (currentQuota >= quotaLimit) {
    return { allowed: false, reason: 'quota_exceeded' };
  }

  await Promise.all([
    env.QUOTA_KV.put(rateKey, String(currentRate + 1), { expirationTtl: 120 }),
    env.QUOTA_KV.put(quotaKey, String(currentQuota + 1), {
      expirationTtl: bucket === 'ai' ? 172_800 : 1_209_600,
    }),
  ]);

  return { allowed: true };
}
