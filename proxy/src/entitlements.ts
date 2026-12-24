import type { Env } from './types';

interface EntitlementRow {
  user_id: string;
  trial_expires_at: string | null;
  pro_expires_at: string | null;
}

export interface AccessCheckResult {
  allowed: boolean;
  reason?: 'expired' | 'rate_limited' | 'quota_exceeded';
}

export async function hasActiveEntitlement(userId: string, env: Env): Promise<boolean> {
  const url = new URL('/rest/v1/user_entitlements', env.SUPABASE_URL);
  url.searchParams.set('select', 'user_id,trial_expires_at,pro_expires_at');
  url.searchParams.set('user_id', `eq.${userId}`);
  url.searchParams.set('limit', '1');

  const res = await fetch(url.toString(), {
    headers: {
      apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
      Accept: 'application/json',
    },
  });

  if (!res.ok) {
    return false;
  }

  const rows = (await res.json()) as EntitlementRow[];
  const row = rows[0];
  if (!row) {
    return false;
  }

  const nowMs = Date.now();
  const proMs = row.pro_expires_at ? Date.parse(row.pro_expires_at) : NaN;
  if (!Number.isNaN(proMs) && proMs > nowMs) {
    return true;
  }

  const trialMs = row.trial_expires_at ? Date.parse(row.trial_expires_at) : NaN;
  return !Number.isNaN(trialMs) && trialMs > nowMs;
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
