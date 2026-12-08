CREATE TABLE gemstone_vault_clears_v36 (
 character_id TEXT NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
 utc_day TEXT NOT NULL CHECK(length(utc_day)=10),
 encounter_id TEXT NOT NULL UNIQUE,
 tier_id TEXT NOT NULL CHECK(tier_id IN ('normal','hard','elite')),
 rewards_json TEXT NOT NULL CHECK(json_valid(rewards_json)),
 PRIMARY KEY(character_id,utc_day,encounter_id)
) STRICT;
INSERT INTO gemstone_vault_clears_v36 SELECT * FROM gemstone_vault_clears;
DROP TABLE gemstone_vault_clears;
ALTER TABLE gemstone_vault_clears_v36 RENAME TO gemstone_vault_clears;
CREATE TRIGGER vault_two_daily_limit BEFORE INSERT ON gemstone_vault_clears
WHEN (SELECT count(*) FROM gemstone_vault_clears WHERE character_id=NEW.character_id AND utc_day=NEW.utc_day)>=2
BEGIN SELECT RAISE(ABORT,'vault daily limit'); END;
CREATE TABLE daily_potion_mail_claims (
 character_id TEXT NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
 utc_day TEXT NOT NULL CHECK(length(utc_day)=10),
 claimed_at TEXT NOT NULL,
 PRIMARY KEY(character_id,utc_day)
) STRICT;
INSERT INTO schema_migrations(version) VALUES (36);
