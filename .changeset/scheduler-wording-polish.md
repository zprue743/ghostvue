---
'@ghostvue/vue': patch
---

`GhostScheduler` text reads more cleanly, follows the `locale`'s hour cycle, and shows a rejected reschedule as an error. Default text changes, so update tests that assert on it:

- `timeZoneLabel` ends with a full stop, so the clock-change and other sentences after it no longer run on: "Times in Central Time (America/Chicago)." (was "Times in Central Time (America/Chicago)").
- In a 24-hour locale (`h23` or `h24`, such as `en-GB`), every clock the scheduler writes pads the hour: axis labels, event and agenda times, clock-change and skipped-time sentences, editor text and announcements read "00:00" and "09:30" (was "0:00" and "9:30"). 12-hour locales such as `en-US` are unchanged ("9:30 AM").
- In a 24-hour locale the default Start time prefill is `09:30` (was `9:30 AM`), `timeHint` is "For example, 09:30 or 21:30." (was "For example, 9:30 AM or 21:30.") and `timeUnreadable` is "Enter a time like 09:30 or 21:30." (was "Enter a time like 9:30 AM or 21:30."). The default parser still reads both forms, and 12-hour locales keep the old text.
- Agenda times leave out the date their day heading already names, also in a multi-day range: "9:00 AM to 10:00 AM, 1 hour" under "Tuesday, June 8" (was "Tuesday, June 8 at 9:00 AM to Tuesday, June 8 at 10:00 AM, 1 hour"). A start on an earlier date, and an end on a later date than the start, keep their dates. Timeline times and announcements are unchanged.
- The Select toggle shows the short visible text "Select" in both views. Its accessible name is still `selectButton` ("Select Workshop"), now through `aria-label`, and starts with the visible text. New message key `selectButtonLabel` (default "Select") overrides the visible text; existing `selectButton` overrides keep naming the toggle. Tests or styles that read the toggle's text content should read its accessible name instead.
- The editor's rejection alert (`data-scheduler-part="reschedule-error"`) carries `data-tone="danger"`, so the inline alert recipe shows it in the danger tone. Its text and announcement are unchanged.
