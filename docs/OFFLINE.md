# Offline reporting

What happens when a witness has no signal.

- The witness page and privacy page are cached by a service worker (`web/public/sw.js`) after the first visit with a connection. The worker caches only this site's static files and those pages. It never touches `/api`.
- If sending fails because there is no connection or the server is unavailable, the report is saved in the phone's IndexedDB (`flarewitness-queue`), with its photo or voice note if any. The witness sees "Saved on your phone".
- The queue is sent on page load, when the browser reports it is online, every 60 seconds while the page is open, and on the "Send now" button.
- Each report has a random id made on the phone. A repeat send is treated as success by the server, so a lost reply never creates a duplicate.
- A report the server rejects as invalid is dropped, not retried forever.
- Reports are removed from the phone as soon as the server accepts them.

## Limits

- The queue sends only while a FlareWitness page is open. Background Sync is not used yet, because it is not available in every Android browser.
- Clearing browser data deletes unsent reports. The page tells witnesses not to.
- Signed upload links for photos and voice notes expire. If a phone goes offline between the report and the upload, the report counts and the media is lost.
- Private browsing modes may block IndexedDB. The form then shows the normal error and keeps the answers on screen.
- Tested in Chromium (Playwright, 360 px, offline reload, reconnect). Not yet tested on a physical low-end Android phone.
