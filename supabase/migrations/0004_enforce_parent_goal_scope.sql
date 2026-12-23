-- A task cannot be moved under a parent from another Goal.
create or replace function public.enforce_parent_goal_scope()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    current_goal_id uuid;
    parent_goal_id uuid;
begin
    if new.parent_task_id is null then
        return new;
    end if;

    select goal_id
    into current_goal_id
    from public.task_goals
    where task_id = new.id;

    select goal_id
    into parent_goal_id
    from public.task_goals
    where task_id = new.parent_task_id;

    if current_goal_id is not null
       and current_goal_id is distinct from parent_goal_id then
        raise exception
            'A task and its parent must belong to the same Goal.';
    end if;

    return new;
end;
$$;

drop trigger if exists enforce_parent_goal_scope_trigger
on public.tasks;

create trigger enforce_parent_goal_scope_trigger
before update of parent_task_id on public.tasks
for each row
execute function public.enforce_parent_goal_scope();
