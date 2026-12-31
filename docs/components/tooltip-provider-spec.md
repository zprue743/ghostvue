---
schemaVersion: 1.0.0
component: GhostTooltipProvider
components:
  - GhostTooltipProvider
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'Approved for GHO-118 (`GhostTooltipProvider`).'
manifests:
  - packages/vue/manifests/ghost-tooltip-provider.manifest.json
sections:
  purpose:
    applicable: true
  nonGoals:
    applicable: false
    reason: 'Covered within the provider purpose and public API scope.'
  publicApi:
    applicable: true
  stateModel:
    applicable: true
  consumerData:
    applicable: false
    reason: 'Component does not accept consumer data collections or typed item accessors.'
  accessibility:
    applicable: false
    reason: 'Renderless state provider; accessibility attributes belong to GhostTooltipTrigger and GhostTooltipContent.'
  rendering:
    applicable: false
    reason: 'Renderless context provider; emits no DOM elements or styling hooks.'
  environment:
    applicable: false
    reason: 'Provider uses Vue provide/inject and reactive timers with no DOM or touch surface.'
  performance:
    applicable: false
    reason: 'Constant-time context provider managing a single active tooltip timer.'
  composition:
    applicable: false
    reason: 'Standalone context provider with no composed child primitives.'
  testPlan:
    applicable: true
  documentationPlan:
    applicable: false
    reason: 'Documented alongside GhostTooltip in docs/components/tooltip.md.'
  compatibility:
    applicable: true
unresolvedQuestions: []
---

# GhostTooltipProvider specification

**Status:** Approved for GHO-118 (`GhostTooltipProvider`).

## Purpose

`GhostTooltipProvider` groups adjacent `GhostTooltip` instances so pointer moves
between triggers can skip the open delay after a tooltip has already been shown,
matching Radix Tooltip Provider and WAI-ARIA APG timing guidance for
supplemental hover content.

## Public API

Headless export from `@ghostvue/vue`:

- `GhostTooltipProvider` (renderless wrapper; `provide` / `inject` only)
- Types: `GhostTooltipProviderProps`, `GhostTooltipProviderContext`
- Internal since 0.12.0: the context key `ghostTooltipProviderContextKey`

| Prop                | Type     | Default | Contract                                                                            |
| ------------------- | -------- | ------- | ----------------------------------------------------------------------------------- |
| `delayDuration`     | `number` | `700`   | Default open delay for descendant roots that omit `delayDuration`.                  |
| `skipDelayDuration` | `number` | `300`   | Window after a descendant closes during which the next pointer show uses delay `0`. |

`GhostTooltipProvider` has no emits, slots beyond the default, or exposed
methods.

## Behavior

- The **first** pointer-driven open for any tooltip under a provider uses the
  resolved open delay (provider default or per-root override).
- After at least one descendant has opened, the next pointer-driven show uses
  delay `0` when another descendant is still open, or when the pointer reaches a
  new trigger within `skipDelayDuration` of the previous descendant closing.
- **One open tooltip per provider.** When a descendant opens (by pointer,
  focus, or a controlled `open` change), every other open descendant of the
  same provider hides immediately, skipping its `closeDelay`, and emits
  `update:open` with `false`. A controlled descendant whose parent ignores that
  event stays open. Leaving the newly opened trigger still honors its own
  `closeDelay`.
- Per-root `delayDuration` on `GhostTooltip` overrides the provider default for
  delay resolution; skip-delay still applies unless the override path is tested
  with that explicit delay as the base.
- **Keyboard focus** scheduling is unchanged: skip-delay is not applied on
  `focusin`.
- Tooltips **outside** a provider keep today’s defaults (`700` ms when
  `delayDuration` is omitted).

## Test plan

- Unit tests with Vitest fake timers in `GhostTooltipProvider.test.ts`,
  including the handoff in both directions between adjacent tooltips.
- Playwright `tests/e2e/tooltip-provider-handoff.spec.ts` moves the pointer
  between the `tooltip/themed` actions and asserts at most one tooltip is ever
  rendered.
- Type tests in `packages/vue/type-tests/GhostTooltipProviderConsumer.vue`.
- Docs example `examples/tooltip-provider/skip-delay.vue`.

## Compatibility

Additive minor release for `@ghostvue/vue`; no breaking API changes.
