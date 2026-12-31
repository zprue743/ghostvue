# Upgrade to 0.12.0

What to change when you move an app from 0.11.0 to 0.12.0. Update all
`@ghostvue/*` packages together. From 0.10.0 or older, first go through
[Upgrade to 0.11.0](./upgrade-to-0-11.md) and the pages that it names.

## Changes you will see {#visible}

| Change                                                                                                                                                                                                                                                                     | If you need to act                                                                                                                                                                                                                    |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Breaking for some TypeScript apps.** `onValueChange` of [`useGhostCalendar`](/components/calendar#activation-events-and-controlled-empty) reports a cleared date or range as `null`. It used to report `undefined`. A calendar for several dates reports `[]`, as before | Only if you call `useGhostCalendar` yourself: add `null` to the type of your handler and of the value that it stores, and compare with `null` where you compared with `undefined`. `GhostCalendar` and the date pickers do not change |
