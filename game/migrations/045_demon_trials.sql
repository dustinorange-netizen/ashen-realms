-- Stage 09.8A: add exact Demon Trials encounter identities, preserving history.
CREATE TABLE combat_encounters_v45 (
  id TEXT PRIMARY KEY NOT NULL,
  start_request_id TEXT NOT NULL UNIQUE,
  character_id TEXT NOT NULL REFERENCES characters(id) ON DELETE RESTRICT,
  enemy_id TEXT NOT NULL,
  enemy_name TEXT NOT NULL,
  enemy_level INTEGER NOT NULL CHECK(enemy_level BETWEEN 1 AND 100),
  enemy_health INTEGER NOT NULL CHECK(enemy_health >= 0),
  enemy_max_health INTEGER NOT NULL CHECK(enemy_max_health > 0),
  enemy_attack INTEGER NOT NULL CHECK(enemy_attack >= 0),
  enemy_defense INTEGER NOT NULL CHECK(enemy_defense >= 0),
  enemy_evasion REAL NOT NULL CHECK(enemy_evasion BETWEEN 0 AND 0.5),
  xp_reward INTEGER NOT NULL CHECK(xp_reward >= 0),
  gold_reward INTEGER NOT NULL CHECK(gold_reward >= 0),
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','victory','defeat','fled')),
  turn INTEGER NOT NULL DEFAULT 0 CHECK(turn >= 0),
  last_events TEXT NOT NULL DEFAULT '[]',
  started_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  completed_at TEXT,
  route_node INTEGER DEFAULT NULL CHECK (
    route_node IS NULL OR (route_node=1 AND enemy_id='ash_wolf') OR
    (route_node=2 AND enemy_id='mire_slime') OR (route_node=3 AND enemy_id='hollow_bandit') OR
    (route_node=4 AND enemy_id='thorn_stalker') OR (route_node=5 AND enemy_id='grave_warden')
  ),
  area_id TEXT DEFAULT NULL,
  tower_floor INTEGER DEFAULT NULL CHECK(tower_floor IS NULL OR tower_floor BETWEEN 1 AND 50),
  hunt_id TEXT DEFAULT NULL,
  CHECK(
    (hunt_id IS NULL AND area_id IS NULL AND tower_floor IS NULL AND enemy_id IN ('ash_wolf','mire_slime','hollow_bandit','thorn_stalker','grave_warden')) OR
    (hunt_id IS NULL AND area_id IS NOT NULL AND area_id='blackened_treeline' AND route_node IS NULL AND tower_floor IS NULL AND enemy_id IN ('cinderback_boar','emberwing_harrier','blackbark_husk','briarhorn_stag','dreadmaw_bear')) OR
    (hunt_id IS NULL AND area_id IS NOT NULL AND area_id='drowned_hollow' AND route_node IS NULL AND tower_floor IS NULL AND enemy_id IN ('fen_leech','rotspore_crawler','drowned_revenant','bogscale_basilisk','mirehide_behemoth')) OR
    (hunt_id IS NULL AND area_id IS NOT NULL AND area_id='fallen_ruins' AND route_node IS NULL AND tower_floor IS NULL AND enemy_id IN ('ruin_skulker','ironbound_marauder','ashen_crossbowman','hexbound_sentry','ruinblade_captain')) OR
    (hunt_id IS NULL AND area_id IS NOT NULL AND area_id='briars_and_bone' AND route_node IS NULL AND tower_floor IS NULL AND enemy_id IN ('needlewing_moth','bramble_gnasher','vinebound_horror','thornback_mantis','briarheart_colossus')) OR
    (hunt_id IS NULL AND area_id IS NOT NULL AND area_id='forgotten_barrow' AND route_node IS NULL AND tower_floor IS NULL AND enemy_id IN ('barrow_wraith','crypt_scarab','bonebound_archer','sepulcher_knight','pale_castellan')) OR
    (hunt_id IS NULL AND area_id IS NOT NULL AND area_id='frostveil_pass' AND route_node IS NULL AND tower_floor IS NULL AND enemy_id IN ('frostveil_prowler','rimebound_raider','glasswing_drake','winterforged_sentinel','frostgate_regent')) OR
    (hunt_id IS NULL AND area_id='glacial_basin' AND area_id IS NOT NULL AND route_node IS NULL AND tower_floor IS NULL AND enemy_id IN ('glacier_fang','shardwing_harrier','rimeclad_giant','crevasse_wraith','glacier_tyrant')) OR
    (hunt_id IS NULL AND area_id IS NOT NULL AND area_id='gemstone_vault' AND route_node IS NULL AND tower_floor IS NULL AND enemy_id IN ('vault_crystal_sentinel','vault_geode_guardian','vault_prismatic_colossus')) OR
    (hunt_id IS NULL AND area_id IS NOT NULL AND area_id='class_advancement' AND route_node IS NULL AND tower_floor IS NULL AND enemy_id='ascension_guardian') OR
    (hunt_id IS NULL AND area_id IS NOT NULL AND area_id='ashen_fissures' AND route_node IS NULL AND tower_floor IS NULL AND enemy_id IN ('fissure_hellhound','slagborn_raider','magma_basilisk','cinderveil_sorcerer','fissure_overlord')) OR
    (hunt_id IS NULL AND area_id IS NOT NULL AND area_id='obsidian_descent' AND route_node IS NULL AND tower_floor IS NULL AND enemy_id IN ('obsidian_stalker','riftbound_executioner','voidglass_matriarch','hollowflame_oracle','obsidian_archon')) OR
    (hunt_id IS NULL AND area_id IS NOT NULL AND area_id='abyssal_gate' AND route_node IS NULL AND tower_floor IS NULL AND enemy_id IN ('abyssal_gatehound','riftseal_knight','abyssal_hexweaver','gatebound_behemoth','abyssal_gatekeeper')) OR
    (hunt_id IS NULL AND area_id='demon_trials' AND area_id IS NOT NULL AND route_node IS NULL AND tower_floor IS NULL AND enemy_id IN ('demon_ashmaw','demon_soulreaver','demon_bloodweaver','demon_iron_tyrant','demon_trial_sovereign')) OR
    (hunt_id IS NULL AND area_id IS NOT NULL AND area_id='winter_citadel' AND route_node IS NULL AND tower_floor IS NULL AND enemy_id IN ('citadel_snowguard','frozen_spellweaver','ironfrost_colossus','pale_royal_duelist','winter_crown')) OR
    (hunt_id IS NULL AND area_id IS NULL AND route_node IS NULL AND tower_floor IS NOT NULL AND tower_floor=1 AND enemy_id='tower_ashbound_acolyte') OR
    (hunt_id IS NULL AND area_id IS NULL AND route_node IS NULL AND tower_floor IS NOT NULL AND tower_floor=2 AND enemy_id='tower_rift_hound') OR
    (hunt_id IS NULL AND area_id IS NULL AND route_node IS NULL AND tower_floor IS NOT NULL AND tower_floor=3 AND enemy_id='tower_ironroot_sentinel') OR
    (hunt_id IS NULL AND area_id IS NULL AND route_node IS NULL AND tower_floor IS NOT NULL AND tower_floor=4 AND enemy_id='tower_ember_hexer') OR
    (hunt_id IS NULL AND area_id IS NULL AND route_node IS NULL AND tower_floor IS NOT NULL AND tower_floor=5 AND enemy_id='tower_gilded_executioner') OR
    (hunt_id IS NULL AND area_id IS NULL AND route_node IS NULL AND tower_floor IS NOT NULL AND tower_floor=6 AND enemy_id='tower_voidfang_stalker') OR
    (hunt_id IS NULL AND area_id IS NULL AND route_node IS NULL AND tower_floor IS NOT NULL AND tower_floor=7 AND enemy_id='tower_soulbound_duelist') OR
    (hunt_id IS NULL AND area_id IS NULL AND route_node IS NULL AND tower_floor IS NOT NULL AND tower_floor=8 AND enemy_id='tower_ashen_warlock') OR
    (hunt_id IS NULL AND area_id IS NULL AND route_node IS NULL AND tower_floor IS NOT NULL AND tower_floor=9 AND enemy_id='tower_graveglass_juggernaut') OR
    (hunt_id IS NULL AND area_id IS NULL AND route_node IS NULL AND tower_floor IS NOT NULL AND tower_floor=10 AND enemy_id='tower_ascendant_warden') OR
    (hunt_id IS NULL AND area_id IS NULL AND route_node IS NULL AND tower_floor IS NOT NULL AND tower_floor=11 AND enemy_id='tower_hollow_sentry') OR
    (hunt_id IS NULL AND area_id IS NULL AND route_node IS NULL AND tower_floor IS NOT NULL AND tower_floor=12 AND enemy_id='tower_veil_weaver') OR
    (hunt_id IS NULL AND area_id IS NULL AND route_node IS NULL AND tower_floor IS NOT NULL AND tower_floor=13 AND enemy_id='tower_ossuary_hound') OR
    (hunt_id IS NULL AND area_id IS NULL AND route_node IS NULL AND tower_floor IS NOT NULL AND tower_floor=14 AND enemy_id='tower_rune_carver') OR
    (hunt_id IS NULL AND area_id IS NULL AND route_node IS NULL AND tower_floor IS NOT NULL AND tower_floor=15 AND enemy_id='tower_hollow_inquisitor') OR
    (hunt_id IS NULL AND area_id IS NULL AND route_node IS NULL AND tower_floor IS NOT NULL AND tower_floor=16 AND enemy_id='tower_cinder_seraph') OR
    (hunt_id IS NULL AND area_id IS NULL AND route_node IS NULL AND tower_floor IS NOT NULL AND tower_floor=17 AND enemy_id='tower_mirror_wraith') OR
    (hunt_id IS NULL AND area_id IS NULL AND route_node IS NULL AND tower_floor IS NOT NULL AND tower_floor=18 AND enemy_id='tower_obsidian_guard') OR
    (hunt_id IS NULL AND area_id IS NULL AND route_node IS NULL AND tower_floor IS NOT NULL AND tower_floor=19 AND enemy_id='tower_rift_oracle') OR
    (hunt_id IS NULL AND area_id IS NULL AND route_node IS NULL AND tower_floor IS NOT NULL AND tower_floor=20 AND enemy_id='tower_sanctum_reaver') OR
    (hunt_id IS NULL AND area_id IS NULL AND route_node IS NULL AND tower_floor IS NOT NULL AND tower_floor=21 AND enemy_id='tower_ashen_manticore') OR
    (hunt_id IS NULL AND area_id IS NULL AND route_node IS NULL AND tower_floor IS NOT NULL AND tower_floor=22 AND enemy_id='tower_dusk_paladin') OR
    (hunt_id IS NULL AND area_id IS NULL AND route_node IS NULL AND tower_floor IS NOT NULL AND tower_floor=23 AND enemy_id='tower_void_archon') OR
    (hunt_id IS NULL AND area_id IS NULL AND route_node IS NULL AND tower_floor IS NOT NULL AND tower_floor=24 AND enemy_id='tower_thronekeeper') OR
    (hunt_id IS NULL AND area_id IS NULL AND route_node IS NULL AND tower_floor IS NOT NULL AND tower_floor=25 AND enemy_id='tower_hollow_sovereign') OR
    (hunt_id IS NULL AND area_id IS NULL AND route_node IS NULL AND tower_floor IS NOT NULL AND tower_floor=26 AND enemy_id='tower_frostbound_sentinel') OR
    (hunt_id IS NULL AND area_id IS NULL AND route_node IS NULL AND tower_floor IS NOT NULL AND tower_floor=27 AND enemy_id='tower_riftclaw_beast') OR
    (hunt_id IS NULL AND area_id IS NULL AND route_node IS NULL AND tower_floor IS NOT NULL AND tower_floor=28 AND enemy_id='tower_glacial_confessor') OR
    (hunt_id IS NULL AND area_id IS NULL AND route_node IS NULL AND tower_floor IS NOT NULL AND tower_floor=29 AND enemy_id='tower_voidforged_knight') OR
    (hunt_id IS NULL AND area_id IS NULL AND route_node IS NULL AND tower_floor IS NOT NULL AND tower_floor=30 AND enemy_id='tower_frozen_dreadlord') OR
    (hunt_id IS NULL AND area_id IS NULL AND route_node IS NULL AND tower_floor IS NOT NULL AND tower_floor=31 AND enemy_id='tower_ashen_justiciar') OR
    (hunt_id IS NULL AND area_id IS NULL AND route_node IS NULL AND tower_floor IS NOT NULL AND tower_floor=32 AND enemy_id='tower_abyssal_harbinger') OR
    (hunt_id IS NULL AND area_id IS NULL AND route_node IS NULL AND tower_floor IS NOT NULL AND tower_floor=33 AND enemy_id='tower_rune_devourer') OR
    (hunt_id IS NULL AND area_id IS NULL AND route_node IS NULL AND tower_floor IS NOT NULL AND tower_floor=34 AND enemy_id='tower_obsidian_judicator') OR
    (hunt_id IS NULL AND area_id IS NULL AND route_node IS NULL AND tower_floor IS NOT NULL AND tower_floor=35 AND enemy_id='tower_sundered_regent') OR
    (hunt_id IS NULL AND area_id IS NULL AND route_node IS NULL AND tower_floor IS NOT NULL AND tower_floor=36 AND enemy_id='tower_emberbound_vanguard') OR
    (hunt_id IS NULL AND area_id IS NULL AND route_node IS NULL AND tower_floor IS NOT NULL AND tower_floor=37 AND enemy_id='tower_soulfire_witch') OR
    (hunt_id IS NULL AND area_id IS NULL AND route_node IS NULL AND tower_floor IS NOT NULL AND tower_floor=38 AND enemy_id='tower_onyx_behemoth') OR
    (hunt_id IS NULL AND area_id IS NULL AND route_node IS NULL AND tower_floor IS NOT NULL AND tower_floor=39 AND enemy_id='tower_eclipse_knight') OR
    (hunt_id IS NULL AND area_id IS NULL AND route_node IS NULL AND tower_floor IS NOT NULL AND tower_floor=40 AND enemy_id='tower_cinder_king') OR
    (hunt_id IS NULL AND area_id IS NULL AND route_node IS NULL AND tower_floor IS NOT NULL AND tower_floor=41 AND enemy_id='tower_astral_sentinel') OR
    (hunt_id IS NULL AND area_id IS NULL AND route_node IS NULL AND tower_floor IS NOT NULL AND tower_floor=42 AND enemy_id='tower_starfall_huntress') OR
    (hunt_id IS NULL AND area_id IS NULL AND route_node IS NULL AND tower_floor IS NOT NULL AND tower_floor=43 AND enemy_id='tower_celestial_devourer') OR
    (hunt_id IS NULL AND area_id IS NULL AND route_node IS NULL AND tower_floor IS NOT NULL AND tower_floor=44 AND enemy_id='tower_eclipsed_archon') OR
    (hunt_id IS NULL AND area_id IS NULL AND route_node IS NULL AND tower_floor IS NOT NULL AND tower_floor=45 AND enemy_id='tower_astral_sovereign') OR
    (hunt_id IS NULL AND area_id IS NULL AND route_node IS NULL AND tower_floor IS NOT NULL AND tower_floor=46 AND enemy_id='tower_eternal_warden') OR
    (hunt_id IS NULL AND area_id IS NULL AND route_node IS NULL AND tower_floor IS NOT NULL AND tower_floor=47 AND enemy_id='tower_nightmare_seraph') OR
    (hunt_id IS NULL AND area_id IS NULL AND route_node IS NULL AND tower_floor IS NOT NULL AND tower_floor=48 AND enemy_id='tower_worldbreaker') OR
    (hunt_id IS NULL AND area_id IS NULL AND route_node IS NULL AND tower_floor IS NOT NULL AND tower_floor=49 AND enemy_id='tower_oblivion_reaper') OR
    (hunt_id IS NULL AND area_id IS NULL AND route_node IS NULL AND tower_floor IS NOT NULL AND tower_floor=50 AND enemy_id='tower_eternal_monarch') OR
    (hunt_id='contract_briarhorn_stag' AND area_id IS NULL AND route_node IS NULL AND tower_floor IS NULL AND enemy_id='briarhorn_stag') OR
    (hunt_id='contract_drowned_revenant' AND area_id IS NULL AND route_node IS NULL AND tower_floor IS NULL AND enemy_id='drowned_revenant') OR
    (hunt_id='contract_ironbound_marauder' AND area_id IS NULL AND route_node IS NULL AND tower_floor IS NULL AND enemy_id='ironbound_marauder') OR
    (hunt_id='contract_bramble_gnasher' AND area_id IS NULL AND route_node IS NULL AND tower_floor IS NULL AND enemy_id='bramble_gnasher') OR
    (hunt_id='contract_bonebound_archer' AND area_id IS NULL AND route_node IS NULL AND tower_floor IS NULL AND enemy_id='bonebound_archer')
  ),
  CHECK(tower_floor IS NULL OR (hunt_id IS NULL AND area_id IS NULL AND route_node IS NULL AND (
    (tower_floor=1 AND enemy_id='tower_ashbound_acolyte') OR
    (tower_floor=2 AND enemy_id='tower_rift_hound') OR
    (tower_floor=3 AND enemy_id='tower_ironroot_sentinel') OR
    (tower_floor=4 AND enemy_id='tower_ember_hexer') OR
    (tower_floor=5 AND enemy_id='tower_gilded_executioner') OR
    (tower_floor=6 AND enemy_id='tower_voidfang_stalker') OR
    (tower_floor=7 AND enemy_id='tower_soulbound_duelist') OR
    (tower_floor=8 AND enemy_id='tower_ashen_warlock') OR
    (tower_floor=9 AND enemy_id='tower_graveglass_juggernaut') OR
    (tower_floor=10 AND enemy_id='tower_ascendant_warden') OR
    (tower_floor=11 AND enemy_id='tower_hollow_sentry') OR
    (tower_floor=12 AND enemy_id='tower_veil_weaver') OR
    (tower_floor=13 AND enemy_id='tower_ossuary_hound') OR
    (tower_floor=14 AND enemy_id='tower_rune_carver') OR
    (tower_floor=15 AND enemy_id='tower_hollow_inquisitor') OR
    (tower_floor=16 AND enemy_id='tower_cinder_seraph') OR
    (tower_floor=17 AND enemy_id='tower_mirror_wraith') OR
    (tower_floor=18 AND enemy_id='tower_obsidian_guard') OR
    (tower_floor=19 AND enemy_id='tower_rift_oracle') OR
    (tower_floor=20 AND enemy_id='tower_sanctum_reaver') OR
    (tower_floor=21 AND enemy_id='tower_ashen_manticore') OR
    (tower_floor=22 AND enemy_id='tower_dusk_paladin') OR
    (tower_floor=23 AND enemy_id='tower_void_archon') OR
    (tower_floor=24 AND enemy_id='tower_thronekeeper') OR
    (tower_floor=25 AND enemy_id='tower_hollow_sovereign') OR
    (tower_floor=26 AND enemy_id='tower_frostbound_sentinel') OR
    (tower_floor=27 AND enemy_id='tower_riftclaw_beast') OR
    (tower_floor=28 AND enemy_id='tower_glacial_confessor') OR
    (tower_floor=29 AND enemy_id='tower_voidforged_knight') OR
    (tower_floor=30 AND enemy_id='tower_frozen_dreadlord') OR
    (tower_floor=31 AND enemy_id='tower_ashen_justiciar') OR
    (tower_floor=32 AND enemy_id='tower_abyssal_harbinger') OR
    (tower_floor=33 AND enemy_id='tower_rune_devourer') OR
    (tower_floor=34 AND enemy_id='tower_obsidian_judicator') OR
    (tower_floor=35 AND enemy_id='tower_sundered_regent') OR
    (tower_floor=36 AND enemy_id='tower_emberbound_vanguard') OR
    (tower_floor=37 AND enemy_id='tower_soulfire_witch') OR
    (tower_floor=38 AND enemy_id='tower_onyx_behemoth') OR
    (tower_floor=39 AND enemy_id='tower_eclipse_knight') OR
    (tower_floor=40 AND enemy_id='tower_cinder_king') OR
    (tower_floor=41 AND enemy_id='tower_astral_sentinel') OR
    (tower_floor=42 AND enemy_id='tower_starfall_huntress') OR
    (tower_floor=43 AND enemy_id='tower_celestial_devourer') OR
    (tower_floor=44 AND enemy_id='tower_eclipsed_archon') OR
    (tower_floor=45 AND enemy_id='tower_astral_sovereign') OR
    (tower_floor=46 AND enemy_id='tower_eternal_warden') OR
    (tower_floor=47 AND enemy_id='tower_nightmare_seraph') OR
    (tower_floor=48 AND enemy_id='tower_worldbreaker') OR
    (tower_floor=49 AND enemy_id='tower_oblivion_reaper') OR
    (tower_floor=50 AND enemy_id='tower_eternal_monarch')
  )))
) STRICT;

INSERT INTO combat_encounters_v45
  (id,start_request_id,character_id,enemy_id,enemy_name,enemy_level,enemy_health,enemy_max_health,
   enemy_attack,enemy_defense,enemy_evasion,xp_reward,gold_reward,status,turn,last_events,
   started_at,updated_at,completed_at,route_node,area_id,tower_floor,hunt_id)
SELECT id,start_request_id,character_id,enemy_id,enemy_name,enemy_level,enemy_health,enemy_max_health,
       enemy_attack,enemy_defense,enemy_evasion,xp_reward,gold_reward,status,turn,last_events,
       started_at,updated_at,completed_at,route_node,area_id,tower_floor,hunt_id
FROM combat_encounters;

CREATE TEMP TABLE saved_potion_usage_v45 AS SELECT encounter_id,used FROM encounter_potion_usage;
CREATE TEMP TABLE saved_cooldowns_v45 AS SELECT encounter_id,ability_id,ready_turn FROM encounter_ability_cooldowns;
DROP TABLE encounter_ability_cooldowns;
DROP TABLE encounter_potion_usage;
DROP TABLE combat_encounters;
ALTER TABLE combat_encounters_v45 RENAME TO combat_encounters;
CREATE UNIQUE INDEX one_active_encounter_per_character ON combat_encounters(character_id) WHERE status='active';
CREATE INDEX combat_encounters_character_time ON combat_encounters(character_id,started_at DESC);
CREATE INDEX route_victories ON combat_encounters(character_id,route_node) WHERE status='victory' AND route_node IS NOT NULL;
CREATE INDEX area_victories ON combat_encounters(character_id,area_id,enemy_id) WHERE status='victory' AND area_id IS NOT NULL;
CREATE INDEX combat_tower_progress ON combat_encounters(character_id,tower_floor,status) WHERE tower_floor IS NOT NULL;

CREATE TABLE encounter_potion_usage (encounter_id TEXT PRIMARY KEY REFERENCES combat_encounters(id) ON DELETE RESTRICT, used INTEGER NOT NULL CHECK(used BETWEEN 1 AND 2)) STRICT;
INSERT INTO encounter_potion_usage SELECT encounter_id,used FROM saved_potion_usage_v45;
DROP TABLE saved_potion_usage_v45;
CREATE TABLE encounter_ability_cooldowns (encounter_id TEXT NOT NULL REFERENCES combat_encounters(id) ON DELETE CASCADE, ability_id TEXT NOT NULL, ready_turn INTEGER NOT NULL CHECK(ready_turn >= 0), PRIMARY KEY(encounter_id,ability_id)) STRICT;
INSERT INTO encounter_ability_cooldowns SELECT encounter_id,ability_id,ready_turn FROM saved_cooldowns_v45;
DROP TABLE saved_cooldowns_v45;
CREATE INDEX journal_victories_by_day ON combat_encounters(character_id,completed_at,enemy_id) WHERE status='victory';
CREATE UNIQUE INDEX one_ascension_victory ON combat_encounters(character_id) WHERE status='victory' AND area_id='class_advancement' AND enemy_id='ascension_guardian';


INSERT INTO schema_migrations(version) VALUES (45);
