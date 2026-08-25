-- on-track initial schema
--
-- Conventions used throughout:
--   * All money is bigint PENCE. Never numeric, never float. A savings
--     projection compounds over a 40+ month horizon and fractional-penny drift
--     becomes visible to the user as an off-by-a-few-pounds total.
--   * Row Level Security is enabled on every table, with no exceptions.
--   * Timestamps are timestamptz, defaulted in the database, never by client.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------

create type public.region as enum ('rest_of_uk', 'scotland');

create type public.pension_scheme as enum ('salary_sacrifice', 'net_pay', 'relief_at_source');

create type public.student_loan_plan as enum ('none', 'plan_1', 'plan_2', 'plan_4', 'plan_5');

create type public.expense_frequency as enum ('monthly', 'weekly', 'annual');

create type public.goal_kind as enum ('purchase', 'experience', 'milestone');

create type public.goal_status as enum ('active', 'complete', 'abandoned');

create type public.tree_visibility as enum ('private', 'friends', 'public');

create type public.node_status as enum ('locked', 'available', 'in_progress', 'complete');

create type public.follow_status as enum ('pending', 'accepted');

-- ---------------------------------------------------------------------------
-- Shared triggers
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Profiles and player state
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default 'Adventurer',
  avatar_sprite text not null default 'default',
  region public.region not null default 'rest_of_uk',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.player_state (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  xp integer not null default 0 check (xp >= 0),
  level integer not null default 1 check (level >= 1),
  -- Mirrors real money saved. Displayed as coins.
  gold_pence bigint not null default 0 check (gold_pence >= 0),
  current_streak integer not null default 0 check (current_streak >= 0),
  longest_streak integer not null default 0 check (longest_streak >= 0),
  -- 'YYYY-MM' of the last month with a logged contribution.
  last_contribution_month text,
  updated_at timestamptz not null default now()
);

-- Guarantees there is never a signed-in user without a profile to hang data on.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1), 'Adventurer')
  )
  on conflict (id) do nothing;

  insert into public.player_state (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Money
-- ---------------------------------------------------------------------------

create table public.income_sources (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  label text not null default 'Salary',
  gross_annual_pence bigint not null check (gross_annual_pence >= 0),
  -- Basis points, so 5% is 500. Avoids storing a float.
  pension_bps integer not null default 0 check (pension_bps between 0 and 10000),
  pension_scheme public.pension_scheme not null default 'salary_sacrifice',
  student_loan_plan public.student_loan_plan not null default 'none',
  has_postgraduate_loan boolean not null default false,
  tax_year text not null default '2026-27',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index income_sources_user_idx on public.income_sources (user_id) where is_active;

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  label text not null,
  amount_pence bigint not null check (amount_pence >= 0),
  frequency public.expense_frequency not null default 'monthly',
  category text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index expenses_user_idx on public.expenses (user_id) where is_active;

-- ---------------------------------------------------------------------------
-- Skill trees
--
-- Structure (trees, nodes, node_edges) is separate from progress
-- (node_progress). Two people can work the same tree at their own pace, and
-- forking a template carries its structure without carrying someone's progress.
-- ---------------------------------------------------------------------------

create table public.trees (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  description text,
  theme_color text not null default 'sky',
  visibility public.tree_visibility not null default 'private',
  forked_from uuid references public.trees (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index trees_owner_idx on public.trees (owner_id);

create table public.nodes (
  id uuid primary key default gen_random_uuid(),
  tree_id uuid not null references public.trees (id) on delete cascade,
  title text not null,
  description text,
  tier integer not null default 0 check (tier >= 0),
  -- Null means "use the computed layout". Set by hand-placing in the editor.
  pos_x double precision,
  pos_y double precision,
  sprite_key text not null default 'node',
  xp_value integer not null default 10 check (xp_value >= 0),
  -- Optional suggested cost, so a node can become a goal in one tap.
  goal_template jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index nodes_tree_idx on public.nodes (tree_id);

create table public.node_edges (
  tree_id uuid not null references public.trees (id) on delete cascade,
  -- The prerequisite.
  from_node uuid not null references public.nodes (id) on delete cascade,
  -- The node it unlocks.
  to_node uuid not null references public.nodes (id) on delete cascade,
  primary key (from_node, to_node),
  -- A node cannot be its own prerequisite. Longer cycles are caught by
  -- findCycles() in packages/core before save.
  constraint node_edges_no_self_loop check (from_node <> to_node)
);

create index node_edges_tree_idx on public.node_edges (tree_id);

create table public.node_progress (
  user_id uuid not null references public.profiles (id) on delete cascade,
  node_id uuid not null references public.nodes (id) on delete cascade,
  status public.node_status not null default 'locked',
  started_at timestamptz,
  completed_at timestamptz,
  notes text,
  updated_at timestamptz not null default now(),
  primary key (user_id, node_id)
);

-- ---------------------------------------------------------------------------
-- Goals
-- ---------------------------------------------------------------------------

create table public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  description text,
  target_cost_pence bigint not null check (target_cost_pence > 0),
  priority smallint not null default 3 check (priority between 1 and 5),
  -- 'YYYY-MM'. Day precision is noise for monthly budgeting.
  target_month text check (target_month ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  kind public.goal_kind not null default 'purchase',
  node_id uuid references public.nodes (id) on delete set null,
  status public.goal_status not null default 'active',
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index goals_user_idx on public.goals (user_id) where status = 'active';

-- The ledger. A goal's saved balance is derived from this, never stored, so it
-- cannot desync. It is also what powers streaks and the contribution history.
create table public.contributions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  goal_id uuid not null references public.goals (id) on delete cascade,
  amount_pence bigint not null check (amount_pence <> 0),
  occurred_on date not null default current_date,
  note text,
  created_at timestamptz not null default now()
);

create index contributions_goal_idx on public.contributions (goal_id);
create index contributions_user_month_idx on public.contributions (user_id, occurred_on);

-- security_invoker makes the view respect the querying user's RLS rather than
-- the view owner's, which would otherwise leak every user's balances.
create view public.goal_balances
with (security_invoker = on)
as
select
  g.id as goal_id,
  g.user_id,
  g.target_cost_pence,
  coalesce(sum(c.amount_pence), 0)::bigint as saved_pence,
  greatest(g.target_cost_pence - coalesce(sum(c.amount_pence), 0), 0)::bigint as remaining_pence
from public.goals g
left join public.contributions c on c.goal_id = g.id
group by g.id, g.user_id, g.target_cost_pence;

-- ---------------------------------------------------------------------------
-- Achievements
-- ---------------------------------------------------------------------------

create table public.achievements (
  key text primary key,
  title text not null,
  description text not null,
  sprite_key text not null default 'badge'
);

create table public.user_achievements (
  user_id uuid not null references public.profiles (id) on delete cascade,
  achievement_key text not null references public.achievements (key) on delete cascade,
  unlocked_at timestamptz not null default now(),
  primary key (user_id, achievement_key)
);

-- ---------------------------------------------------------------------------
-- Social. Tables exist now so the schema never needs reshaping; the UI lands
-- in milestone 4.
-- ---------------------------------------------------------------------------

create table public.follows (
  follower_id uuid not null references public.profiles (id) on delete cascade,
  followee_id uuid not null references public.profiles (id) on delete cascade,
  status public.follow_status not null default 'pending',
  created_at timestamptz not null default now(),
  primary key (follower_id, followee_id),
  constraint follows_no_self check (follower_id <> followee_id)
);

create index follows_followee_idx on public.follows (followee_id, status);

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------

create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger player_state_set_updated_at before update on public.player_state
  for each row execute function public.set_updated_at();
create trigger income_sources_set_updated_at before update on public.income_sources
  for each row execute function public.set_updated_at();
create trigger expenses_set_updated_at before update on public.expenses
  for each row execute function public.set_updated_at();
create trigger trees_set_updated_at before update on public.trees
  for each row execute function public.set_updated_at();
create trigger nodes_set_updated_at before update on public.nodes
  for each row execute function public.set_updated_at();
create trigger node_progress_set_updated_at before update on public.node_progress
  for each row execute function public.set_updated_at();
create trigger goals_set_updated_at before update on public.goals
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.player_state enable row level security;
alter table public.income_sources enable row level security;
alter table public.expenses enable row level security;
alter table public.trees enable row level security;
alter table public.nodes enable row level security;
alter table public.node_edges enable row level security;
alter table public.node_progress enable row level security;
alter table public.goals enable row level security;
alter table public.contributions enable row level security;
alter table public.achievements enable row level security;
alter table public.user_achievements enable row level security;
alter table public.follows enable row level security;

-- Whether the current user may see a tree. Milestone 4 relaxes this to include
-- friends and public trees; keeping it in one function means that change is a
-- single edit rather than a sweep across policies.
create or replace function public.can_read_tree(target uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.trees t
    where t.id = target
      and (
        t.owner_id = auth.uid()
        or t.visibility = 'public'
        or (
          t.visibility = 'friends'
          and exists (
            select 1 from public.follows f
            where f.follower_id = auth.uid()
              and f.followee_id = t.owner_id
              and f.status = 'accepted'
          )
        )
      )
  );
$$;

-- Profiles are readable by anyone signed in, so a follow list can show names.
create policy profiles_select on public.profiles
  for select to authenticated using (true);
create policy profiles_update on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy player_state_select on public.player_state
  for select to authenticated using (user_id = auth.uid());
create policy player_state_update on public.player_state
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Straightforward owner-only tables.
create policy income_sources_all on public.income_sources
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy expenses_all on public.expenses
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy goals_all on public.goals
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy contributions_all on public.contributions
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy node_progress_all on public.node_progress
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy user_achievements_select on public.user_achievements
  for select to authenticated using (user_id = auth.uid());

-- Trees are readable per the visibility rule, writable only by their owner.
create policy trees_select on public.trees
  for select to authenticated using (public.can_read_tree(id));
create policy trees_insert on public.trees
  for insert to authenticated with check (owner_id = auth.uid());
create policy trees_update on public.trees
  for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy trees_delete on public.trees
  for delete to authenticated using (owner_id = auth.uid());

-- Nodes and edges inherit their tree's permissions.
create policy nodes_select on public.nodes
  for select to authenticated using (public.can_read_tree(tree_id));
create policy nodes_write on public.nodes
  for all to authenticated
  using (exists (select 1 from public.trees t where t.id = tree_id and t.owner_id = auth.uid()))
  with check (exists (select 1 from public.trees t where t.id = tree_id and t.owner_id = auth.uid()));

create policy node_edges_select on public.node_edges
  for select to authenticated using (public.can_read_tree(tree_id));
create policy node_edges_write on public.node_edges
  for all to authenticated
  using (exists (select 1 from public.trees t where t.id = tree_id and t.owner_id = auth.uid()))
  with check (exists (select 1 from public.trees t where t.id = tree_id and t.owner_id = auth.uid()));

-- The achievement catalogue is reference data.
create policy achievements_select on public.achievements
  for select to authenticated using (true);

-- You can see follows you are either side of, and only create your own.
create policy follows_select on public.follows
  for select to authenticated
  using (follower_id = auth.uid() or followee_id = auth.uid());
create policy follows_insert on public.follows
  for insert to authenticated with check (follower_id = auth.uid());
create policy follows_update on public.follows
  for update to authenticated using (followee_id = auth.uid());
create policy follows_delete on public.follows
  for delete to authenticated
  using (follower_id = auth.uid() or followee_id = auth.uid());
