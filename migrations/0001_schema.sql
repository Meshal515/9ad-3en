-- Questions ship with the Worker (src/questions.js). D1 only remembers what each group has opened.
CREATE TABLE IF NOT EXISTS plays (
  group_code TEXT NOT NULL,
  question_id TEXT NOT NULL,
  played_at INTEGER NOT NULL,
  PRIMARY KEY (group_code, question_id)
) WITHOUT ROWID;
