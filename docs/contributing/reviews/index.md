# Component review scripts

This directory holds review scripts and records for the two verification
categories that need a person: `manual` (keyboard review with no screen reader
running) and `assistiveTechnology` (screen-reader sessions). The
[component manifest](../../architecture/component-manifest.md#review-evidence)
defines both categories, and the
[assistive-technology review process](../../standards/assistive-technology-review.md)
defines the screen-reader matrix and the record template.

::: warning No review has run
The scripts here are preparation only. None of them records a completed review,
names a tester, or changes a manifest. Every manifest they cover still reports
`manual` and `assistiveTechnology` as `not-reviewed`.
:::

## How a script is organized

Each script covers one component root and has four parts:

1. **Setup.** The revision to record, how to start the playground or docs site,
   and the route for every scenario.
2. **Key coverage.** Every key the root's manifest declares in `keyboard`, and
   the scenarios that press it.
3. **Part A: manual keyboard review.** Numbered scenarios with the keys to
   press and the expected result, run with no screen reader. They follow the
   same routes and key order as the automated keyboard specs in `tests/e2e/`,
   so the manual and automated records describe the same flows.
4. **Part B: screen-reader sessions.** Scenarios to run once per required
   pairing, with the expected name, role, state, and focus results, followed by
   the conditional pairings that apply to the component and why.

Each script ends with the review record template, pre-filled with the
component, package, and scenarios. Revision, tester, versions, outcomes, and
sign-off stay as placeholders until a person runs the review.

## Scripts

| Family | Root                                                   | Script                                     |
| ------ | ------------------------------------------------------ | ------------------------------------------ |
| Menus  | `GhostDropdownMenu` (also covers `GhostSubmenu` parts) | [Dropdown menu](./dropdown-menu-review.md) |
| Menus  | `GhostContextMenu`                                     | [Context menu](./context-menu-review.md)   |
| Menus  | `GhostMenubar`                                         | [Menubar](./menubar-review.md)             |

The menu family is the pilot for this format. Other families follow if the
format works for reviewers.

## Records

One record can hold the results of a whole session, with one row per component
and a column for the keyboard pass and for each screen reader. Copy the
[template for several components](../../standards/assistive-technology-review.md#one-record-for-several-components)
into a new file in this directory, named `<YYYY-MM-DD>-<session>.md`, and add it
to the table below. The template at the end of each script is for a review of
that one component.

No review has been recorded yet.

| Record | Version | Components | Passes |
| ------ | ------- | ---------- | ------ |

## Running a session

- Record the exact commit SHA you review (`git rev-parse HEAD`). The deployed
  docs at `https://ghostvue.dev` may not match your checkout, so use them only
  when you record the revision they were built from.
- Start the playground with `pnpm dev`. It serves on `http://localhost:4173`,
  and each example opens at `/examples.html?id=<example-id>`.
- Start the docs site with `pnpm docs:dev`. Component pages are under
  `/components/`.
- For phone and tablet sessions, serve on the local network with
  `pnpm --filter @ghostvue/playground dev --host` and open the printed network
  address on the device.
- Keep each finding next to the scenario number it came from, so a failure can
  be traced to the automated test that covers the same step.

## After a review

A completed review updates the component manifest in its own PR: set the
category `status`, add one `evidence` entry per tested pairing, credit the
actual tester in `reviewer`, and point `reference` at the filled-in record.
The [assistive-technology review process](../../standards/assistive-technology-review.md#manifest-integration)
describes each field.

Before the next session, run `pnpm reviews:changed`. It lists the reviewed
components whose files
[changed after the tested version](../../standards/assistive-technology-review.md#testing-again-after-a-change),
and that section says what it cannot see.
