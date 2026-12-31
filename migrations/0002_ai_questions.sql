-- The AI's memory: every question it ever proposed, kept or rejected, so it never proposes it again.
CREATE TABLE IF NOT EXISTS ai_questions (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL,
  level INTEGER NOT NULL CHECK (level IN (200, 400, 600)),
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  image TEXT, -- JSON {url, page, credit}, only when the question is about a picture
  status TEXT NOT NULL CHECK (status IN ('active', 'rejected')),
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS ai_questions_category ON ai_questions (category, status);
CREATE INDEX IF NOT EXISTS plays_recent ON plays (played_at);
