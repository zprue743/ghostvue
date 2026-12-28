---
'@ghostvue/core': minor
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

`GhostBoard` can show lanes, such as one for each team. Pass `lanes` and `cardLane`,
and every lane shows every column. **Move to…** starts with a Lane field, and a card can
be dragged to another lane. Each request then has `fromLaneId` and `toLaneId`, and your
app must save `toLaneId`. The `laneHeading` slot replaces a lane's heading. Nothing
changes without `lanes`. If you translate all messages, add `laneField`, `chooseLane` and
`laneLeft`. The board recipe lays out the lanes and keeps their columns in line, also
with a long lane name, and `@ghostvue/core/board` checks moves between them on a server
(`boardCards` is new).
