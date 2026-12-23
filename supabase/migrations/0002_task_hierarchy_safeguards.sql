-- Safely record every transition into completed status.
create or replace function public.record_task_completion()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    linked_goals uuid[];
    was_completed boolean := false;
begin
    if tg_op = 'UPDATE' then
        was_completed := old.status = 'completed';
    end if;

    if new.status = 'completed' and not was_completed then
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

-- Keep parent status consistent with its children.
create or replace function public.enforce_parent_task_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    child_count integer;
    all_complete boolean;
begin
    select count(*), coalesce(bool_and(status = 'completed'), false)
    into child_count, all_complete
    from public.tasks
    where parent_task_id = new.id;

    if child_count > 0 then
        if all_complete then
            new.status := 'completed';
            new.completed_at := coalesce(new.completed_at, now());
        else
            new.status := 'pending';
            new.completed_at := null;
        end if;
    end if;

    return new;
end;
$$;

drop trigger if exists enforce_parent_task_status_trigger
on public.tasks;

create trigger enforce_parent_task_status_trigger
before update of status on public.tasks
for each row
execute function public.enforce_parent_task_status();
