-- =========================================================
-- TASK COMPLETION AND PARENT STATUS INTEGRITY
-- =========================================================

-- A parent task's status is always derived from its children.
-- Leaf tasks can be completed manually.
-- Completed timestamps are maintained by the database.

create or replace function public.enforce_task_completion_rules()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
    child_count integer;
    all_complete boolean;
begin
    select
        count(*),
        coalesce(bool_and(status = 'completed'), false)
    into child_count, all_complete
    from public.tasks
    where parent_task_id = new.id;

    if child_count > 0 then
        if all_complete then
            new.status := 'completed';
        else
            new.status := 'pending';
        end if;
    end if;

    if new.status = 'completed' then
        if tg_op = 'UPDATE' and old.status = 'completed' then
            new.completed_at := coalesce(
                new.completed_at,
                old.completed_at,
                now()
            );
        else
            new.completed_at := coalesce(new.completed_at, now());
        end if;
    else
        new.completed_at := null;
    end if;

    return new;
end;
$$;

create trigger enforce_task_completion_rules_trigger
before insert or update on public.tasks
for each row
execute function public.enforce_task_completion_rules();


-- Record completion events without accessing OLD on INSERT.
create or replace function public.record_task_completion()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    linked_goals uuid[];
    should_record boolean := false;
begin
    if tg_op = 'INSERT' then
        should_record := new.status = 'completed';
    elsif tg_op = 'UPDATE' then
        should_record :=
            new.status = 'completed'
            and old.status is distinct from 'completed';
    end if;

    if should_record then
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

-- Recreate the trigger to ensure it uses the corrected function.
drop trigger if exists task_completion_history_trigger
on public.tasks;

create trigger task_completion_history_trigger
after insert or update of status on public.tasks
for each row
execute function public.record_task_completion();

