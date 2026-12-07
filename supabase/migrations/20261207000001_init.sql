-- FlareWitness initial schema.
-- Principles: the public can read the hash log and aggregate counts, nothing else.
-- All writes come from server code using the service role key. No IP addresses, device
-- identifiers, names, phone numbers or raw GPS are stored.

-- ---------------------------------------------------------------------------
-- Trained-witness cohorts (shared group codes, no personal data)
-- ---------------------------------------------------------------------------
create table public.witness_cohorts (
  id          uuid primary key default gen_random_uuid(),
  label       text not null,
  code_hash   text not null unique,       -- sha256 of the cohort code
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);
alter table public.witness_cohorts enable row level security;

-- ---------------------------------------------------------------------------
-- Witness reports
-- ---------------------------------------------------------------------------
create table public.witness_reports (
  id               uuid primary key,                      -- generated on the phone: retries cannot duplicate
  site_id          text not null check (site_id ~ '^[a-z0-9-]{3,32}$'),
  observed_at      timestamptz not null,                  -- device time; may be wrong on cheap phones
  received_at      timestamptz not null default now(),
  lit              text not null check (lit in ('lit','unlit','unsure')),
  smoke            text not null check (smoke in ('none','white','grey','black','other')),
  smell            text not null check (smell in ('none','slight','strong')),
  noise            text not null check (noise in ('none','usual','louder_than_usual','hissing')),
  photo_path       text,
  voice_path       text,
  lang             text not null check (lang in ('en','pcm')),
  cohort_id        uuid references public.witness_cohorts(id),
  is_test          boolean not null default false,
  status           text not null default 'pending' check (status in ('pending','accepted','rejected')),
  consent_version  text not null,
  app_version      text not null,
  constraint observed_not_in_future check (observed_at <= now() + interval '1 day')
);
create index witness_reports_site_month_idx on public.witness_reports (site_id, observed_at);
alter table public.witness_reports enable row level security;
-- No policies: anon and authenticated roles cannot read or write this table.

-- Public aggregate view. Cells with fewer than 3 reports return NULL counts, so a single
-- witness can never be picked out. Test reports and unaccepted reports are excluded.
create view public.witness_site_month as
select
  site_id,
  to_char(date_trunc('month', observed_at at time zone 'UTC'), 'YYYY-MM') as month,
  case when count(*) >= 3 then count(*) end                                  as reports,
  case when count(*) >= 3 then count(*) filter (where lit = 'unlit') end     as unlit,
  case when count(*) >= 3 then count(*) filter (where smell <> 'none') end   as smell,
  case when count(*) >= 3 then count(*) filter (where smoke = 'black') end   as black_smoke,
  case when count(*) >= 3 then count(*) filter (where noise in ('louder_than_usual','hissing')) end as loud
from public.witness_reports
where status = 'accepted' and not is_test
group by site_id, date_trunc('month', observed_at at time zone 'UTC');
comment on view public.witness_site_month is
  'Intentionally security definer: exposes only aggregate counts with a minimum cell size of 3.';
revoke all on public.witness_site_month from public;
grant select on public.witness_site_month to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Submission throttle (bucket = hash of IP plus a daily salt; raw IPs are never stored)
-- ---------------------------------------------------------------------------
create table public.submission_throttle (
  bucket_hash   text not null,
  window_start  timestamptz not null,
  count         integer not null default 0,
  primary key (bucket_hash, window_start)
);
alter table public.submission_throttle enable row level security;

create function public.throttle_hit(p_bucket text, p_limit integer, p_window interval default interval '1 hour')
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  w timestamptz := date_bin(p_window, now(), timestamptz '2026-01-01 00:00:00+00');
  c integer;
begin
  insert into public.submission_throttle as t (bucket_hash, window_start, count)
  values (p_bucket, w, 1)
  on conflict (bucket_hash, window_start) do update set count = t.count + 1
  returning t.count into c;
  delete from public.submission_throttle where window_start < now() - interval '48 hours';
  return c <= p_limit;
end;
$$;
revoke all on function public.throttle_hit(text, integer, interval) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Append-only, hash-chained log of evidence packet hashes
-- ---------------------------------------------------------------------------
create table public.hash_log (
  seq              bigint generated always as identity primary key,
  sha256           text not null unique check (sha256 ~ '^[0-9a-f]{64}$'),
  kind             text not null default 'packet' check (kind in ('packet')),
  site_id          text not null,
  month            text not null check (month ~ '^\d{4}-\d{2}$'),
  model_version    text not null,
  logged_at        timestamptz not null default clock_timestamp(),
  prev_entry_hash  text not null,
  entry_hash       text not null unique
);
alter table public.hash_log enable row level security;
create policy "hash log is public" on public.hash_log for select to anon, authenticated using (true);
-- No insert, update or delete policies: only the service role (which bypasses RLS) can insert.

-- The chain is computed in the database so a client cannot supply its own values.
-- entry_hash = sha256(seq|sha256|kind|site_id|month|model_version|logged_at_utc|prev_entry_hash)
-- where logged_at_utc is formatted as YYYY-MM-DDTHH:MI:SS.UUUUUUZ. The genesis prev hash is 64 zeros.
create function public.hash_log_chain() returns trigger
language plpgsql
set search_path = public
as $$
declare
  prev text;
begin
  perform pg_advisory_xact_lock(hashtext('flarewitness.hash_log'));
  select entry_hash into prev from public.hash_log order by seq desc limit 1;
  new.prev_entry_hash := coalesce(prev, repeat('0', 64));
  new.logged_at := clock_timestamp();
  new.entry_hash := encode(sha256(convert_to(concat_ws('|',
      new.seq, new.sha256, new.kind, new.site_id, new.month, new.model_version,
      to_char(new.logged_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'),
      new.prev_entry_hash), 'UTF8')), 'hex');
  return new;
end;
$$;
create trigger hash_log_chain_trg before insert on public.hash_log
  for each row execute function public.hash_log_chain();

create function public.hash_log_forbid_change() returns trigger
language plpgsql
as $$
begin
  raise exception 'hash_log is append only';
end;
$$;
create trigger hash_log_no_update_delete before update or delete on public.hash_log
  for each row execute function public.hash_log_forbid_change();
create trigger hash_log_no_truncate before truncate on public.hash_log
  for each statement execute function public.hash_log_forbid_change();

-- ---------------------------------------------------------------------------
-- Private storage for witness photos and voice notes (uploads use server-issued signed URLs)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('witness-media', 'witness-media', false, 3145728,
        array['image/jpeg','image/webp','audio/webm','audio/ogg','audio/mp4'])
on conflict (id) do nothing;
