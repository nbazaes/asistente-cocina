CREATE TABLE IF NOT EXISTS user_entitlements (
  user_id TEXT PRIMARY KEY,
  trial_started_at TEXT NOT NULL,
  trial_expires_at TEXT NOT NULL,
  subscription_status TEXT NOT NULL DEFAULT 'trial_active',
  pro_expires_at TEXT,
  updated_at TEXT NOT NULL
);
