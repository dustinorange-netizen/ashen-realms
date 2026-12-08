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
const dailyContractsMigration=readFileSync(new URL('../migrations/020_daily_contracts.sql',import.meta.url),'utf8');
const weeklyContractsMigration=readFileSync(new URL('../migrations/021_weekly_contracts.sql',import.meta.url),'utf8');
const relicMigration=readFileSync(new URL('../migrations/022_relics.sql',import.meta.url),'utf8');
const companionMigration=readFileSync(new URL('../migrations/023_companions.sql',import.meta.url),'utf8');
const companionBondMigration=readFileSync(new URL('../migrations/024_companion_bonds.sql',import.meta.url),'utf8');
const socketMigration=readFileSync(new URL('../migrations/025_equipment_sockets.sql',import.meta.url),'utf8');
const glacierMigration=readFileSync(new URL('../migrations/026_shattered_glacier.sql',import.meta.url),'utf8');
const citadelMigration=readFileSync(new URL('../migrations/027_winter_citadel.sql',import.meta.url),'utf8');
const ascensionMigration=readFileSync(new URL('../migrations/028_ascension_quest.sql',import.meta.url),'utf8');
const guardianMigration=readFileSync(new URL('../migrations/029_ascension_guardian.sql',import.meta.url),'utf8');
const advancementMigration=readFileSync(new URL('../migrations/030_class_advancement.sql',import.meta.url),'utf8');
const bastionMigration=readFileSync(new URL('../migrations/032_ascendant_bastion.sql',import.meta.url),'utf8');
const spireMigration=readFileSync(new URL('../migrations/031_frostbound_spire.sql',import.meta.url),'utf8');
const gemMigration=readFileSync(new URL('../migrations/033_gem_inventory.sql',import.meta.url),'utf8');
const vaultMigration=readFileSync(new URL('../migrations/034_gemstone_vault.sql',import.meta.url),'utf8');
const rankedSocketMigration=readFileSync(new URL('../migrations/035_ranked_sockets.sql',import.meta.url),'utf8');
const dailyVaultMailMigration=readFileSync(new URL('../migrations/036_daily_vault_mail.sql',import.meta.url),'utf8');
const emberThroneMigration=readFileSync(new URL('../migrations/037_ember_throne.sql',import.meta.url),'utf8');
const winterSovereignMigration=readFileSync(new URL('../migrations/038_winter_sovereign_reward.sql',import.meta.url),'utf8');
const weeklyChronicleMigration=readFileSync(new URL('../migrations/039_weekly_chronicle.sql',import.meta.url),'utf8');
const astralCitadelMigration=readFileSync(new URL('../migrations/040_astral_citadel.sql',import.meta.url),'utf8');
const demonTrialsMigration=readFileSync(new URL('../migrations/045_demon_trials.sql',import.meta.url),'utf8');
const abyssalGateMigration=readFileSync(new URL('../migrations/044_abyssal_gate.sql',import.meta.url),'utf8');
const obsidianDescentMigration=readFileSync(new URL('../migrations/043_obsidian_descent.sql',import.meta.url),'utf8');
const ashenFissuresMigration=readFileSync(new URL('../migrations/042_ashen_fissures.sql',import.meta.url),'utf8');
const eternalSummitMigration=readFileSync(new URL('../migrations/041_eternal_summit.sql',import.meta.url),'utf8');
const equipmentStarMigration=readFileSync(new URL('../migrations/046_equipment_star_ascension.sql',import.meta.url),'utf8');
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
    if (versions.length === 19 && versions.every((row,i)=>row.version===i+1)) {
      db.exec(dailyContractsMigration);
      versions=db.prepare('SELECT version FROM schema_migrations ORDER BY version').all();
    }
    if (versions.length === 20 && versions.every((row,i)=>row.version===i+1)) {
      db.exec(weeklyContractsMigration);
      versions=db.prepare('SELECT version FROM schema_migrations ORDER BY version').all();
    }
    if (versions.length === 21 && versions.every((row,i)=>row.version===i+1)) {
      db.exec(relicMigration);
      versions=db.prepare('SELECT version FROM schema_migrations ORDER BY version').all();
    }
    if (versions.length === 22 && versions.every((row,i)=>row.version===i+1)) {
      db.exec(companionMigration);
      versions=db.prepare('SELECT version FROM schema_migrations ORDER BY version').all();
    }
    if (versions.length === 23 && versions.every((row,i)=>row.version===i+1)) {
      db.exec(companionBondMigration);
      versions=db.prepare('SELECT version FROM schema_migrations ORDER BY version').all();
    }
    if (versions.length === 24 && versions.every((row,i)=>row.version===i+1)) {
      db.exec(socketMigration);
      versions=db.prepare('SELECT version FROM schema_migrations ORDER BY version').all();
    }
    if (versions.length === 25 && versions.every((row,i)=>row.version===i+1)) {
      db.exec(glacierMigration);
      versions=db.prepare('SELECT version FROM schema_migrations ORDER BY version').all();
    }
    if (versions.length === 26 && versions.every((row,i)=>row.version===i+1)) {
      db.exec(citadelMigration);
      versions=db.prepare('SELECT version FROM schema_migrations ORDER BY version').all();
    }
    if (versions.length === 27 && versions.every((row,i)=>row.version===i+1)) {
      db.exec(ascensionMigration);
      versions=db.prepare('SELECT version FROM schema_migrations ORDER BY version').all();
    }
    if (versions.length === 28 && versions.every((row,i)=>row.version===i+1)) {
      db.exec(guardianMigration);
      versions=db.prepare('SELECT version FROM schema_migrations ORDER BY version').all();
    }
    if (versions.length === 29 && versions.every((row,i)=>row.version===i+1)) {
      db.exec(advancementMigration);
      versions=db.prepare('SELECT version FROM schema_migrations ORDER BY version').all();
    }
    if (versions.length === 30 && versions.every((row,i)=>row.version===i+1)) {
      db.exec(spireMigration);
      versions=db.prepare('SELECT version FROM schema_migrations ORDER BY version').all();
    }
    if (versions.length === 31 && versions.every((row,i)=>row.version===i+1)) {
      db.exec(bastionMigration);
      versions=db.prepare('SELECT version FROM schema_migrations ORDER BY version').all();
    }
    if (versions.length === 32 && versions.every((row,i)=>row.version===i+1)) {
      db.exec(gemMigration);
      versions=db.prepare('SELECT version FROM schema_migrations ORDER BY version').all();
    }
    if (versions.length === 33 && versions.every((row,i)=>row.version===i+1)) {
      db.exec(vaultMigration);
      versions=db.prepare('SELECT version FROM schema_migrations ORDER BY version').all();
    }
    if (versions.length === 34 && versions.every((row,i)=>row.version===i+1)) {
      db.exec(rankedSocketMigration);
      versions=db.prepare('SELECT version FROM schema_migrations ORDER BY version').all();
    }
    if (versions.length === 35 && versions.every((row,i)=>row.version===i+1)) {
      db.exec(dailyVaultMailMigration);
      versions=db.prepare('SELECT version FROM schema_migrations ORDER BY version').all();
    }
    if (versions.length === 36 && versions.every((row,i)=>row.version===i+1)) {
      db.exec(emberThroneMigration);
      versions=db.prepare('SELECT version FROM schema_migrations ORDER BY version').all();
    }
    if (versions.length === 37 && versions.every((row,i)=>row.version===i+1)) {
      db.exec(winterSovereignMigration);
      versions=db.prepare('SELECT version FROM schema_migrations ORDER BY version').all();
    }
    if (versions.length === 38 && versions.every((row,i)=>row.version===i+1)) {
      db.exec(weeklyChronicleMigration);
      versions=db.prepare('SELECT version FROM schema_migrations ORDER BY version').all();
    }
    if (versions.length === 39 && versions.every((row,i)=>row.version===i+1)) {
      db.exec(astralCitadelMigration);
      versions=db.prepare('SELECT version FROM schema_migrations ORDER BY version').all();
    }
    if (versions.length === 40 && versions.every((row,i)=>row.version===i+1)) {
      db.exec(eternalSummitMigration);
      versions=db.prepare('SELECT version FROM schema_migrations ORDER BY version').all();
    }
    if (versions.length === 41 && versions.every((row,i)=>row.version===i+1)) {
      db.exec(ashenFissuresMigration);
      versions=db.prepare('SELECT version FROM schema_migrations ORDER BY version').all();
    }
    if (versions.length === 42 && versions.every((row,i)=>row.version===i+1)) {
      db.exec(obsidianDescentMigration);
      versions=db.prepare('SELECT version FROM schema_migrations ORDER BY version').all();
    }
    if (versions.length === 43 && versions.every((row,i)=>row.version===i+1)) {
      db.exec(abyssalGateMigration);
      versions=db.prepare('SELECT version FROM schema_migrations ORDER BY version').all();
    }
    if (versions.length === 44 && versions.every((row,i)=>row.version===i+1)) {
      db.exec(demonTrialsMigration);
      versions=db.prepare('SELECT version FROM schema_migrations ORDER BY version').all();
    }
    if (versions.length === 45 && versions.every((row,i)=>row.version===i+1)) {
      db.exec(equipmentStarMigration);
      versions=db.prepare('SELECT version FROM schema_migrations ORDER BY version').all();
    }
    if (versions.length !== 46 || !versions.every((row,i)=>row.version===i+1)) throw new Error('Unsupported database schema');
    db.exec('COMMIT');
    return db;
  } catch (error) {
    try { db.exec('ROLLBACK'); } catch {}
    db.close();
    throw error;
  }
}
