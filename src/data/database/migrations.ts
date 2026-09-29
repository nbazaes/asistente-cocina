import { db } from './index';

export async function runMigrations(): Promise<void> {
  await db.run(`CREATE TABLE IF NOT EXISTS recipes (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    image_uri TEXT,
    base_servings INTEGER NOT NULL DEFAULT 2,
    prep_time INTEGER NOT NULL DEFAULT 0,
    cook_time INTEGER NOT NULL DEFAULT 0,
    difficulty TEXT NOT NULL DEFAULT 'medium',
    type TEXT NOT NULL DEFAULT 'dish',
    tags TEXT NOT NULL DEFAULT '[]',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`);

  await db.run(`CREATE TABLE IF NOT EXISTS ingredients (
    id TEXT PRIMARY KEY,
    recipe_id TEXT NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    quantity REAL NOT NULL DEFAULT 0,
    unit TEXT NOT NULL DEFAULT '',
    optional INTEGER NOT NULL DEFAULT 0,
    "group" TEXT,
    scalable INTEGER NOT NULL DEFAULT 1
  )`);

  await db.run(`CREATE TABLE IF NOT EXISTS steps (
    id TEXT PRIMARY KEY,
    recipe_id TEXT NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
    "order" INTEGER NOT NULL DEFAULT 0,
    description TEXT NOT NULL,
    duration_minutes INTEGER,
    is_time_dependent INTEGER NOT NULL DEFAULT 0
  )`);

  await db.run(`CREATE TABLE IF NOT EXISTS user_pantry (
    id TEXT PRIMARY KEY,
    ingredient_name TEXT NOT NULL UNIQUE
  )`);

  await db.run(`CREATE TABLE IF NOT EXISTS chat_conversations (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`);

  await db.run(`CREATE TABLE IF NOT EXISTS chat_messages (
    id TEXT PRIMARY KEY,
    conversation_id TEXT NOT NULL REFERENCES chat_conversations(id) ON DELETE CASCADE,
    role TEXT NOT NULL,
    content TEXT NOT NULL DEFAULT '',
    image_data_uri TEXT,
    created_at TEXT NOT NULL,
    position INTEGER NOT NULL DEFAULT 0
  )`);

  await db.run(`CREATE TABLE IF NOT EXISTS sync_queue (
    id TEXT PRIMARY KEY,
    record_id TEXT NOT NULL,
    operation TEXT NOT NULL,
    payload TEXT NOT NULL,
    created_at TEXT NOT NULL,
    retry_count INTEGER NOT NULL DEFAULT 0
  )`);

  // Migrate existing recipes table to include sync fields safely
  const alterColumns = [
    'ALTER TABLE recipes ADD COLUMN user_id TEXT',
    'ALTER TABLE recipes ADD COLUMN share_code TEXT',
    'ALTER TABLE recipes ADD COLUMN version INTEGER NOT NULL DEFAULT 1',
    'ALTER TABLE recipes ADD COLUMN sync_status TEXT NOT NULL DEFAULT "synced"',
    'ALTER TABLE recipes ADD COLUMN deleted_at TEXT',
    'ALTER TABLE recipes ADD COLUMN last_synced_at TEXT',
  ];

  for (const sql of alterColumns) {
    try {
      await db.run(sql);
    } catch {
      // Column might already exist, safe to ignore error
    }
  }
}
