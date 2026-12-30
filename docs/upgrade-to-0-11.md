# Upgrade to 0.11.0

What to change when you move an app from 0.10.0 to 0.11.0. Update all
`@ghostvue/*` packages together. From 0.9.0, go through
[Upgrade to 0.10.0](./upgrade-to-0-10.md) first.

## Changes you will see {#visible}

| Change                                                                                                                                                                                                                                                                                    | If you need to act                                                                                                                         |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| A themed [button](/components/button#keep-focus), or a [link](/components/link) that looks like one, with only `aria-disabled="true"` now looks disabled. It used to look available. A loading button looks as before. The move buttons of a [transfer list](/components/transfer) follow | Remove your own workaround: `data-state="disabled"` on the button, or CSS that dims `[aria-disabled='true']`, which would now dim it twice |
