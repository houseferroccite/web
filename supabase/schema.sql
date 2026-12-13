-- PulsePlan Supabase schema
-- Run in Supabase SQL Editor, then run sharing.sql for shared tasks.

create extension if not exists pgcrypto;

-- ---------- Enums ----------
do $$ begin
  create type public.task_category as enum ('work', 'home', 'health', 'family', 'personal');
exception when duplicate_object then null; end $$;

-- ---------- Tables ----------
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  title text not null check (char_length(trim(title)) > 0),
  notes text not null default '',
  due_date date not null,
  due_time time without time zone,
  category public.task_category not null default 'personal',
  is_done boolean not null default false,
  reminder_minutes int not null default -1 check (reminder_minutes in (-1, 0, 15, 30, 60)),
  sync_calendar boolean not null default false,
  calendar_event_id text,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.monthly_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  month_key text not null check (month_key ~ '^[0-9]{4}-[0-9]{2}$'),
  title text not null check (char_length(trim(title)) > 0),
  category public.task_category not null default 'personal',
  current_value int not null default 0 check (current_value >= 0),
  target_value int not null default 1 check (target_value > 0),
  unit text not null default 'шаг',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint monthly_goals_progress_check check (current_value <= target_value)
);

create table if not exists public.user_gamification (
  user_id uuid primary key references auth.users(id) on delete cascade,
  xp int not null default 0 check (xp >= 0),
  level int not null default 1 check (level >= 1),
  streak_days int not null default 0 check (streak_days >= 0),
  last_active_date date,
  unlocked_achievements text[] not null default '{}',
  updated_at timestamptz not null default now()
);

-- ---------- Indexes ----------
create index if not exists tasks_user_due_idx on public.tasks (user_id, due_date, due_time);
create index if not exists tasks_user_updated_idx on public.tasks (user_id, updated_at desc);
create index if not exists monthly_goals_user_month_idx on public.monthly_goals (user_id, month_key);
create index if not exists monthly_goals_user_updated_idx on public.monthly_goals (user_id, updated_at desc);

-- ---------- updated_at trigger ----------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_tasks_updated_at on public.tasks;
create trigger set_tasks_updated_at
before update on public.tasks
for each row execute function public.set_updated_at();

drop trigger if exists set_monthly_goals_updated_at on public.monthly_goals;
create trigger set_monthly_goals_updated_at
before update on public.monthly_goals
for each row execute function public.set_updated_at();

drop trigger if exists set_user_gamification_updated_at on public.user_gamification;
create trigger set_user_gamification_updated_at
before update on public.user_gamification
for each row execute function public.set_updated_at();

-- ---------- Auto-create gamification row ----------
create or replace function public.handle_new_user_gamification()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.user_gamification (user_id)
  values (new.id)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_gamification on auth.users;
create trigger on_auth_user_created_gamification
after insert on auth.users
for each row execute function public.handle_new_user_gamification();

-- ---------- RLS ----------
alter table public.tasks enable row level security;
alter table public.monthly_goals enable row level security;
alter table public.user_gamification enable row level security;

drop policy if exists "tasks_select_own" on public.tasks;
create policy "tasks_select_own" on public.tasks for select using (auth.uid() = user_id);
drop policy if exists "tasks_insert_own" on public.tasks;
create policy "tasks_insert_own" on public.tasks for insert with check (auth.uid() = user_id);
drop policy if exists "tasks_update_own" on public.tasks;
create policy "tasks_update_own" on public.tasks for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "tasks_delete_own" on public.tasks;
create policy "tasks_delete_own" on public.tasks for delete using (auth.uid() = user_id);

drop policy if exists "goals_select_own" on public.monthly_goals;
create policy "goals_select_own" on public.monthly_goals for select using (auth.uid() = user_id);
drop policy if exists "goals_insert_own" on public.monthly_goals;
create policy "goals_insert_own" on public.monthly_goals for insert with check (auth.uid() = user_id);
drop policy if exists "goals_update_own" on public.monthly_goals;
create policy "goals_update_own" on public.monthly_goals for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "goals_delete_own" on public.monthly_goals;
create policy "goals_delete_own" on public.monthly_goals for delete using (auth.uid() = user_id);

drop policy if exists "gamification_select_own" on public.user_gamification;
create policy "gamification_select_own" on public.user_gamification for select using (auth.uid() = user_id);
drop policy if exists "gamification_insert_own" on public.user_gamification;
create policy "gamification_insert_own" on public.user_gamification for insert with check (auth.uid() = user_id);
drop policy if exists "gamification_update_own" on public.user_gamification;
create policy "gamification_update_own" on public.user_gamification for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ---------- Realtime ----------
do $$ begin
  alter publication supabase_realtime add table public.tasks;
exception when duplicate_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.monthly_goals;
exception when duplicate_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.user_gamification;
exception when duplicate_object then null; end $$;

-- ---------- Gamification RPC ----------
create or replace function public.apply_gamification_event(
  p_event text,
  p_xp int default 0,
  p_day date default current_date,
  p_achievement text default null
)
returns public.user_gamification
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_row public.user_gamification;
  v_xp int := greatest(0, coalesce(p_xp, 0));
  v_today date := coalesce(p_day, current_date);
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  insert into public.user_gamification (user_id)
  values (v_uid)
  on conflict (user_id) do nothing;

  select * into v_row
  from public.user_gamification
  where user_id = v_uid
  for update;

  if p_event in ('task_completed', 'goal_step') then
    v_row.xp := v_row.xp + v_xp;

    if v_row.last_active_date is null then
      v_row.streak_days := 1;
    elsif v_row.last_active_date = v_today then
      v_row.streak_days := greatest(v_row.streak_days, 1);
    elsif v_row.last_active_date = (v_today - interval '1 day')::date then
      v_row.streak_days := v_row.streak_days + 1;
    else
      v_row.streak_days := 1;
    end if;

    v_row.last_active_date := v_today;
  elsif p_event = 'undo_task' then
    v_row.xp := greatest(0, v_row.xp - v_xp);
  elsif p_event = 'unlock_achievement' then
    -- no XP change, only achievement append below
    null;
  else
    raise exception 'Unknown gamification event: %', p_event;
  end if;

  v_row.level := greatest(1, floor(v_row.xp / 150)::int + 1);

  if p_achievement is not null and length(trim(p_achievement)) > 0 then
    if not (v_row.unlocked_achievements @> array[p_achievement]) then
      v_row.unlocked_achievements := array_append(v_row.unlocked_achievements, p_achievement);
    end if;
  end if;

  update public.user_gamification
  set xp = v_row.xp,
      level = v_row.level,
      streak_days = v_row.streak_days,
      last_active_date = v_row.last_active_date,
      unlocked_achievements = v_row.unlocked_achievements,
      updated_at = now()
  where user_id = v_uid
  returning * into v_row;

  return v_row;
end;
$$;

grant execute on function public.apply_gamification_event(text, int, date, text) to authenticated;
