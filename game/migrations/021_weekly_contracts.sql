CREATE TABLE weekly_quest_claims (
 character_id TEXT NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
 week_start TEXT NOT NULL CHECK(length(week_start)=10 AND coalesce(strftime('%w',week_start),'')='1'),
 quest_id TEXT NOT NULL CHECK(quest_id IN ('weekly_victories','weekly_variety','weekly_hunts','weekly_tower')),
 PRIMARY KEY(character_id,week_start,quest_id)
) STRICT;
INSERT INTO schema_migrations(version) VALUES (21);
