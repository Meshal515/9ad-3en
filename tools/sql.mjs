const text = (v) => (v == null ? 'NULL' : `'${String(v).replaceAll("'", "''")}'`);
export const toSql = (rows) =>
  'INSERT OR IGNORE INTO questions (id, category, level, topic, question, answer) VALUES\n' +
  rows.map((r) => `(${text(r.id)}, ${text(r.category)}, ${Number(r.level)}, ${text(r.topic)}, ${text(r.question)}, ${text(r.answer)})`).join(',\n') +
  ';\n';
