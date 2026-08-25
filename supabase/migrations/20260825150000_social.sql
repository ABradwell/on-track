-- The social layer: activity events, and what a follower may see.
--
-- The governing decision here is that PROGRESS IS SHAREABLE AND MONEY IS NOT.
-- A follower can see that you finished a skill or hit a goal, your level, and
-- your streak. They cannot see a salary, an outgoing, a contribution amount, a
-- goal's cost, or a surplus. Following someone is not an invitation to audit
-- their finances, and a couple sharing a tracker today may not be a couple
-- later.
--
-- That boundary is enforced in the database rather than by the client choosing
-- what to render, because a client can be changed and a policy cannot be
-- talked around.

-- ---------------------------------------------------------------------------
-- Activity events
--
-- The table lands here rather than in the initial migration: it is part of the
-- social feature and there was nothing to read or write it before now.
-- ---------------------------------------------------------------------------

create table public.activity_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null,
  -- Carries only what is safe to share. See the note at the top of this file.
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.activity_events enable row level security;

-- Emitted by trigger rather than by application code, so the feed cannot drift
-- from what actually happened and a second client gets it for free.
create or replace function public.emit_node_completed()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare node_title text; tree_title text;
begin
  -- Only on the transition into complete, so re-saving does not repost.
  if new.status <> 'complete' or (tg_op = 'UPDATE' and old.status = 'complete') then
    return new;
  end if;

  select n.title, t.title into node_title, tree_title
  from public.nodes n
  join public.trees t on t.id = n.tree_id
  where n.id = new.node_id;

  insert into public.activity_events (user_id, kind, payload)
  values (
    new.user_id,
    'node_completed',
    jsonb_build_object('node_id', new.node_id, 'node_title', node_title, 'tree_title', tree_title)
  );

  return new;
end;
$$;

create trigger node_progress_emits_activity
  after insert or update on public.node_progress
  for each row execute function public.emit_node_completed();

create or replace function public.emit_goal_completed()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status <> 'complete' or (tg_op = 'UPDATE' and old.status = 'complete') then
    return new;
  end if;

  -- Deliberately carries the goal's NAME and not its cost. What someone is
  -- working towards is shareable; what it costs them is not.
  insert into public.activity_events (user_id, kind, payload)
  values (new.user_id, 'goal_completed', jsonb_build_object('goal_id', new.id, 'goal_name', new.name));

  return new;
end;
$$;

create trigger goals_emit_activity
  after insert or update on public.goals
  for each row execute function public.emit_goal_completed();

create index activity_events_user_time_idx
  on public.activity_events (user_id, created_at desc);

-- Readable by the person it belongs to, and by anyone whose follow they have
-- accepted. Nothing writes to it but the triggers above.
create policy activity_events_select on public.activity_events
  for select to authenticated
  using (
    user_id = auth.uid()
    or exists (
      select 1 from public.follows f
      where f.follower_id = auth.uid()
        and f.followee_id = activity_events.user_id
        and f.status = 'accepted'
    )
  );

-- ---------------------------------------------------------------------------
-- What a follower may see of someone's progress
-- ---------------------------------------------------------------------------

-- SECURITY DEFINER because the caller has no read access to the followed
-- user's node_progress, and should not be given any: this function is the
-- entire surface, and it returns no financial column at all.
--
-- The stats are recomputed here rather than selected from player_stats, which
-- is security_invoker and would evaluate against the caller's own rows.
create or replace function public.followed_player_stats()
returns table (
  user_id uuid,
  display_name text,
  avatar_sprite text,
  earned_xp bigint,
  nodes_completed bigint,
  trees_completed bigint
)
language sql
stable
security definer
set search_path = public
as $$
  select
    p.id,
    p.display_name,
    p.avatar_sprite,
    coalesce(skills.earned_xp, 0)::bigint,
    coalesce(skills.nodes_completed, 0)::bigint,
    coalesce(trees.trees_completed, 0)::bigint
  from public.follows f
  join public.profiles p on p.id = f.followee_id

  left join lateral (
    select sum(n.xp_value) as earned_xp, count(*) as nodes_completed
    from public.node_progress np
    join public.nodes n on n.id = np.node_id
    where np.user_id = p.id and np.status = 'complete'
  ) skills on true

  left join lateral (
    select count(*) as trees_completed
    from (
      select t.id
      from public.trees t
      join public.nodes n on n.tree_id = t.id
      left join public.node_progress np on np.node_id = n.id and np.user_id = p.id
      where t.owner_id = p.id
      group by t.id
      having count(*) filter (where np.status is distinct from 'complete') = 0
    ) done
  ) trees on true

  where f.follower_id = auth.uid() and f.status = 'accepted';
$$;

revoke all on function public.followed_player_stats() from public;
grant execute on function public.followed_player_stats() to authenticated;
