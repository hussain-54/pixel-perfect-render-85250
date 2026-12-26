-- Idempotent system tasks: one open reminder_ref per generated automation key.
-- Owner applies this on isolated Preview; do not run against Production from this sprint.

create unique index if not exists tasks_reminder_ref_unique
  on public.tasks (reminder_ref)
  where reminder_ref is not null;
