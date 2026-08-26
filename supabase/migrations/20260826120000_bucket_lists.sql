-- Bucket lists: a tree whose nodes cost money.
--
-- This is not a new subsystem. Most of it was already here and unconnected:
-- goals.node_id ties a goal to a node, linkGoalPrerequisites() in
-- packages/core turns a node's prerequisite edges into the allocator's
-- prerequisiteGoalIds, and the allocator already refuses to fund a goal whose
-- prerequisites are outstanding. What was missing was a node that carries a
-- cost, and a way to say a tree is a list of things to do rather than skills to
-- learn. That is all this adds.
--
-- The consequence is the reason to do it this way rather than as a flat list:
-- a bucket list makes the money advice better. Funding the reef dive before the
-- certification that it requires is money sitting idle, and the graph is the
-- only thing that knows.

create type public.tree_kind as enum ('skill', 'bucket');

alter table public.trees
  add column kind public.tree_kind not null default 'skill';

-- An estimate carried by the template, not a commitment. The commitment is a
-- goal, and the goal's target_cost_pence is what someone actually decided to
-- save. Null means the item costs nothing, which plenty of them do — a bucket
-- list is not a shopping list.
alter table public.nodes
  add column cost_pence bigint check (cost_pence is null or cost_pence > 0);

-- Superseded by cost_pence. This was an untyped placeholder for exactly the
-- above and was never read by anything; keeping both would be two ways to say
-- one thing.
alter table public.nodes drop column goal_template;

-- ---------------------------------------------------------------------------
-- player_stats, restated so that "complete an entire skill tree" means one
--
-- The Mastery achievement is worded "Complete an entire skill tree". Ticking
-- off a bucket list is a different accomplishment and must not satisfy it, so
-- trees_completed now counts skill trees only. Every other column is unchanged.
-- XP is deliberately left alone: doing a bucket-list item earns its XP.
-- ---------------------------------------------------------------------------

create or replace view public.player_stats
with (security_invoker = on)
as
select
  p.id as user_id,
  coalesce(skills.earned_xp, 0)::bigint     as earned_xp,
  coalesce(skills.nodes_completed, 0)::bigint as nodes_completed,
  coalesce(money.total_saved_pence, 0)::bigint as total_saved_pence,
  coalesce(goals.goals_completed, 0)::bigint   as goals_completed,
  coalesce(goals.goals_completed_early, 0)::bigint as goals_completed_early,
  coalesce(trees.trees_completed, 0)::bigint   as trees_completed
from public.profiles p

left join lateral (
  select
    sum(n.xp_value) as earned_xp,
    count(*)        as nodes_completed
  from public.node_progress np
  join public.nodes n on n.id = np.node_id
  where np.user_id = p.id and np.status = 'complete'
) skills on true

left join lateral (
  select sum(amount_pence) as total_saved_pence
  from public.contributions c
  where c.user_id = p.id
) money on true

left join lateral (
  select
    count(*) filter (where g.status = 'complete') as goals_completed,
    -- Early means it landed in or before its deadline month.
    count(*) filter (
      where g.status = 'complete'
        and g.target_month is not null
        and g.completed_at is not null
        and to_char(g.completed_at, 'YYYY-MM') <= g.target_month
    ) as goals_completed_early
  from public.goals g
  where g.user_id = p.id
) goals on true

left join lateral (
  -- A tree counts as complete only when it has nodes and none of them is
  -- outstanding. An empty tree is not an achievement.
  select count(*) as trees_completed
  from (
    select t.id
    from public.trees t
    join public.nodes n on n.tree_id = t.id
    left join public.node_progress np
      on np.node_id = n.id and np.user_id = p.id
    where t.owner_id = p.id
      and t.kind = 'skill'
    group by t.id
    having count(*) filter (where np.status is distinct from 'complete') = 0
  ) completed_trees
) trees on true;
