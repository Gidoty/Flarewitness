-- Private bucket for real nightly VNF-derived files (EOG reply, 9 December 2026).
-- No policies on storage.objects for this bucket: anon and authenticated users cannot read or list it.
-- Only server code with the service role key can.
insert into storage.buckets (id, name, public, file_size_limit)
values ('flarewitness-private', 'flarewitness-private', false, 5242880)
on conflict (id) do update set public = false;
