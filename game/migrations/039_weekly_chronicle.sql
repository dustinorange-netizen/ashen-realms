CREATE TABLE weekly_quest_claims_v39 (
 character_id TEXT NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
 week_start TEXT NOT NULL CHECK(length(week_start)=10 AND coalesce(strftime('%w',week_start),'')='1'),
 quest_id TEXT NOT NULL CHECK(quest_id IN ('weekly_victories','weekly_variety','weekly_hunts','weekly_tower','weekly_vault','weekly_starter_resolve','weekly_starter_variety','weekly_starter_repeat','weekly_completion')),
 PRIMARY KEY(character_id,week_start,quest_id)
) STRICT;
INSERT INTO weekly_quest_claims_v39 SELECT * FROM weekly_quest_claims;
DROP TABLE weekly_quest_claims;
ALTER TABLE weekly_quest_claims_v39 RENAME TO weekly_quest_claims;
INSERT INTO schema_migrations(version) VALUES (39);
