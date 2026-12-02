import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
export const defaultDbPath = resolve(root, 'data', 'ashen-local.sqlite');
const migration = readFileSync(new URL('../migrations/001_foundation.sql', import.meta.url), 'utf8');
const authMigration = readFileSync(new URL('../migrations/002_auth.sql', import.meta.url), 'utf8');
const characterMigration = readFileSync(new URL('../migrations/003_characters.sql', import.meta.url), 'utf8');
const combatMigration = readFileSync(new URL('../migrations/004_combat.sql', import.meta.url), 'utf8');
export function openDatabase(path = defaultDbPath) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  try {
    db.exec('PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 3000;');
    db.exec('BEGIN IMMEDIATE');
    const exists = db.prepare("SELECT 1 AS present FROM sqlite_master WHERE type = 'table' AND name = 'schema_migrations'").get();
    if (!exists) db.exec(migration);
    let versions = db.prepare('SELECT version FROM schema_migrations ORDER BY version').all();
    if (versions.length === 1 && versions[0].version === 1) {
      db.exec(authMigration);
      versions = db.prepare('SELECT version FROM schema_migrations ORDER BY version').all();
    }
    if (versions.length === 2 && versions[0].version === 1 && versions[1].version === 2) {
      db.exec(characterMigration);
      versions = db.prepare('SELECT version FROM schema_migrations ORDER BY version').all();
    }
    if (versions.length === 3 && versions[0].version === 1 && versions[1].version === 2 && versions[2].version === 3) {
      db.exec(combatMigration);
      versions = db.prepare('SELECT version FROM schema_migrations ORDER BY version').all();
    }
    if (versions.length !== 4 || versions[0].version !== 1 || versions[1].version !== 2 || versions[2].version !== 3 || versions[3].version !== 4) throw new Error('Unsupported database schema');
    db.exec('COMMIT');
    return db;
  } catch (error) {
    try { db.exec('ROLLBACK'); } catch {}
    db.close();
    throw error;
  }
}
