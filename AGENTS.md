# AGENTS.md

GhostVue is a Vue-first, headless-first UI library. Production components are
allowed only when they pass the [component gate](./docs/contributing/component-gate.md)
(approved spec, tests, docs, machine-readable manifest, and a Changeset when
publishable behavior changes). See [ADR 0002](./docs/adr/0002-exit-foundation-phase.md).

## Read before editing

1. Read [the architecture overview](./docs/architecture/overview.md) and the
   standards relevant to the subsystem being changed:
   [architecture rules](./docs/contributing/architecture-rules.md),
   [testing rules](./docs/contributing/testing-rules.md), and the
   [commenting standard](./docs/standards/commenting.md).
2. Inspect related code and documentation before introducing a pattern.
3. When implementing a component, confirm the
   [component gate](./docs/contributing/component-gate.md) and read the
   approved specification before writing production markup.

## Required workflow

1. Establish the intended behavior and package boundary. Track work in
   [GitHub Issues](https://github.com/zprue743/ghostvue/issues); see
   [issue tracking](./docs/contributing/workflow.md#issue-tracking). Do not
   file audits, plans, or lists of findings as public issues; give them to the
   maintainer. Before taking a task or creating a branch, check
   [release routing and branching](./docs/contributing/workflow.md#release-routing-and-branching).
2. Reuse an existing canonical pattern when one exists.
3. Update implementation, behavior-focused tests, public documentation, and
   change metadata together.
4. Comment non-obvious assumptions, invariants, accessibility choices,
   compatibility constraints, and tradeoffs. Comments explain intent, not
   syntax.
5. Run [focused local checks](./docs/contributing/testing-rules.md#local-checks-and-ci)
   before pushing. CI runs full verification and browser checks.
6. Review the final diff as if reviewing another engineer's contribution.
7. Report exactly what changed and which checks ran.

A successful compile and one happy-path test do not establish completion. Look
for edge cases, API inconsistencies, duplicate capabilities, consumer-data
mutation, deep reactive work, listener cleanup, SSR assumptions, keyboard
failures, and backwards-compatibility impact. Ask for maintainer review when a
choice would materially alter public APIs, package boundaries, compatibility
policy, accessibility semantics, security posture, or release behavior.

## Code Review Rules

- **First review.** Review the full diff against the relevant contract and
  tests. Trace the affected paths, including fallbacks or interrupted operations
  where applicable. When one path fails, check the other paths in the PR that
  rely on the same assumption before posting. Report all substantiated findings
  with material impact together, highest priority first. For each, give a
  concrete failing case and the outcome that would close it. For specs, include
  the smallest acceptable change to the guarantee when narrowing it would
  satisfy the requirements.
- **Follow-up reviews.** Compare the current head with the last reviewed commit.
  Verify open findings and review any behavior the fixes add or affect. Check
  each proposed blocker's failing case against the last reviewed commit. If it
  first fails after the fix, identify the change that caused it. If it already
  failed at the last review, only a critical miss can block the PR. Explain
  the impact of that miss.
- **Implementer replies.** Read each open thread before carrying a finding
  forward. Check the implementer's reasoning and evidence against the current
  code and agreed contract. If the reply answers the concern, acknowledge why
  and resolve the thread, even without a code change. If you lack permission
  to close it, explicitly withdraw the finding in your review. For a remaining
  concern, explain what still fails and reassess its priority and whether it
  should block the PR based on that impact.
- **Related cases.** Group variants with the same cause and user-visible failure
  in one finding. Treat the finding as addressed when the fix meets its stated
  outcome, even if the author chose a different implementation.
- **Contract decisions.** If the original case passes and a remaining variant
  turns on what the public API should guarantee, explain the tradeoff once and
  ask a maintainer to choose the supported behavior. Review subsequent fixes
  against that decision. Flag any material regression introduced by a fix and
  give its failing case.
- **Nits.** Omit cosmetic formatting, naming, and wording suggestions, even
  when they are the only feedback. Report a small defect when it has a concrete
  impact, such as a broken public example or a control that announces the wrong
  action.

## Local workflow

- Fix format, lint, and type failures introduced by the diff before pushing.
- Create or update Playwright visual baselines only with `pnpm test:visual:docker`
  (Linux container snapshots). Do not commit host-rendered screenshots.
- Locally, run only the e2e files that cover your change (for example
  `pnpm exec playwright test tests/e2e/docs-revitalize.spec.ts`); rely on CI for
  the full `pnpm test:e2e` run.
- Before writing docs-side CSS overrides, read the upstream reset you are undoing
  (for example VitePress `base.css`) and restore only those properties under the
  narrowest scope.
- **Out-of-scope gate failures.** Use the
  [baseline failure policy](./docs/contributing/testing-rules.md#local-checks-and-ci)
  to record evidence. Keep fixes within the assigned scope.
- **Rebase-only tasks.** Resolve conflicts, regenerate generated files
  (`pnpm registries:write`, `pnpm manifests:write`), run targeted tests for the
  touched area, then push with `--force-with-lease` and let CI be the full gate.

## Before you open or update a PR

- After rebasing onto `master`, run `pnpm manifests:write` and commit export/registry
  updates.
- In `docs/roadmap.md`, change only your component's row.
- Do not push empty "retrigger CI" commits. Missing Actions usually means the PR
  conflicts with `master`: rebase, then `git push --force-with-lease` on your branch.
- Part/slot props merge consumer `class`/`style`; never overwrite them.
- Interactive or scrollable regions need a role and accessible name (`role="region"`
  plus `aria-label` / `aria-labelledby`). Space visually hidden text from visible
  labels. Native `<button>` defaults to `type="button"`.
- Theme selectors target the component's own parts (child combinator), not nested parts.
- Tests assert behavior; cover reorder/insert and async races for stateful components.
- Interactive widgets (menus, comboboxes, calendars, dialogs): Playwright presses every
  documented key and asserts real focus (`toBeFocused()`) plus ARIA state, not
  `tabindex` or pointer-only checks; run axe with overlays open and closed; composite
  controls use roving tabindex with a single Tab stop (say so in the spec); cover RTL
  when arrow direction matters; async paths need an out-of-order response test.
- Report focused checks and current CI status for the PR head. Require the
  GitHub `verify` and `browser` checks to pass before merging.

## Generated files

- Component pages (`docs/components/<slug>.md`) and the MCP tool list in
  `docs/tooling/mcp-server.md` embed tables between
  `<!-- @generated docs-api:… begin -->` and `end` markers. Edit the manifest
  description, Vue source, or MCP `defineTool` call instead of the table, then
  run `pnpm docs:api:write`. `pnpm docs:api` fails when a table drifts.
- After changing a `Ghost*.vue` public API, run `pnpm manifests:write`.
  `pnpm manifests` is part of `pnpm verify`.
- Edit DTCG JSON under `packages/themes/tokens/`. Do not learn tokens from
  `packages/themes/src/generated/` or `docs/themes/tokens.md`.
- Use `packages/*/manifests/*.manifest.json` as the component API map.
  Executable examples live in `examples/<component>/<id>.vue` with ids listed
  in the matching manifest. See [executable examples](./docs/contributing/examples.md).

## Commands

```bash
pnpm install
pnpm lint
pnpm boundaries
pnpm manifests
pnpm manifests:write
pnpm docs:api
pnpm docs:api:write
pnpm keyboard-evidence
pnpm registries
pnpm registries:write
pnpm typecheck
pnpm test
pnpm test:coverage
pnpm contrast
pnpm test:e2e
pnpm build
pnpm published-exports
pnpm docs:build
pnpm docs:links
pnpm verify
```

Scope Vitest with `pnpm test path/to/file.test.ts` (root script; packages have
no `test` script) and other commands with `pnpm --filter @ghostvue/<package>`.

## Prohibited shortcuts

- Do not use `any`, unsafe assertions, disabled checks, or weakened rules merely
  to make validation pass.
- Do not mutate consumer-owned data unless an approved public contract requires
  and documents it.
- Do not expose internal DOM structure as the ordinary customization API.
- Do not create speculative managers, registries, base components, or duplicate
  architectural patterns.
- Do not add runtime dependencies without applying the dependency policy.
- Do not treat compilation or a happy-path test as sufficient completion.
- Do not make undocumented public API changes or bypass Changesets when one is
  required.

## Packages and public APIs

Follow [package boundaries](./docs/architecture/package-boundaries.md). A new
package requires a demonstrated responsibility, documented dependency direction,
workspace configuration, build/typecheck scripts, and an update to the boundary
checker. Public exports must be deliberate; avoid nested internal barrels.

Public APIs require readable types, TSDoc, behavior tests, documentation,
compatibility analysis, and usually a Changeset. If an architecture choice is
ambiguous, search for precedent, consult the canonical docs, and surface the
tradeoff. Create an ADR only when the decision is durable and consequential.
