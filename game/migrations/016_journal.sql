CREATE TABLE daily_quest_claims (character_id TEXT NOT NULL REFERENCES characters(id) ON DELETE CASCADE, day TEXT NOT NULL CHECK(length(day)=10), quest_id TEXT NOT NULL CHECK(quest_id IN ('victories','variety')), PRIMARY KEY(character_id,day,quest_id)) STRICT;
CREATE TABLE character_titles (character_id TEXT PRIMARY KEY REFERENCES characters(id) ON DELETE CASCADE,title_id TEXT NOT NULL) STRICT;
CREATE INDEX journal_victories_by_day ON combat_encounters(character_id,completed_at,enemy_id) WHERE status='victory';
INSERT INTO schema_migrations(version) VALUES (16);
