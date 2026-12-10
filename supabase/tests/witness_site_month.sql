-- Test for the public view public.witness_site_month. Run it in the Supabase SQL editor, or with the
-- MCP execute_sql tool. It inserts rows, checks the view, and rolls everything back (no data is kept).
-- It fails with an exception that names the broken rule.
do $$
declare
  r record;
  n integer;
begin
  begin
    -- Demo mode forces is_test = true on insert, so switch it off inside this rolled-back block.
    update public.app_settings set value = 'false' where key = 'demo_mode';

    -- Site A: 5 accepted real reports in one month. 4 unlit, 2 smell, 1 black smoke, 3 loud.
    insert into public.witness_reports (id, site_id, observed_at, lit, smoke, smell, noise, lang, is_test, consent_version, app_version) values
      (gen_random_uuid(), 'fwtestaaaa', '2026-11-10', 'unlit', 'black', 'strong', 'hissing',           'en', false, 'v1', 'viewtest'),
      (gen_random_uuid(), 'fwtestaaaa', '2026-11-11', 'unlit', 'none',  'strong', 'hissing',           'en', false, 'v1', 'viewtest'),
      (gen_random_uuid(), 'fwtestaaaa', '2026-11-12', 'unlit', 'none',  'none',   'louder_than_usual', 'en', false, 'v1', 'viewtest'),
      (gen_random_uuid(), 'fwtestaaaa', '2026-11-13', 'unlit', 'none',  'none',   'usual',            'en', false, 'v1', 'viewtest'),
      (gen_random_uuid(), 'fwtestaaaa', '2026-11-14', 'lit',   'none',  'none',   'usual',            'en', false, 'v1', 'viewtest');
    -- Site B: 2 accepted real reports. Everything must be hidden.
    insert into public.witness_reports (id, site_id, observed_at, lit, smoke, smell, noise, lang, is_test, consent_version, app_version) values
      (gen_random_uuid(), 'fwtestbbbb', '2026-11-10', 'unlit', 'none', 'none', 'usual', 'en', false, 'v1', 'viewtest'),
      (gen_random_uuid(), 'fwtestbbbb', '2026-11-11', 'unlit', 'none', 'none', 'usual', 'en', false, 'v1', 'viewtest');
    -- Site C: 4 accepted reports, but all are test reports. Must not appear at all.
    insert into public.witness_reports (id, site_id, observed_at, lit, smoke, smell, noise, lang, is_test, consent_version, app_version)
      select gen_random_uuid(), 'fwtestcccc', '2026-11-10', 'unlit', 'none', 'none', 'usual', 'en', true, 'v1', 'viewtest' from generate_series(1, 4);
    -- Site D: one report still pending review. Must not be counted.
    insert into public.witness_reports (id, site_id, observed_at, lit, smoke, smell, noise, lang, is_test, consent_version, app_version) values
      (gen_random_uuid(), 'fwtestdddd', '2026-11-10', 'unlit', 'none', 'none', 'usual', 'en', false, 'v1', 'viewtest');

    update public.witness_reports
       set status = 'accepted', reviewed_at = now(), reviewer = 'rev-test', review_reason = 'ok'
     where app_version = 'viewtest' and site_id in ('fwtestaaaa', 'fwtestbbbb', 'fwtestcccc');

    select * into r from public.witness_site_month where site_id = 'fwtestaaaa';
    if r.reports is distinct from 5 then raise exception 'FAIL total: expected 5, got %', r.reports; end if;
    if r.unlit is distinct from 4 then raise exception 'FAIL unlit: expected 4, got %', r.unlit; end if;
    if r.loud is distinct from 3 then raise exception 'FAIL loud: expected 3, got %', r.loud; end if;
    if r.smell is not null then raise exception 'FAIL smell: a sub-count of 2 must be hidden, got %', r.smell; end if;
    if r.black_smoke is not null then raise exception 'FAIL black_smoke: a sub-count of 1 must be hidden, got %', r.black_smoke; end if;

    select * into r from public.witness_site_month where site_id = 'fwtestbbbb';
    if r.reports is not null or r.unlit is not null or r.smell is not null or r.black_smoke is not null or r.loud is not null then
      raise exception 'FAIL site with 2 reports: every count must be hidden';
    end if;

    select count(*) into n from public.witness_site_month where site_id in ('fwtestcccc', 'fwtestdddd');
    if n <> 0 then raise exception 'FAIL: test and pending reports must not appear in the view'; end if;

    -- Whatever the data, no non-null count in the whole view may be below 3.
    select count(*) into n from public.witness_site_month
     where least(coalesce(reports, 3), coalesce(unlit, 3), coalesce(smell, 3), coalesce(black_smoke, 3), coalesce(loud, 3)) < 3;
    if n <> 0 then raise exception 'FAIL: % row(s) expose a count below 3', n; end if;

    raise exception 'TEST_PASSED_ROLLBACK';
  exception when others then
    if sqlerrm <> 'TEST_PASSED_ROLLBACK' then raise; end if;
  end;
  raise notice 'witness_site_month: all checks passed, nothing kept';
end $$;
