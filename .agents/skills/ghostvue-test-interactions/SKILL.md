---
name: ghostvue-test-interactions
description: Implement, test, or review GhostVue keyboard interactions using a mounted fixture and Playwright evidence for focus, ARIA, and state changes.
---

# Test a GhostVue interaction

Read the component spec under `docs/components/`, its package manifest, and the fixture the user actually interacts with. Trace the controls, data changes, and conditional rendering in that fixture. A primitive's playground test can cover its keyboard contract while a composed docs example still loses focus.

## Trace the user's sequence

For each affected transition, record the starting UI state and focused element, the user's key, the expected focus destination, and the observable result (such as an expanded popup, selected value, or removed row). Follow the sequence through dismissal or completion. Account for every documented key for the affected widget, reusing existing passing coverage where it already exercises the same behavior.

Choose variations from the mounted workflow. For an overlay, exercise ordinary focus return and any reachable action that removes its opener. Look for a filter, reorder, or conditional control that makes the original target disappear. Prove that precondition, dismiss with the documented key, and assert focus on the logical surviving control a keyboard user can continue from. If the spec leaves the destination open, identify the expectation inferred from the workflow. For directional navigation, check RTL when it changes the key's meaning. For asynchronous results, resolve two requests in reverse order and check which result the user can act on.

## Gather browser evidence

- Extend the closest spec in `tests/e2e/` against the existing docs or playground host. Use the [shared Playwright helpers](../../../tests/support/README.md) and the fixture's accessible roles and names. Establish focus at the start, send real key presses, and use `expectFocus` or `toBeFocused()` at each focus transition. Calling `focus()` on the expected destination would hide a failed transition.
- In a roving widget, Tab into the composite, follow focus between items, and Tab out to its neighbor. In an `aria-activedescendant` widget, assert that the owning input or composite retains DOM focus and that the attribute points to the expected rendered option's ID. Assert selection separately when the contract distinguishes it from navigation.
- Use the fixture's existing axe configuration in the relevant states, including open and closed overlays. Record which states were scanned. A clean scan supplies accessibility evidence alongside the keyboard assertions.
- For changes to a manifest's keyboard evidence, map each affected key to the test that presses it and checks the promised result. Follow the [manifest evidence convention](../../../docs/architecture/component-manifest.md#automated-keyboard-evidence) and run `pnpm keyboard-evidence` to check the references.

For an implementation, run the same regression assertion on the broken behavior and on the fix. For a review, report the reproducible sequence, expected and observed focus or state, and the missing assertion. In either case, give the focused Playwright command, test title, and outcome. Use the [component verification guide](../../../docs/contributing/verify-component.md) to select the mounted host and tests, and the [testing rules](../../../docs/agents/TESTING_RULES.md) for local and CI checks.
