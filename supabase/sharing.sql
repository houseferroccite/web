-- PulsePlan: совместные задачи (выполнить один раз в Supabase SQL Editor)
-- Владелец делится задачей по email; второй пользователь видит её и может отметить выполнение.

alter table public.tasks
  add column if not exists owner_email text not null default coalesce(auth.jwt() ->> 'email', '');

alter table public.tasks
  add column if not exists shared_with_emails text[] not null default '{}';

update public.tasks t
set owner_email = coalesce(u.email, '')
from auth.users u
where u.id = t.user_id and (t.owner_email is null or t.owner_email = '');

create index if not exists tasks_shared_emails_idx
  on public.tasks using gin (shared_with_emails);

-- Владелец и приглашённые видят задачу
drop policy if exists "tasks_select_own" on public.tasks;
create policy "tasks_select_own" on public.tasks
for select using (
  auth.uid() = user_id
  or lower(coalesce(auth.jwt() ->> 'email', '')) = any (shared_with_emails)
);

-- Владелец и приглашённые могут менять статус/поля
drop policy if exists "tasks_update_own" on public.tasks;
create policy "tasks_update_own" on public.tasks
for update using (
  auth.uid() = user_id
  or lower(coalesce(auth.jwt() ->> 'email', '')) = any (shared_with_emails)
)
with check (
  auth.uid() = user_id
  or lower(coalesce(auth.jwt() ->> 'email', '')) = any (shared_with_emails)
);

-- Приглашённый не может менять владельца и список доступа
create or replace function public.protect_task_sharing()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is distinct from old.user_id then
    if new.user_id is distinct from old.user_id
       or new.shared_with_emails is distinct from old.shared_with_emails
       or new.owner_email is distinct from old.owner_email then
      raise exception 'Only the owner can change task sharing';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists protect_task_sharing on public.tasks;
create trigger protect_task_sharing
before update on public.tasks
for each row execute function public.protect_task_sharing();

create or replace function public.share_task_by_email(p_task_id uuid, p_email text)
returns text[]
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text := lower(trim(p_email));
  v_list text[];
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;
  if v_email = '' or position('@' in v_email) = 0 then
    raise exception 'Invalid email';
  end if;
  if lower(coalesce(auth.jwt() ->> 'email', '')) = v_email then
    raise exception 'Cannot share task with yourself';
  end if;

  select shared_with_emails into v_list
  from public.tasks
  where id = p_task_id and user_id = auth.uid();

  if not found then
    raise exception 'Task not found or access denied';
  end if;

  update public.tasks
  set shared_with_emails = (
    select coalesce(array_agg(distinct e), '{}')
    from unnest(coalesce(v_list, '{}') || v_email) as e
  )
  where id = p_task_id and user_id = auth.uid()
  returning shared_with_emails into v_list;

  return v_list;
end;
$$;

create or replace function public.unshare_task_by_email(p_task_id uuid, p_email text)
returns text[]
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text := lower(trim(p_email));
  v_list text[];
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;

  update public.tasks
  set shared_with_emails = array_remove(shared_with_emails, v_email)
  where id = p_task_id and user_id = auth.uid()
  returning shared_with_emails into v_list;

  if not found then
    raise exception 'Task not found or access denied';
  end if;

  return v_list;
end;
$$;

grant execute on function public.share_task_by_email(uuid, text) to authenticated;
grant execute on function public.unshare_task_by_email(uuid, text) to authenticated;
