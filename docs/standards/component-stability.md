# Component stability policy

Every component manifest declares a `status`: `experimental`, `beta`,
`stable`, or `deprecated`. The status tells consumers how much change to
expect, and tells contributors what evidence a promotion needs. Docs reference
pages show it as a badge, and the
[manifest](../architecture/component-manifest.md) and published manifest
collections (`@ghostvue/vue/manifest.json`) carry the same value for tools,
including the future `@ghostvue/mcp` server.

Stability is **evidence-backed, not inferred**. A status changes only when a
maintainer approves the change in a reviewed pull request that edits the
manifest. A green CI run, a passing automated keyboard record, a package
version, or the age of a component never promotes it. `pnpm manifests` (part
of `pnpm verify`) rejects a declared status whose evidence is missing; it never
sets one.

## Levels

| Status         | Meaning                                                    | Breaking changes                                                       |
| -------------- | ---------------------------------------------------------- | ---------------------------------------------------------------------- |
| `experimental` | Default for new components. The API may still change.      | Allowed in any release when documented in a Changeset.                 |
| `beta`         | API and spec approved, documented, and checked in CI.      | Allowed only with a Changeset and migration notes; prefer deprecation. |
| `stable`       | Beta, plus manual and assistive-technology review, frozen. | Only through the [deprecation process](#deprecation).                  |
| `deprecated`   | Still shipped, with a documented replacement.              | Removed after the [deprecation window](#deprecation).                  |

## Promotion requirements

Each level includes every requirement of the level before it.

### Experimental

- Passes the [component gate](../contributing/component-gate.md): approved spec,
  tests, docs, a valid manifest, and a Changeset when publishable behavior
  changes.
- Breaking changes are permitted but never silent: the Changeset says what
  broke and how to migrate.

### Beta

Enforced by `pnpm manifests`:

- The manifest has an approved `spec` (from spec frontmatter with
  `specStatus: approved` and `approval.evidence`).
- The spec's usage page exists (`docs/components/<name>.md` next to
  `docs/components/<name>-spec.md`).
- `examples` lists at least one executable example. An example counts when it
  is in the component's own `examples/<name>/` directory or renders the
  component (its tag or a value import), so a compound part can list a family
  example.
- The component and every prop, model, event, slot, slot prop, and exposed
  member has a written description, not the generated placeholder text.
- `accessibility.verification.automatedKeyboard` is `passed` when the
  component declares keyboard interaction, and is never `failed`.
- A compound part or themed wrapper follows its root; see
  [parts and themed wrappers](#parts-and-themed-wrappers).

#### Parts and themed wrappers

Consumers adopt a compound component as one unit, so its parts and themed
wrappers share the root's status instead of collecting the root's evidence
again. The root is the `component` in the frontmatter of the approved spec
that lists the part in `components`, described by its `@ghostvue/vue`
manifest. Every other manifest that spec claims follows that root: headless
parts such as `GhostTabsList`, and every `@ghostvue/themes` manifest,
including the themed root.

Enforced by `pnpm manifests`:

- **One label per family.** A part or themed wrapper declares the same status
  as its root. A status above the root's always fails. A status below it fails
  unless
  [`maturity-exceptions.json`](https://github.com/zprue743/ghostvue/blob/master/packages/vue/registry/maturity-exceptions.json)
  lists the part with the status it keeps and the reason, for example that no
  example renders it yet. An entry that no longer describes a difference fails
  too, so the file lists only current ones.
- **Spec.** `pnpm manifests:write` links each part and themed wrapper to the
  spec that claims it, so it is checked on the same approved contract and
  usage page as its root. A manifest no spec claims has no `spec` and cannot
  reach beta.
- **Examples.** An example the root (headless or themed) lists that renders
  the part counts, as does any example the part lists itself under the
  family example rule above.
- **Keyboard.** The root's `passed` automated keyboard record covers a part
  when the root declares every key the part declares. A part's own `failed`
  record still blocks.
- **Descriptions stay per manifest.** Every part and wrapper needs written
  descriptions for its own component, props, models, events, slots, slot
  props and exposed members, because its page shows them.

A root and its parts move together: the pull request that promotes a root also
promotes its parts and themed wrappers, or records why one stays behind. The
check never writes a status, and it never raises a part whose own evidence is
missing.

#### Guides

A page may only state the status the manifests declare. `pnpm manifests` reads
the usage guide of every approved spec and the
[manual review scripts](https://github.com/zprue743/ghostvue/tree/master/docs/contributing/reviews),
and fails on:

- a sentence that names another status, such as "the component is
  `experimental`" on the guide of a `beta` root;
- a mention of a status the root has already passed, such as "before it leaves
  `experimental`". Write what the next level needs instead.

Specifications are not read. They record what was decided when they were
approved.

Required by review:

- All automated checks pass (`pnpm verify` and the browser suite).
- The public API has been reviewed against the
  [public API standard](./public-api.md).

### Stable

Enforced by `pnpm manifests`:

- `accessibility.verification.manual` is `passed`, with dated evidence of a
  manual interaction review.
- `accessibility.verification.assistiveTechnology` is `passed`, with dated
  evidence of a screen reader or other assistive-technology review.

The schema already requires at least one evidence entry for a `passed`
review, and the [verification contract](../architecture/component-manifest.md#accessibility-verification)
requires that entry to name this component and package. The review process
itself is defined in GHO-44.

Required by review:

- **API freeze.** Promotion to `stable` freezes the public contract recorded in
  the manifest: props, models, events, slots, exposed members, documented
  styling hooks (`data-part`, `data-state`, other `data-*` attributes, classes,
  and `--ghost-*` custom properties), keyboard behavior, focus movement, and
  ARIA semantics. Additive, backwards-compatible changes remain allowed. Any
  other change follows the [deprecation process](#deprecation).
- The review evidence covers the revision being promoted, or a later review
  confirms no behavior changed since.

## Readiness report

`pnpm manifests:readiness` lists, for each root component (the `component` in
a spec's frontmatter), its spec status, usage page, example count, placeholder
descriptions, declared keys, the three `accessibility.verification` results,
its declared status, and the highest status the recorded evidence allows. It
uses the same checks as `pnpm manifests`, so a component it allows at `beta`
would pass that check if a maintainer declared `beta`. It does not cover the
review-only requirements. It is read-only: it never writes manifests or sets
`status`, and it is not part of `pnpm verify`.

`pnpm manifests:readiness --json` prints the same data for tools. The top-level
`version` (currently `1`) changes only when a field is removed, renamed, or
changes meaning. Components are sorted by name, and each has:

- `component`, `package`, `manifest` (path, or `null` when no manifest
  describes it), `status` (declared), and `allowedStatus` (`experimental`,
  `beta`, `stable`, or `null` without a manifest).
- `spec` (`path`, frontmatter `status`) and `usagePage` (`path`, `exists`).
- `examples` (count), `placeholderDescriptions` (member paths such as
  `props.disabled`), and `keyboard.declared` (key names).
- `verification` with the `automatedKeyboard`, `manual`, and
  `assistiveTechnology` statuses.
- `requirements`: `true` or `false` for `spec`, `usagePage`, `examples`,
  `descriptions`, `automatedKeyboard`, `manual`, and `assistiveTechnology`.
- `gaps`: one `{ requirement, level, message }` entry for each unmet beta or
  stable requirement, using the `pnpm manifests` message text. Verification
  records that `pnpm manifests` rejects at any status, such as a declared key
  with no mapped browser test or review evidence naming another component,
  appear under their category with `level` `beta`.

`unclaimedManifests` lists manifests that no spec claims, and `totals` counts
components, approved specs, components that the evidence allows at beta and at
stable, and how many components meet each requirement.

## Breaking changes before 1.0

Zero-major versions do not permit surprise breakage.

- **Experimental:** a breaking change ships in any release with a Changeset
  that explains the change and the migration.
- **Beta:** a breaking change ships in a minor release with a Changeset and
  migration notes. Deprecate first when a compatible path exists.
- **Stable:** the [deprecation process](#deprecation) applies before 1.0 too.

## Deprecation

For a `stable` API (a component, prop, event, slot, styling hook, or behavior):

1. **Announce.** Ship the deprecation in a release with a Changeset that names
   the replacement and the migration. Mark the prop with a `@deprecated` JSDoc
   tag (the manifest records `deprecated: true`), or set a whole component's
   manifest `status` to `deprecated` and name the replacement in its
   `description` and usage page.
2. **Warn.** Report use of the deprecated API in development with
   `warnGhostDeprecation()` from `packages/vue/src/dev-codes.ts`. It emits
   [`GHOST005`](../warnings.md#ghost005) once per API, wrapped in
   `process.env.NODE_ENV !== 'production'` like every other `GHOSTnnn`
   diagnostic. Do not add ad-hoc `console.warn` deprecation messages.
3. **Wait.** Keep the deprecated API working for **at least one minor release
   and at least 30 days** after the release that deprecated it. Both
   conditions must hold.
4. **Remove.** Before 1.0, removal ships in a **minor** release. From 1.0
   onward, removal ships in a **major** release. The Changeset for the removal
   links the deprecation.

Experimental and beta APIs should use the same warning when a deprecation
window is practical, but they are not bound by the minimum window.

## Exceptions

Any exception to this policy, such as a shortened deprecation window for a
security or accessibility defect, requires explicit maintainer approval
recorded in the pull request. The Changeset states the exception and the
reason.

## Demotion

A component may move back from `stable` or `beta` when its evidence no longer
holds, for example after a failed review. Demotion does not by itself permit a
breaking change; the deprecation rules for the previous status still apply to
releases that shipped it.
