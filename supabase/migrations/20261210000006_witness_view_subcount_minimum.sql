-- Privacy fix: the minimum cell size of 3 applies to every count in the public view, not only the total.
-- Before, a site-month with 3 or more reports could return a sub-count of 1 or 2 (for example "1 unlit").
-- Now each sub-count is NULL unless that sub-count itself is at least 3. The view stays security definer
-- on purpose (raw report rows are not readable by anon) and keeps its grants.
create or replace view public.witness_site_month as
select
  site_id,
  to_char(date_trunc('month', observed_at at time zone 'UTC'), 'YYYY-MM') as month,
  case when count(*) >= 3 then count(*) end as reports,
  case when count(*) filter (where lit = 'unlit') >= 3
       then count(*) filter (where lit = 'unlit') end as unlit,
  case when count(*) filter (where smell <> 'none') >= 3
       then count(*) filter (where smell <> 'none') end as smell,
  case when count(*) filter (where smoke = 'black') >= 3
       then count(*) filter (where smoke = 'black') end as black_smoke,
  case when count(*) filter (where noise in ('louder_than_usual', 'hissing')) >= 3
       then count(*) filter (where noise in ('louder_than_usual', 'hissing')) end as loud
from public.witness_reports
where status = 'accepted' and not is_test
group by site_id, date_trunc('month', observed_at at time zone 'UTC');

comment on view public.witness_site_month is
  'Intentionally security definer: exposes only aggregate counts. Every count, the total and each sub-count, is NULL below the minimum cell size of 3.';
