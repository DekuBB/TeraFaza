-- Player saves table for auto-save mechanism every 60 seconds
CREATE TABLE IF NOT EXISTS player_saves (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  seed TEXT NOT NULL,
  px REAL NOT NULL,
  py REAL NOT NULL,
  hp REAL NOT NULL,
  max_hp REAL NOT NULL,
  selected INTEGER NOT NULL DEFAULT 0,
  hotbar JSONB NOT NULL,
  bag JSONB NOT NULL,
  time REAL NOT NULL,
  has_workbench BOOLEAN NOT NULL DEFAULT FALSE,
  has_furnace BOOLEAN NOT NULL DEFAULT FALSE,
  boss_defeated BOOLEAN NOT NULL DEFAULT FALSE,
  fg JSONB NOT NULL DEFAULT '{}',
  bg JSONB NOT NULL DEFAULT '{}',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_player_saves_user_id ON player_saves(user_id);
CREATE INDEX IF NOT EXISTS idx_player_saves_updated_at ON player_saves(updated_at DESC);
