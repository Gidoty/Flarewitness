-- Moderation record for witness reports (who decided, when, why). Reviewer is a short handle, never a real name.
alter table public.witness_reports
  add column reviewed_at   timestamptz,
  add column reviewer      text check (reviewer is null or reviewer ~ '^[a-z0-9_-]{2,32}$'),
  add column review_reason text check (review_reason is null or review_reason in
    ('ok','spam','wrong_site','implausible','duplicate','identifies_person','unsafe_media','other')),
  add constraint review_fields_together check (
    (status = 'pending' and reviewed_at is null and reviewer is null)
    or (status in ('accepted','rejected') and reviewed_at is not null and reviewer is not null and review_reason is not null)
  );

-- Test packets can be logged without being mistaken for real ones. The log is append only, so
-- the flag is part of every entry from the start. The table was empty, so the chain function could change safely.
-- entry_hash = sha256(seq|sha256|kind|site_id|month|model_version|is_test|logged_at_utc|prev_entry_hash)
alter table public.hash_log add column is_test boolean not null default false;

create or replace function public.hash_log_chain() returns trigger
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
      new.seq, new.sha256, new.kind, new.site_id, new.month, new.model_version, new.is_test::text,
      to_char(new.logged_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'),
      new.prev_entry_hash), 'UTF8')), 'hex');
  return new;
end;
$$;
