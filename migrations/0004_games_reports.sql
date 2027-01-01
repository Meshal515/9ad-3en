-- A one-screen game, so its questions and answers can be handed out one at a time.
CREATE TABLE IF NOT EXISTS games (
  id TEXT PRIMARY KEY,
  group_code TEXT NOT NULL,
  questions TEXT NOT NULL,
  created_at INTEGER NOT NULL
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS games_created ON games (created_at);
-- What players said is wrong. One report per question from each group.
CREATE TABLE IF NOT EXISTS reports (
  question_id TEXT NOT NULL,
  group_code TEXT NOT NULL,
  reason TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (question_id, group_code)
) WITHOUT ROWID;
