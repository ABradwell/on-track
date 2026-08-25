-- Player statistics, derived rather than stored.
--
-- player_state carries columns for xp, gold and streaks, but every one of them
-- is a function of data already recorded: XP is the sum of completed nodes'
-- values, gold is the contributions ledger, streaks are the months that ledger
-- covers. Storing them as counters means two sources of truth and a drift bug
-- waiting to happen, exactly as with goal balances.
--
-- security_invoker makes the view honour the querying user's RLS. Without it
-- the view owner's permissions would apply and every user's totals would be
-- readable. With it, another user's row appears with zeros rather than their
-- figures, which is also what the partner comparison will need later.

create view public.player_stats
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
    group by t.id
    having count(*) filter (where np.status is distinct from 'complete') = 0
  ) completed_trees
) trees on true;
