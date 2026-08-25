-- Behavioural tests for the schema.
--
-- Run by scripts/test-schema.sh against a throwaway Postgres. Every check
-- raises on failure, so the script fails loudly rather than printing something
-- nobody reads. These cover the parts that are easy to get quietly wrong:
-- derived views, RLS isolation, and the constraints.

\set ON_ERROR_STOP on

create schema if not exists dev;

create or replace function dev.check(condition boolean, label text) returns void
language plpgsql as $$
begin
  if condition then
    raise notice 'ok   %', label;
  else
    raise exception 'FAIL %', label;
  end if;
end $$;

-- The RLS checks below run as `authenticated`, which must still be able to
-- reach the assertion helper.
grant usage on schema dev to authenticated;
grant execute on all functions in schema dev to authenticated;

grant usage on schema public to authenticated;
grant all on all tables in schema public to authenticated;
grant all on all sequences in schema public to authenticated;

-- Two users, created the way Supabase creates them.
insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111', 'aiden@example.com', '{"full_name":"Aiden"}'),
  ('22222222-2222-2222-2222-222222222222', 'partner@example.com', '{"full_name":"Partner"}');

-- ---------------------------------------------------------------------------
-- The new-user trigger
-- ---------------------------------------------------------------------------
do $$ begin
  perform dev.check((select count(*) from public.profiles) = 2, 'trigger creates a profile per user');
  perform dev.check((select count(*) from public.player_state) = 2, 'trigger creates player_state');
  perform dev.check(
    (select display_name from public.profiles where id = '11111111-1111-1111-1111-111111111111') = 'Aiden',
    'display name comes from OAuth metadata');
end $$;

-- ---------------------------------------------------------------------------
-- Fixture: a tree, its nodes, goals and contributions
-- ---------------------------------------------------------------------------
insert into public.trees (id, owner_id, title) values
  ('bbbbbbbb-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'Jewellery');

insert into public.nodes (id, tree_id, title, xp_value) values
  ('cccccccc-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000001', 'Safety', 10),
  ('cccccccc-0000-0000-0000-000000000002', 'bbbbbbbb-0000-0000-0000-000000000001', 'Sawing', 20),
  ('cccccccc-0000-0000-0000-000000000003', 'bbbbbbbb-0000-0000-0000-000000000001', 'Soldering', 40);

insert into public.node_progress (user_id, node_id, status) values
  ('11111111-1111-1111-1111-111111111111', 'cccccccc-0000-0000-0000-000000000001', 'complete'),
  ('11111111-1111-1111-1111-111111111111', 'cccccccc-0000-0000-0000-000000000002', 'complete'),
  ('11111111-1111-1111-1111-111111111111', 'cccccccc-0000-0000-0000-000000000003', 'in_progress');

insert into public.goals (id, user_id, name, target_cost_pence, target_month, status, completed_at) values
  ('aaaaaaaa-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'Bench', 120000, '2027-07', 'active', null),
  ('aaaaaaaa-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 'Course', 35000, '2026-09', 'complete', '2026-08-20'),
  ('aaaaaaaa-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111', 'Kiln', 50000, '2026-06', 'complete', '2026-08-20');

insert into public.contributions (user_id, goal_id, amount_pence, occurred_on) values
  ('11111111-1111-1111-1111-111111111111', 'aaaaaaaa-0000-0000-0000-000000000001', 20000, '2026-07-01'),
  ('11111111-1111-1111-1111-111111111111', 'aaaaaaaa-0000-0000-0000-000000000001', 15000, '2026-08-01'),
  ('11111111-1111-1111-1111-111111111111', 'aaaaaaaa-0000-0000-0000-000000000002', 35000, '2026-08-02');

-- ---------------------------------------------------------------------------
-- goal_balances
-- ---------------------------------------------------------------------------
do $$
declare saved bigint; remaining bigint;
begin
  select saved_pence, remaining_pence into saved, remaining
  from public.goal_balances where goal_id = 'aaaaaaaa-0000-0000-0000-000000000001';

  perform dev.check(saved = 35000, 'goal_balances sums the ledger');
  perform dev.check(remaining = 85000, 'goal_balances computes what is left');

  select remaining_pence into remaining
  from public.goal_balances where goal_id = 'aaaaaaaa-0000-0000-0000-000000000003';
  perform dev.check(remaining = 50000, 'a goal with no contributions is fully outstanding');
end $$;

-- ---------------------------------------------------------------------------
-- player_stats
-- ---------------------------------------------------------------------------
do $$
declare s record;
begin
  select * into s from public.player_stats
  where user_id = '11111111-1111-1111-1111-111111111111';

  -- Safety 10 + Sawing 20. Soldering is in progress and must not count.
  perform dev.check(s.earned_xp = 30, 'earned_xp sums only completed nodes');
  perform dev.check(s.nodes_completed = 2, 'nodes_completed excludes in-progress');
  perform dev.check(s.total_saved_pence = 70000, 'total_saved sums every contribution');
  perform dev.check(s.goals_completed = 2, 'goals_completed counts completed goals');
  -- Course was due 2026-09 and landed 2026-08: early. Kiln was due 2026-06 and
  -- landed 2026-08: late, so it must not count.
  perform dev.check(s.goals_completed_early = 1, 'goals_completed_early excludes a late finish');
  -- One node is still in progress, so the tree is not complete.
  perform dev.check(s.trees_completed = 0, 'an unfinished tree does not count as complete');
end $$;

-- Finish the tree and confirm it flips.
update public.node_progress set status = 'complete'
where user_id = '11111111-1111-1111-1111-111111111111'
  and node_id = 'cccccccc-0000-0000-0000-000000000003';

do $$
declare s record;
begin
  select * into s from public.player_stats
  where user_id = '11111111-1111-1111-1111-111111111111';

  perform dev.check(s.trees_completed = 1, 'a fully completed tree counts');
  perform dev.check(s.earned_xp = 70, 'earned_xp picks up the newly completed node');
end $$;

-- The other user has done nothing, and must read as zero rather than null.
do $$
declare s record;
begin
  select * into s from public.player_stats
  where user_id = '22222222-2222-2222-2222-222222222222';

  perform dev.check(s.earned_xp = 0, 'a new player has zero xp, not null');
  perform dev.check(s.total_saved_pence = 0, 'a new player has zero saved, not null');
end $$;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
set role authenticated;

set test.uid = '11111111-1111-1111-1111-111111111111';
do $$ begin
  perform dev.check((select count(*) from public.goals) = 3, 'owner sees their own goals');
  perform dev.check((select count(*) from public.contributions) = 3, 'owner sees their contributions');
end $$;

set test.uid = '22222222-2222-2222-2222-222222222222';
do $$ begin
  perform dev.check((select count(*) from public.goals) = 0, 'RLS hides another user''s goals');
  perform dev.check((select count(*) from public.contributions) = 0, 'RLS hides another user''s contributions');
  perform dev.check((select count(*) from public.goal_balances) = 0, 'RLS hides another user''s balances');
  perform dev.check((select count(*) from public.trees) = 0, 'RLS hides a private tree');
  perform dev.check(
    (select coalesce(sum(earned_xp), 0) from public.player_stats
     where user_id = '11111111-1111-1111-1111-111111111111') = 0,
    'player_stats leaks no xp for another user');
end $$;

do $$ begin
  begin
    insert into public.goals (user_id, name, target_cost_pence)
    values ('11111111-1111-1111-1111-111111111111', 'Injected', 100);
    raise exception 'FAIL RLS allowed a cross-user insert';
  exception when insufficient_privilege then
    raise notice 'ok   RLS blocks a cross-user insert';
  end;
end $$;

reset role;

-- A shared tree becomes visible.
update public.trees set visibility = 'public' where id = 'bbbbbbbb-0000-0000-0000-000000000001';
set role authenticated;
set test.uid = '22222222-2222-2222-2222-222222222222';
do $$ begin
  perform dev.check((select count(*) from public.trees) = 1, 'a public tree is visible to others');
  perform dev.check((select count(*) from public.nodes) = 3, 'nodes inherit their tree''s visibility');
end $$;
reset role;

-- ---------------------------------------------------------------------------
-- Constraints
-- ---------------------------------------------------------------------------
do $$ begin
  begin
    insert into public.goals (user_id, name, target_cost_pence, target_month)
    values ('11111111-1111-1111-1111-111111111111', 'Bad', 100, '2027-13');
    raise exception 'FAIL an invalid month was accepted';
  exception when check_violation then raise notice 'ok   month format is enforced'; end;

  begin
    insert into public.goals (user_id, name, target_cost_pence)
    values ('11111111-1111-1111-1111-111111111111', 'Free', 0);
    raise exception 'FAIL a zero-cost goal was accepted';
  exception when check_violation then raise notice 'ok   a goal must cost something'; end;

  begin
    insert into public.follows (follower_id, followee_id)
    values ('11111111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111');
    raise exception 'FAIL a self-follow was accepted';
  exception when check_violation then raise notice 'ok   self-follow is rejected'; end;

  begin
    insert into public.node_edges (tree_id, from_node, to_node)
    values ('bbbbbbbb-0000-0000-0000-000000000001',
            'cccccccc-0000-0000-0000-000000000001',
            'cccccccc-0000-0000-0000-000000000001');
    raise exception 'FAIL a self-loop edge was accepted';
  exception when check_violation then raise notice 'ok   a node cannot require itself'; end;

  begin
    insert into public.income_sources (user_id, gross_annual_pence, pension_bps)
    values ('11111111-1111-1111-1111-111111111111', 5200000, 12000);
    raise exception 'FAIL a pension over 100%% was accepted';
  exception when check_violation then raise notice 'ok   pension basis points are bounded'; end;
end $$;

-- ---------------------------------------------------------------------------
-- The achievement catalogue is seeded
-- ---------------------------------------------------------------------------
do $$ begin
  perform dev.check((select count(*) from public.achievements) = 11, 'achievements are seeded');
end $$;

-- ---------------------------------------------------------------------------
-- Social: activity events and the follower privacy boundary
--
-- The governing rule is that progress is shareable and money is not. These
-- assertions are the ones that matter most in the whole file: a mistake here
-- leaks someone's finances to anyone who follows them.
-- ---------------------------------------------------------------------------

do $$
declare node_events int; goal_events int;
begin
  select count(*) into node_events from public.activity_events
  where user_id = '11111111-1111-1111-1111-111111111111' and kind = 'node_completed';
  select count(*) into goal_events from public.activity_events
  where user_id = '11111111-1111-1111-1111-111111111111' and kind = 'goal_completed';

  -- Two nodes were inserted complete, and a third was later updated to complete.
  perform dev.check(node_events = 3, 'completing a node emits an activity event');
  -- Two goals were inserted already complete.
  perform dev.check(goal_events = 2, 'completing a goal emits an activity event');
end $$;

-- Re-saving something already complete must not repost it.
update public.node_progress set notes = 'touched'
where user_id = '11111111-1111-1111-1111-111111111111'
  and node_id = 'cccccccc-0000-0000-0000-000000000001';

do $$
declare node_events int;
begin
  select count(*) into node_events from public.activity_events
  where user_id = '11111111-1111-1111-1111-111111111111' and kind = 'node_completed';

  perform dev.check(node_events = 3, 'editing a completed node does not repost it');
end $$;

do $$
declare payload jsonb;
begin
  select ae.payload into payload from public.activity_events ae
  where ae.kind = 'goal_completed' limit 1;

  perform dev.check(payload ? 'goal_name', 'a goal event carries the goal name');
  -- The whole point of the boundary: what you are saving for is shareable,
  -- what it costs you is not.
  perform dev.check(not (payload ? 'target_cost_pence'), 'a goal event carries no cost');
  perform dev.check(not (payload ? 'amount_pence'), 'a goal event carries no amount');
end $$;

-- A stranger sees nothing.
set role authenticated;
set test.uid = '22222222-2222-2222-2222-222222222222';
do $$ begin
  perform dev.check((select count(*) from public.activity_events) = 0,
    'activity is hidden from someone who does not follow you');
  perform dev.check((select count(*) from public.followed_player_stats()) = 0,
    'followed_player_stats returns nothing without a follow');
end $$;
reset role;

-- A pending follow request grants nothing.
insert into public.follows (follower_id, followee_id, status)
values ('22222222-2222-2222-2222-222222222222', '11111111-1111-1111-1111-111111111111', 'pending');

set role authenticated;
set test.uid = '22222222-2222-2222-2222-222222222222';
do $$ begin
  perform dev.check((select count(*) from public.activity_events) = 0,
    'a pending follow grants no activity');
  perform dev.check((select count(*) from public.followed_player_stats()) = 0,
    'a pending follow grants no stats');
end $$;
reset role;

-- Accepting it grants progress, and only progress.
update public.follows set status = 'accepted'
where follower_id = '22222222-2222-2222-2222-222222222222'
  and followee_id = '11111111-1111-1111-1111-111111111111';

set role authenticated;
set test.uid = '22222222-2222-2222-2222-222222222222';
do $$
declare s record;
begin
  perform dev.check((select count(*) from public.activity_events) = 5,
    'an accepted follow reveals activity');

  select * into s from public.followed_player_stats() limit 1;
  perform dev.check(s.display_name = 'Aiden', 'followed stats name the person');
  perform dev.check(s.earned_xp = 70, 'followed stats include XP');
  perform dev.check(s.nodes_completed = 3, 'followed stats include skills completed');

  -- The critical assertions. A follower must still see none of the money.
  perform dev.check((select count(*) from public.goals) = 0,
    'a follower still cannot read goals');
  perform dev.check((select count(*) from public.contributions) = 0,
    'a follower still cannot read contributions');
  perform dev.check((select count(*) from public.income_sources) = 0,
    'a follower still cannot read income');
  perform dev.check((select count(*) from public.expenses) = 0,
    'a follower still cannot read outgoings');
  perform dev.check((select count(*) from public.goal_balances) = 0,
    'a follower still cannot read goal balances');
end $$;
reset role;

-- The function must not expose a financial column at all, whoever calls it.
do $$
declare money_columns int;
begin
  select count(*) into money_columns
  from information_schema.columns
  where table_schema = 'public'
    and table_name = 'followed_player_stats'
    and (column_name like '%pence%' or column_name like '%saved%' or column_name like '%cost%');

  perform dev.check(money_columns = 0, 'followed_player_stats exposes no financial column');
end $$;
