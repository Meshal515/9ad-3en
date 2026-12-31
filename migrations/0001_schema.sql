CREATE TABLE IF NOT EXISTS questions (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL,
  level INTEGER NOT NULL CHECK (level IN (200, 400, 600)),
  topic TEXT,
  question TEXT NOT NULL,
  answer TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS questions_pick ON questions (category, level);
CREATE TABLE IF NOT EXISTS plays (
  group_code TEXT NOT NULL,
  question_id TEXT NOT NULL REFERENCES questions (id),
  played_at INTEGER NOT NULL,
  PRIMARY KEY (group_code, question_id)
) WITHOUT ROWID;
