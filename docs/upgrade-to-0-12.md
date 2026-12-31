# Upgrade to 0.12.0

What to change when you move an app from 0.11.0 to 0.12.0. Update all
`@ghostvue/*` packages together. From 0.10.0, go through
[Upgrade to 0.11.0](./upgrade-to-0-11.md) first.

## Changes you will see {#visible}

| Change                                                                                                                                                                                                                                                                          | If you need to act                                                                                                                                                                                                                                                                                                 |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| In the [agenda](/components/scheduler#agenda) of `GhostScheduler`, [shaded times](/components/scheduler#business-hours) are under the heading of their day, without the date that it names. They were one list above the first day. One over several days is under each of them | If your app left shaded times out of the agenda to save room, pass them again. The part `shaded-list` can be there more than once now, and inside `day`: check CSS and tests that expect one. A `messages.shadedInterval` of your own is called once for each day, and `format.interval` gives it the shorter text |
