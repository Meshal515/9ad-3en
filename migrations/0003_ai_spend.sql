-- What the hourly generator has spent, in millionths of a dollar. It stops at AI_BUDGET_USD.
CREATE TABLE IF NOT EXISTS ai_spend (id INTEGER PRIMARY KEY CHECK (id = 1), micros INTEGER NOT NULL);
INSERT OR IGNORE INTO ai_spend (id, micros) VALUES (1, 0);
