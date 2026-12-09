-- Every witness report submitted while demo mode is on is test data, enforced in the database.
-- The web server already sets is_test from the published data mode. This is the second, independent
-- guard: the database marks the row itself, so a mistake in the web app cannot let a demo report
-- count as real. Public counts (view witness_site_month) already exclude is_test rows.

create table if not exists public.app_settings (
  key   text primary key,
  value text not null
);
alter table public.app_settings enable row level security;  -- no policies: only the service role can read it
revoke all on public.app_settings from anon, authenticated;
insert into public.app_settings (key, value) values ('demo_mode', 'true') on conflict (key) do nothing;

-- While demo mode is on, a new report is always a test report, whatever the caller sent.
create or replace function public.witness_force_test() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if coalesce((select value from public.app_settings where key = 'demo_mode'), 'true') = 'true' then
    new.is_test := true;
  end if;
  return new;
end $$;
revoke all on function public.witness_force_test() from public, anon, authenticated;

drop trigger if exists witness_force_test on public.witness_reports;
create trigger witness_force_test before insert on public.witness_reports
  for each row execute function public.witness_force_test();

-- A test report can never become a real one.
create or replace function public.witness_keep_test() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if old.is_test and not new.is_test then
    raise exception 'a test report cannot be changed into a real report';
  end if;
  return new;
end $$;
revoke all on function public.witness_keep_test() from public, anon, authenticated;

drop trigger if exists witness_keep_test on public.witness_reports;
create trigger witness_keep_test before update on public.witness_reports
  for each row execute function public.witness_keep_test();

-- Anything already stored before this migration was submitted during demo mode.
update public.witness_reports set is_test = true where not is_test;
