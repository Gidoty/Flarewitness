
## Applied state

Project `flarewitness` (free tier, eu-west-2) has migrations 1 and 2 applied (8 Dec 2026). The hash chain was tested in a
rolled-back transaction: genesis prev hash, chaining, database-side hash that matches an independent recomputation,
client-supplied hash values ignored, update blocked.

Known advisor findings, all intended:
- `witness_cohorts`, `witness_reports`, `submission_throttle`: RLS on with no policy, so the public API cannot touch them.
- `witness_site_month`: security definer view on purpose. It returns only counts for accepted, non-test reports, and every count (the total and each sub-count) is NULL below 3. Behaviour test: `supabase/tests/witness_site_month.sql` (rolls back, keeps nothing). Repo guard: `web/tests/supabase-view.test.ts`.
