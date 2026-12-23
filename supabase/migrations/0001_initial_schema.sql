-- =========================================================
-- GIGAWASHU CAREER JOURNAL
-- Initial database schema
-- PostgreSQL / Supabase
-- =========================================================

create extension if not exists pgcrypto;

-- Private admin identity registry.
-- Admin identity will be registered after creating the
-- Supabase Auth account.
create schema if not exists private;

create table private.admin_users (
    user_id uuid primary key references auth.users(id) on delete cascade,
    created_at timestamptz not null default now()
);

revoke all on schema private from public, anon, authenticated;
revoke all on private.admin_users from public, anon, authenticated;

-- Admin verification function.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
    select exists (
        select 1
        from private.admin_users
        where user_id = (select auth.uid())
    );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- =========================================================
-- GOALS
-- =========================================================

create table public.goals (
    id uuid primary key default gen_random_uuid(),
    title text not null check (length(trim(title)) > 0),
    description text not null default '',
    status text not null default 'not_started'
        check (status in ('not_started', 'active', 'on_hold', 'completed')),
    is_public boolean not null default true,
    sort_order integer not null default 0,
    last_activity_at timestamptz not null default now(),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    archived_at timestamptz
);

create index goals_status_idx on public.goals(status);
create index goals_activity_idx on public.goals(last_activity_at desc);

-- =========================================================
-- TASKS
-- Unlimited hierarchy through parent_task_id.
-- A task can belong to multiple goals through task_goals.
-- =========================================================

create table public.tasks (
    id uuid primary key default gen_random_uuid(),
    title text not null check (length(trim(title)) > 0),
    description text not null default '',
    parent_task_id uuid references public.tasks(id) on delete cascade,
    status text not null default 'pending'
        check (status in ('pending', 'completed')),
    sort_order integer not null default 0,
    completed_at timestamptz,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    check (parent_task_id is null or parent_task_id <> id)
);

create index tasks_parent_idx on public.tasks(parent_task_id);
create index tasks_status_idx on public.tasks(status);

-- Prevent circular parent-child relationships.
create or replace function public.prevent_task_cycles()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
    cycle_found boolean;
begin
    if new.parent_task_id is null then
        return new;
    end if;

    with recursive ancestors(id, parent_task_id) as (
        select t.id, t.parent_task_id
        from public.tasks t
        where t.id = new.parent_task_id

        union all

        select t.id, t.parent_task_id
        from public.tasks t
        join ancestors a on t.id = a.parent_task_id
    )
    select exists (
        select 1 from ancestors where id = new.id
    ) into cycle_found;

    if cycle_found then
        raise exception 'Circular task hierarchy is not allowed.';
    end if;

    return new;
end;
$$;

create trigger prevent_task_cycles_trigger
before insert or update of parent_task_id on public.tasks
for each row execute function public.prevent_task_cycles();

-- =========================================================
-- TASK-GOAL RELATIONSHIP
-- Supports shared tasks across multiple goals.
-- =========================================================

create table public.task_goals (
    task_id uuid not null references public.tasks(id) on delete cascade,
    goal_id uuid not null references public.goals(id) on delete cascade,
    created_at timestamptz not null default now(),
    primary key (task_id, goal_id)
);

create index task_goals_goal_idx on public.task_goals(goal_id);

-- =========================================================
-- JOURNEY
-- Immutable completion-event history.
-- One record per task completion event, including shared tasks.
-- =========================================================

create table public.journey_entries (
    id uuid primary key default gen_random_uuid(),
    task_id uuid references public.tasks(id) on delete set null,
    task_title_snapshot text not null,
    goal_ids uuid[] not null default '{}',
    completed_at timestamptz not null default now(),
    created_at timestamptz not null default now()
);

create index journey_completed_idx
on public.journey_entries(completed_at desc);

-- Record every transition into completed status.
create or replace function public.record_task_completion()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    linked_goals uuid[];
begin
    if new.status = 'completed'
       and (tg_op = 'INSERT' or old.status <> 'completed') then

        select coalesce(array_agg(tg.goal_id), '{}')
        into linked_goals
        from public.task_goals tg
        where tg.task_id = new.id;

        insert into public.journey_entries (
            task_id,
            task_title_snapshot,
            goal_ids,
            completed_at
        )
        values (
            new.id,
            new.title,
            linked_goals,
            coalesce(new.completed_at, now())
        );
    end if;

    return new;
end;
$$;

create trigger task_completion_history_trigger
after insert or update of status on public.tasks
for each row execute function public.record_task_completion();

-- =========================================================
-- AUTOMATIC PARENT TASK STATUS
-- All children complete -> parent completed.
-- Any child pending -> parent pending.
-- No children -> parent pending.
-- =========================================================

create or replace function public.recalculate_task_parent_chain(
    starting_parent_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
    current_parent uuid := starting_parent_id;
    next_parent uuid;
    child_count integer;
    all_complete boolean;
    desired_status text;
begin
    while current_parent is not null loop

        select count(*), coalesce(bool_and(status = 'completed'), false)
        into child_count, all_complete
        from public.tasks
        where parent_task_id = current_parent;

        if child_count = 0 then
            desired_status := 'pending';
        elsif all_complete then
            desired_status := 'completed';
        else
            desired_status := 'pending';
        end if;

        update public.tasks
        set status = desired_status,
            completed_at = case
                when desired_status = 'completed' then coalesce(completed_at, now())
                else null
            end
        where id = current_parent
          and status is distinct from desired_status;

        select parent_task_id
        into next_parent
        from public.tasks
        where id = current_parent;

        current_parent := next_parent;
    end loop;
end;
$$;

create or replace function public.handle_task_hierarchy_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
    if tg_op = 'DELETE' then
        if old.parent_task_id is not null then
            perform public.recalculate_task_parent_chain(old.parent_task_id);
        end if;
        return old;
    end if;

    if new.parent_task_id is not null then
        perform public.recalculate_task_parent_chain(new.parent_task_id);
    end if;

    if tg_op = 'UPDATE'
       and old.parent_task_id is not null
       and old.parent_task_id is distinct from new.parent_task_id then
        perform public.recalculate_task_parent_chain(old.parent_task_id);
    end if;

    return new;
end;
$$;

create trigger task_hierarchy_change_trigger
after insert or update of status, parent_task_id or delete
on public.tasks
for each row execute function public.handle_task_hierarchy_change();

-- =========================================================
-- CAREER JOURNAL
-- =========================================================

create table public.journal_entries (
    id uuid primary key default gen_random_uuid(),
    title text not null check (length(trim(title)) > 0),
    slug text not null unique check (length(trim(slug)) > 0),
    excerpt text not null default '',
    content text not null default '',
    status text not null default 'draft'
        check (status in ('draft', 'published')),
    published_at timestamptz,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create index journal_status_idx on public.journal_entries(status);
create index journal_published_idx on public.journal_entries(published_at desc);

-- =========================================================
-- AUTOMATIC UPDATED_AT
-- =========================================================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
    new.updated_at := now();
    return new;
end;
$$;

create trigger goals_updated_at
before update on public.goals
for each row execute function public.set_updated_at();

create trigger tasks_updated_at
before update on public.tasks
for each row execute function public.set_updated_at();

create trigger journal_updated_at
before update on public.journal_entries
for each row execute function public.set_updated_at();

-- =========================================================
-- GOAL ACTIVITY TRACKING
-- =========================================================

create or replace function public.touch_task_goal_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
    if tg_op = 'DELETE' then
        update public.goals
        set last_activity_at = now()
        where id = old.goal_id;
        return old;
    end if;

    update public.goals
    set last_activity_at = now()
    where id = new.goal_id;

    return new;
end;
$$;

create trigger task_goal_activity_trigger
after insert or delete on public.task_goals
for each row execute function public.touch_task_goal_activity();

create or replace function public.touch_goal_from_task()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
    update public.goals g
    set last_activity_at = now()
    where exists (
        select 1
        from public.task_goals tg
        where tg.goal_id = g.id
          and tg.task_id = new.id
    );

    return new;
end;
$$;

create trigger task_activity_trigger
after update of title, description, status, parent_task_id, sort_order
on public.tasks
for each row execute function public.touch_goal_from_task();

create or replace function public.touch_goal_on_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
    new.last_activity_at := now();
    return new;
end;
$$;

create trigger goal_activity_trigger
before update of title, description, status, is_public, archived_at
on public.goals
for each row execute function public.touch_goal_on_change();

-- =========================================================
-- ROW LEVEL SECURITY
-- =========================================================

alter table public.goals enable row level security;
alter table public.tasks enable row level security;
alter table public.task_goals enable row level security;
alter table public.journey_entries enable row level security;
alter table public.journal_entries enable row level security;

-- GOALS
create policy "Public can read visible goals"
on public.goals for select
to anon, authenticated
using (
    (is_public = true and archived_at is null)
    or (select public.is_admin())
);

create policy "Admin manages goals"
on public.goals for all
to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));

-- TASKS
create policy "Public can read tasks linked to visible goals"
on public.tasks for select
to anon, authenticated
using (
    (select public.is_admin())
    or exists (
        select 1
        from public.task_goals tg
        join public.goals g on g.id = tg.goal_id
        where tg.task_id = tasks.id
          and g.is_public = true
          and g.archived_at is null
    )
);

create policy "Admin manages tasks"
on public.tasks for all
to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));

-- TASK-GOAL LINKS
create policy "Public can read visible task-goal links"
on public.task_goals for select
to anon, authenticated
using (
    (select public.is_admin())
    or exists (
        select 1 from public.goals g
        where g.id = task_goals.goal_id
          and g.is_public = true
          and g.archived_at is null
    )
);

create policy "Admin manages task-goal links"
on public.task_goals for all
to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));

-- JOURNEY
create policy "Public can read visible journey history"
on public.journey_entries for select
to anon, authenticated
using (
    (select public.is_admin())
    or exists (
        select 1
        from public.goals g
        where g.id = any(journey_entries.goal_ids)
          and g.is_public = true
          and g.archived_at is null
    )
);

create policy "Admin manages journey"
on public.journey_entries for all
to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));

-- JOURNAL
create policy "Public can read published journal entries"
on public.journal_entries for select
to anon, authenticated
using (
    status = 'published'
    or (select public.is_admin())
);

create policy "Admin manages journal entries"
on public.journal_entries for all
to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));

-- API permissions
grant select on public.goals to anon, authenticated;
grant select on public.tasks to anon, authenticated;
grant select on public.task_goals to anon, authenticated;
grant select on public.journey_entries to anon, authenticated;
grant select on public.journal_entries to anon, authenticated;

grant insert, update, delete on public.goals to authenticated;
grant insert, update, delete on public.tasks to authenticated;
grant insert, update, delete on public.task_goals to authenticated;
grant insert, update, delete on public.journey_entries to authenticated;
grant insert, update, delete on public.journal_entries to authenticated;

-- =========================================================
-- END INITIAL SCHEMA
-- =========================================================
