-- Expand the existing allowed quest IDs without losing historical claims.
CREATE TABLE daily_quest_claims_v20 (
  character_id TEXT NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
  day TEXT NOT NULL CHECK(length(day)=10),
  quest_id TEXT NOT NULL CHECK(quest_id IN ('victories','variety','regional','hunts','tower')),
  PRIMARY KEY(character_id,day,quest_id)
) STRICT;
INSERT INTO daily_quest_claims_v20 SELECT character_id,day,quest_id FROM daily_quest_claims;
DROP TABLE daily_quest_claims;
ALTER TABLE daily_quest_claims_v20 RENAME TO daily_quest_claims;
INSERT INTO schema_migrations(version) VALUES (20);
