-- Seed the achievement catalogue.
--
-- The source of truth is ACHIEVEMENTS in packages/core/src/game/achievements.ts.
-- This file is generated from it, and a test asserts the two agree: the foreign
-- key on user_achievements would otherwise reject an unlock at runtime for an
-- achievement that exists only in code.
--
-- Reference data, so it is upserted rather than inserted, and re-running is safe.

insert into public.achievements (key, title, description, sprite_key) values
  ('first_node', 'First Steps', 'Complete your first skill.', 'boot'),
  ('ten_nodes', 'Apprentice', 'Complete ten skills.', 'hammer'),
  ('tree_complete', 'Mastery', 'Complete an entire skill tree.', 'crown'),
  ('first_goal', 'Saved Up', 'Fully fund your first goal.', 'coin'),
  ('ahead_of_schedule', 'Ahead of Schedule', 'Hit a goal before its deadline.', 'clock'),
  ('streak_3', 'Consistent', 'Contribute three months running.', 'flame'),
  ('streak_12', 'A Full Year', 'Contribute twelve months running.', 'flame_blue'),
  ('saved_1k', 'Four Figures', 'Put away £1,000 in total.', 'chest'),
  ('saved_10k', 'Five Figures', 'Put away £10,000 in total.', 'vault'),
  ('level_5', 'Seasoned', 'Reach level 5.', 'star'),
  ('level_10', 'Veteran', 'Reach level 10.', 'star_gold')
on conflict (key) do update set
  title = excluded.title,
  description = excluded.description,
  sprite_key = excluded.sprite_key;
