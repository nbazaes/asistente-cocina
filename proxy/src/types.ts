export interface Env {
  // Secrets (configure via `wrangler secret put` or `.dev.vars`)
  OPENROUTER_API_KEY: string;
  SERPER_API_KEY: string;

  // Non-secret config vars (wrangler.jsonc)
  CLERK_JWKS_URL: string;
  CLERK_ISSUER?: string;
  OPENROUTER_MODEL: string;
  MAX_TOKENS?: string;
  DAILY_AI_LIMIT?: string;
  WEEKLY_SEARCH_LIMIT?: string;
  RATE_LIMIT_PER_MINUTE?: string;
  APP_REFERER?: string;
  APP_TITLE?: string;

  // Cloudflare bindings
  DB: D1Database;
  QUOTA_KV?: KVNamespace;
}

export interface VerifiedUser {
  userId: string;
  exp: number;
}
