# Upgrade to 0.12.0

What to change when you move an app from 0.11.0 to 0.12.0. Update all
`@ghostvue/*` packages together. From 0.10.0, go through
[Upgrade to 0.11.0](./upgrade-to-0-11.md) first.

## Changes you will see {#visible}

| Change                                                                                                                   | If you need to act                                                                                                                                                                         |
| ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A [data table column](/components/data-table#row-headers) has a `rowHeader` option, and its cells are row headers (`th`) | Only if you share column definitions that already set `rowHeader`, for example with a data grid: the data table now does the same. CSS or tests that look for `td` do not find those cells |
