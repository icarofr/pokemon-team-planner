CREATE TABLE IF NOT EXISTS saved_teams (
  seq INTEGER PRIMARY KEY AUTOINCREMENT,
  id TEXT NOT NULL UNIQUE,
  game TEXT NOT NULL,
  title TEXT NOT NULL,
  notes TEXT,
  members_json TEXT NOT NULL,
  share_hash TEXT NOT NULL,
  created_at_iso TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_saved_teams_game ON saved_teams (game);
