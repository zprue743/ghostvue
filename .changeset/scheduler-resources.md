---
'@ghostvue/core': minor
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

`GhostScheduler` shows rooms, people or machines side by side. Pass `resources` and
`eventResource`, and the timeline has one column for each, with its title above it. Events
of different resources no longer count as overlapping, and day columns and the agenda name
the resource as text. Shaded and selected intervals can belong to one resource with
`resourceId`, and `startCreate` gets the column that a span was drawn in.

With `reassignable`, a drag sideways or the new Resource field in the editor moves an
event to another resource. The request then has `resource: { original, proposed }`: save
`resource.proposed` with the times, or the event goes back to its old one. It is off
unless you set it, and without `resources` nothing changes.

Your CSS meets one new part, `resource`, and the editor's new field has
`data-scheduler-part="resource-field"`.
