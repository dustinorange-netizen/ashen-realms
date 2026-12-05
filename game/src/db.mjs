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
const routeMigration = readFileSync(new URL('../migrations/005_route.sql', import.meta.url), 'utf8');
const expandedMigration = readFileSync(new URL('../migrations/006_expanded_areas.sql', import.meta.url), 'utf8');
const equipmentMigration = readFileSync(new URL('../migrations/007_equipment.sql', import.meta.url), 'utf8');
const towerMigration = readFileSync(new URL('../migrations/008_trial_tower.sql', import.meta.url), 'utf8');
const huntMigration = readFileSync(new URL('../migrations/009_hunt_contracts.sql', import.meta.url), 'utf8');
const accessoryMigration = readFileSync(new URL('../migrations/010_accessories_buyback.sql', import.meta.url), 'utf8');
const sanctumMigration = readFileSync(new URL('../migrations/011_hollow_sanctum.sql', import.meta.url), 'utf8');
const blacksmithMigration = readFileSync(new URL('../migrations/012_blacksmith.sql', import.meta.url), 'utf8');
const consumableMigration = readFileSync(new URL('../migrations/013_consumables.sql', import.meta.url), 'utf8');
const frontierMigration = readFileSync(new URL('../migrations/014_frostveil_pass.sql', import.meta.url), 'utf8');
const fairPlayMigration = readFileSync(new URL('../migrations/015_fair_play.sql', import.meta.url), 'utf8');
const journalMigration=readFileSync(new URL('../migrations/016_journal.sql',import.meta.url),'utf8');
const milestoneMigration=readFileSync(new URL('../migrations/017_milestones.sql',import.meta.url),'utf8');
const cooldownMigration=readFileSync(new URL('../migrations/019_ability_cooldowns.sql',import.meta.url),'utf8');
const skillMigration=readFileSync(new URL('../migrations/018_skills.sql',import.meta.url),'utf8');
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
    if (versions.length === 4 && versions.every((row,i)=>row.version===i+1)) {
      db.exec(routeMigration);
      versions = db.prepare('SELECT version FROM schema_migrations ORDER BY version').all();
    }
    if (versions.length === 5 && versions.every((row,i)=>row.version===i+1)) {
      db.exec(expandedMigration);
      versions = db.prepare('SELECT version FROM schema_migrations ORDER BY version').all();
    }
    if (versions.length === 6 && versions.every((row,i)=>row.version===i+1)) {
      db.exec(equipmentMigration);
      versions = db.prepare('SELECT version FROM schema_migrations ORDER BY version').all();
    }
    if (versions.length === 7 && versions.every((row,i)=>row.version===i+1)) {
      db.exec(towerMigration);
      versions = db.prepare('SELECT version FROM schema_migrations ORDER BY version').all();
    }
    if (versions.length === 8 && versions.every((row,i)=>row.version===i+1)) {
      db.exec(huntMigration);
      versions = db.prepare('SELECT version FROM schema_migrations ORDER BY version').all();
    }
    if (versions.length === 9 && versions.every((row,i)=>row.version===i+1)) {
      db.exec(accessoryMigration);
      versions = db.prepare('SELECT version FROM schema_migrations ORDER BY version').all();
    }
    if (versions.length === 10 && versions.every((row,i)=>row.version===i+1)) {
      db.exec(sanctumMigration);
      versions = db.prepare('SELECT version FROM schema_migrations ORDER BY version').all();
    }
    if (versions.length === 11 && versions.every((row,i)=>row.version===i+1)) {
      db.exec(blacksmithMigration);
      versions = db.prepare('SELECT version FROM schema_migrations ORDER BY version').all();
    }
    if (versions.length === 12 && versions.every((row,i)=>row.version===i+1)) {
      db.exec(consumableMigration);
      versions = db.prepare('SELECT version FROM schema_migrations ORDER BY version').all();
    }
    if (versions.length === 13 && versions.every((row,i)=>row.version===i+1)) {
      db.exec(frontierMigration);
      versions = db.prepare('SELECT version FROM schema_migrations ORDER BY version').all();
    }
    if (versions.length === 14 && versions.every((row,i)=>row.version===i+1)) {
      db.exec(fairPlayMigration);
      versions = db.prepare('SELECT version FROM schema_migrations ORDER BY version').all();
    }
    if (versions.length === 15 && versions.every((row,i)=>row.version===i+1)) {
      db.exec(journalMigration);
      versions = db.prepare('SELECT version FROM schema_migrations ORDER BY version').all();
    }
    if (versions.length === 16 && versions.every((row,i)=>row.version===i+1)) {
      db.exec(milestoneMigration);
      versions = db.prepare('SELECT version FROM schema_migrations ORDER BY version').all();
    }
    if (versions.length === 17 && versions.every((row,i)=>row.version===i+1)) {
      db.exec(skillMigration);
      versions=db.prepare('SELECT version FROM schema_migrations ORDER BY version').all();
    }
    if (versions.length === 18 && versions.every((row,i)=>row.version===i+1)) {
      db.exec(cooldownMigration);
      versions=db.prepare('SELECT version FROM schema_migrations ORDER BY version').all();
    }
    if (versions.length !== 19 || !versions.every((row,i)=>row.version===i+1)) throw new Error('Unsupported database schema');
    db.exec('COMMIT');
    return db;
  } catch (error) {
    try { db.exec('ROLLBACK'); } catch {}
    db.close();
    throw error;
  }
}
