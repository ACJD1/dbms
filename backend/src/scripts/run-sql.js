import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createConnection } from 'mysql2/promise';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function run() {
  const files = process.argv.slice(2);
  if (files.length === 0) {
    console.error('Usage: node run-sql.js <sql-file> [more.sql ...]');
    process.exit(1);
  }
  const conn = await createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    port: Number(process.env.DB_PORT || 3306),
    multipleStatements: true,
  });
  try {
    for (const f of files) {
      const p = path.isAbsolute(f) ? f : path.join(__dirname, '..', '..', f);
      const sql = fs.readFileSync(p, 'utf8');
      console.log(`Running: ${p}`);
      await executeWithDelimiters(conn, sql);
    }
    console.log('Done.');
  } finally {
    await conn.end();
  }
}

run().catch((e) => { console.error(e); process.exit(1); });

async function executeWithDelimiters(conn, sqlText) {
  // Minimal DELIMITER-aware executor: supports switching between ';' and a token like '$$'
  let delimiter = ';';
  let buffer = '';
  const lines = sqlText.split(/\r?\n/);
  for (let rawLine of lines) {
    const line = rawLine;
    const delimMatch = line.match(/^\s*DELIMITER\s+(.+)\s*$/i);
    if (delimMatch) {
      // Flush any pending statement before changing delimiter
      await flushStatements(conn, buffer, delimiter);
      buffer = '';
      delimiter = delimMatch[1].trim();
      continue;
    }
    buffer += line + '\n';
    // If current delimiter is standard ';', we'll flush later in bulk
    if (delimiter !== ';' && buffer.includes(delimiter)) {
      const parts = buffer.split(delimiter);
      // Last part may be incomplete; everything before last are complete statements
      for (let i = 0; i < parts.length - 1; i++) {
        const stmt = parts[i].trim();
        if (stmt) {
          await conn.query(stmt);
        }
      }
      buffer = parts[parts.length - 1];
    }
  }
  // Final flush
  await flushStatements(conn, buffer, delimiter);
}

async function flushStatements(conn, text, delimiter) {
  const trimmed = text.trim();
  if (!trimmed) return;
  if (delimiter === ';') {
    const statements = trimmed
      .split(/;\s*(?:\r?\n|$)/)
      .map((s) => s.trim())
      .filter(Boolean);
    for (const s of statements) {
      await conn.query(s);
    }
  } else {
    // Treat remaining as one statement (e.g., unfinished routine without closing delimiter)
    await conn.query(trimmed);
  }
}
