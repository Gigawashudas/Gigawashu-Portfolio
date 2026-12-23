-- =========================================================
-- ONE TASK BELONGS TO EXACTLY ONE GOAL
-- =========================================================

-- Stop safely if existing data contains tasks linked to
-- multiple goals. Never silently discard relationships.
do $$
begin
    if exists (
        select task_id
        from public.task_goals
        group by task_id
        having count(*) > 1
    ) then
        raise exception
            'Migration stopped: some tasks belong to multiple goals. Resolve these relationships before applying this migration.';
    end if;
end;
$$;

-- Enforce at most one Goal per task.
create unique index if not exists task_goals_one_goal_per_task
on public.task_goals(task_id);

-- Validate Goal ownership of parent and child tasks.
create or replace function public.enforce_task_goal_ownership()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    parent_id uuid;
    parent_goal_id uuid;
begin
    if tg_op = 'UPDATE'
       and (
           old.task_id is distinct from new.task_id
           or old.goal_id is distinct from new.goal_id
       ) then
        raise exception
            'A task cannot be moved to another Goal.';
    end if;

    select parent_task_id
    into parent_id
    from public.tasks
    where id = new.task_id;

    if parent_id is not null then
        select goal_id
        into parent_goal_id
        from public.task_goals
        where task_id = parent_id;

        if parent_goal_id is distinct from new.goal_id then
            raise exception
                'A subtask must belong to the same Goal as its parent task.';
        end if;
    end if;

    if exists (
        select 1
        from public.tasks child
        join public.task_goals child_link
            on child_link.task_id = child.id
        where child.parent_task_id = new.task_id
          and child_link.goal_id is distinct from new.goal_id
    ) then
        raise exception
            'A parent task and its subtasks must belong to the same Goal.';
    end if;

    return new;
end;
$$;

drop trigger if exists task_goal_ownership_trigger
on public.task_goals;

create trigger task_goal_ownership_trigger
before insert or update on public.task_goals
for each row
execute function public.enforce_task_goal_ownership();
