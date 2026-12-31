# Upgrade to 0.12.0

What to change when you move an app from 0.11.0 to 0.12.0. Update all
`@ghostvue/*` packages together. From 0.10.0, go through
[Upgrade to 0.11.0](./upgrade-to-0-11.md) first.

## Changes you will see {#visible}

| Change                                                                                                                                               | If you need to act                                                                                                   |
| ---------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| [`GhostInput`](/components/input#date) accepts `type="date"`, so the type `GhostInputType` has the new member `'date'`                               | Add a case to a `switch` or a `Record` of yours that has to cover every type                                         |
| In the type `GhostInputRootProps` of `useGhostInput`, `value` is optional. It is absent with `type="date"`, and there for every other type as before | Only if your code reads `rootProps.value.value` in TypeScript: read the `value` that `useGhostInput` returns instead |
