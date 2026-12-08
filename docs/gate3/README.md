# Gate 3 work in progress: witness flow (started 8 Dec)

Done: consent screen (versioned), witness form (site, lit or unlit, smoke, smell, noise, time, optional photo and voice note),
privacy notice (draft for legal review, no compliance claim), `/api/witness` with validation, daily-salted throttle,
idempotent insert and signed media upload addresses. Reports are stored as test reports while data is synthetic.

Checks: 44 web tests, axe 0 violations on consent, form, error state, privacy and Pidgin pages at 360 px, no overflow.
Database rules tested on the live project in rolled-back transactions: throttle, minimum cell of 3, site code constraint.

Needs from the owner: `SUPABASE_SERVICE_ROLE_KEY` and a long random `WITNESS_THROTTLE_SALT` in Vercel. Until then the form
works but says reports cannot be saved yet (the API answers 503). Not yet done: offline queue (Saturday), operator figures.
Pidgin wording is a draft for the native reviewer.
