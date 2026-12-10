CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  chat_id TEXT NOT NULL,
  message_id INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'new',
  payload_json TEXT NOT NULL,
  files_json TEXT NOT NULL DEFAULT '[]',
  history_json TEXT NOT NULL DEFAULT '[]',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE(chat_id, message_id)
);

CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at DESC);

CREATE TABLE IF NOT EXISTS auth_tokens (
  token TEXT PRIMARY KEY,
  kind TEXT NOT NULL,           -- 'poll' (вход с сайта) или 'magic' (ссылка из команды /admin)
  tg_user_id TEXT,
  tg_name TEXT,
  approved INTEGER NOT NULL DEFAULT 0,
  expires_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_auth_tokens_expires ON auth_tokens(expires_at);

CREATE TABLE IF NOT EXISTS leaderboard (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nickname TEXT NOT NULL,
  score INTEGER NOT NULL,
  kills INTEGER NOT NULL DEFAULT 0,
  wave INTEGER NOT NULL DEFAULT 1,
  country TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  game TEXT NOT NULL DEFAULT 'matrix'   -- matrix | elf
);

CREATE INDEX IF NOT EXISTS idx_leaderboard_score
  ON leaderboard (score DESC, kills DESC, created_at ASC);
