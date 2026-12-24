export interface Env {
  // Secrets (configure via `wrangler secret put` or `.dev.vars`)
  OPENROUTER_API_KEY: string;
  SERPER_API_KEY: string;
  CLERK_JWKS_URL: string;
  CLERK_ISSUER?: string;
  SUPABASE_URL: string;
  SUPABASE_SERVICE_ROLE_KEY: string;

  // Non-secret config vars (wrangler.jsonc)
  OPENROUTER_MODEL: string;
  MAX_TOKENS?: string;
  DAILY_AI_LIMIT?: string;
  WEEKLY_SEARCH_LIMIT?: string;
  RATE_LIMIT_PER_MINUTE?: string;
  APP_REFERER?: string;
  APP_TITLE?: string;

  // Optional KV binding for server-side quotas & rate limiting
  QUOTA_KV?: KVNamespace;
}

export interface VerifiedUser {
  userId: string;
  exp: number;
}
