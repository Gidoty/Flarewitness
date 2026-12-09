# Moderation of witness reports

The consent screen tells witnesses that "people at FlareWitness check each report before it counts". This file says
what that means in practice. The project lead is the only reviewer for now. A second reviewer is still to be named, and the
witness form should not be promoted widely until that person is in place.

## 1. Who reviews

| Role | Who | Notes |
|---|---|---|
| Reviewer | Gideon Owhonda (project lead) | Confirmed by the owner on 9 December 2026. Needs Supabase dashboard access (service role). Records a short handle such as `rev-gideon` in the database, never a full name. |
| Second reviewer (backup, and for disputed cases) | _The owner will add this person later_ | Until then there is one reviewer. A disputed or site-local report waits for the second reviewer instead of being decided alone. |

Reviewers must not work for, or be paid by, an operator named in published data. A reviewer who lives near a site may review
it only with a second reviewer's agreement.

## 2. What a reviewer sees

The `witness_reports` table, status `pending`. Each row has the chosen site, the observed time, the five answers, the
language, and paths to an optional photo and voice note. There is no name, phone number, account or location. Media files
are in the private `witness-media` bucket and are opened with short-lived signed links from the Supabase dashboard.

## 3. Decision rules

Accept (`status = 'accepted'`, `review_reason = 'ok'`) when the report is plausible and safe to count:
- the site is a published site, and the time is within 60 days (the form already enforces both);
- the answers are consistent (for example, not "burning" with "no flame" noted in a voice note);
- any media shows a flare, the sky or the surroundings only.

Reject (`status = 'rejected'`) with one reason:
- `spam`: repeated, automated or nonsense input;
- `wrong_site`: media or voice note clearly concerns another place;
- `implausible`: contradicts itself or physical reality;
- `duplicate`: the same event reported again by the same person (look for the same time, site and answers);
- `identifies_person`: media shows a face, or a voice note says a name or phone number;
- `unsafe_media`: media shows something harmful or illegal, or could put the sender at risk;
- `other`: explain in the team log, never in the database.

A report that identifies a person is rejected, and its media file is deleted from storage the same day. It is not shown or
forwarded to anyone.

## 4. Counting rules the reviewer does not control

- Only `accepted`, non-test reports are counted. Test reports (`is_test = true`) are never counted.
- A public count appears only when a site and month have at least 3 accepted reports (database view `witness_site_month`).
- A satellite drop is marked corroborated only with at least 2 accepted reports of an unlit flare inside the run window.
- Reports are anonymous, so reviewers cannot tell whether two reports come from one person. The corroboration rule is therefore
  an indication, not proof of independent witnesses. The About page says so.

## 5. How to review (current tooling)

There is no review screen yet. Until one is built, reviewers use the Supabase SQL editor with the service role:

```sql
-- the queue, oldest first
select id, site_id, observed_at, lit, smoke, smell, noise, photo_path, voice_path, lang
from witness_reports where status = 'pending' and not is_test order by received_at;

-- decide one report (the database refuses an incomplete decision)
update witness_reports
set status = 'accepted', reviewed_at = now(), reviewer = 'rev-ada', review_reason = 'ok'
where id = '<report id>';
```

The database check `review_fields_together` makes sure every decision records the time, the reviewer handle and a reason.

## 6. Timing and records (Owner to confirm)

Proposed: review within 3 working days; report the oldest pending report age in the weekly project note. Decisions are
kept as long as the report is kept. The retention period is not yet set (see the privacy notice).

## 7. Problems and takedown

- Anyone who finds a report that identifies them can write to the contact address that will be added to the privacy notice.
  Reports are anonymous, so the sender must describe the site, date and answers so the reviewer can find it. The reviewer
  then rejects it with `identifies_person` and deletes the media.
- A suspected flood of fake reports: the throttle limits each connection to 10 reports an hour. If that is not enough, set
  the Vercel environment variable `WITNESS_THROTTLE_SALT` to a new value and tighten the limit in code. Review is manual, so
  a flood only delays reports and never changes public counts.

## 8. Reports made while data is synthetic

While the site shows test data, `/api/witness` stores every report as a test report. Reviewers ignore them.

## 7. Demo mode and test reports (set up 9 December 2026)

Residents are testing the live site while it shows synthetic data. Every report submitted in that period is test data.

- **Two guards mark it.** The web server sets `is_test = true` whenever the published data is synthetic. The database does the same on its own: while `app_settings.demo_mode = 'true'`, a trigger forces `is_test = true` on every new report, whatever the caller sent. Migration `20261209000005_demo_mode_test_flag.sql`.
- **A test report can never become real.** A trigger rejects any update that changes `is_test` from true to false.
- **Test reports are excluded from every public count.** The public view `witness_site_month` counts only `accepted` reports with `is_test = false`. Raw report rows are not readable by the public at all. Any job that feeds witness counts into the engine must filter the same way (`status = 'accepted' and not is_test`).
- **Reviewing test reports.** They appear in the same queue, marked `is_test`. Review them like any other (accepting one has no public effect), or reject them as `spam` if they are junk.
- **Going live.** Do both steps on the same day, in this order: (1) upload the real nightly files and set `FW_PRIVATE_SOURCE=supabase` in Vercel (see `docs/DATA_SOURCES.md`); (2) run `update public.app_settings set value = 'false' where key = 'demo_mode';`. Reports sent after step 2 are real. Everything sent before stays test data for good.

