# Component manifests

The machine-readable public contract for each component. Docs, the future
`@ghostvue/mcp` server, codegen, and evals read the same JSON. The schema and
versioning rules are [ADR 0006](../adr/0006-component-manifest-schema.md).

## Schema

Canonical file:

```text
schemas/component-manifest.schema.json
```

Published export (byte-identical copy):

```ts
import schema from '@ghostvue/core/manifest.schema.json'
```

JSON Schema draft 2020-12. `$id` includes major version `@1`. Each manifest
sets `schemaVersion`: `1.0.0`, `1.1.0` when it records
[`accessibility.verification`](#accessibility-verification), or `1.2.0` when
it has a [`summary`](#summary). Versions `1.1.0` and `1.2.0` are additive, so
every `1.0.0` document stays valid. Validate with Ajv's 2020 build
(`ajv/dist/2020`); CI does this in `pnpm test`.

This is not the [token JSON catalog](./tokens.md) from ADR 0005.

## Manifest files

One file per component, next to the package that exports it:

```text
packages/vue/manifests/ghost-button.manifest.json
packages/vue/manifests/ghost-visually-hidden.manifest.json
packages/themes/manifests/ghost-button.manifest.json  // when a themed wrapper adds visual props
```

`pnpm manifests:write` generates `"source": "generated"` files from every
`packages/vue/src/**/Ghost*.vue` and `packages/themes/src/**/Ghost*.vue` using
`vue-component-meta`. New `Ghost*` SFCs are picked up automatically; do not
register them in a list. `pnpm manifests` (part of `pnpm verify`) fails when
a generated file is stale versus the SFC.

Machine-derived fields are names and TypeScript types for `props`, `models`
(`update:*` emits paired with a prop), `events`, `slots`, and `exposed`. Native
HTML/ARIA fallthrough (`global` props such as `class` and `key`) is omitted.
Humans maintain prose in the same JSON file: component `description`,
`summary`, `status`,
member descriptions, `styling`, `accessibility`, and `examples`. Regeneration
overwrites types and membership from source and keeps that prose. JSDoc on the
SFC fills a description only when the manifest does not already have one.

Every `description` is public copy. It ships to npm in each package's
`manifest.json` and renders on component and reference pages.
`pnpm manifests` fails when a description contains contributor workflow wording
such as scaffolding notes (`scripts/lib/manifest-descriptions.js`).

Handwritten manifests (`"source": "handwritten"`) remain valid only when no
matching SFC exists yet. The themed wrapper lives in `ghost-button.ts`, so its
manifest stays handwritten until it is a `Ghost*.vue` file.

## Required contents

Every manifest lists:

- `name` (`GhostButton`), `package`, `status`, `description`, `summary`
- `props` — name, TypeScript type string, default, required, description,
  deprecated
- `models` — v-model prop plus `update:*` event
  ([component-state.md](./component-state.md))
- `events` and payload types (component emits only)
- `slots` and slot props
- `exposed` methods and properties
- styling hooks — `data-part` values (`styling.parts`), `data-state` values
  (`styling.states`), `--ghost-*` custom properties (`styling.cssProperties`),
  and optional `styling.attributes` for other stable `data-*` hooks such as
  `data-disabled` or `data-orientation` (name, values, description; an empty
  value list means a presence attribute). The contract is in
  [styling](./styling.md#styling-hooks).
  A presence attribute lists no values; `values: [""]` is invalid and fails
  `pnpm manifests`:

  ```json
  {
    "name": "data-disabled",
    "values": [],
    "description": "Present while the item is disabled."
  }
  ```

- accessibility — role, APG pattern URL, keyboard map, required ARIA
  attributes, and optional APG conformance evidence
  ([`verification`](#accessibility-verification))
- `examples` — stable example ids matching `examples/<id>.vue`
  (`button/icon-only`). Not repository-root file paths. See
  [executable examples](../contributing/examples.md).
- `spec` (optional, generated when approved) — `{ path, status: 'approved', evidence? }`
  populated by `pnpm manifests:write` only from component specifications whose
  YAML frontmatter has `specStatus: approved` and `approval.evidence`, for
  every component the spec's `components` lists. Handwritten themed manifests
  get the same link to the headless spec they wrap. Spec approval status is
  distinct from component `status` (`experimental`, `beta`, `stable`,
  `deprecated`).

Unknown keys are invalid. Native HTML/ARIA fallthrough is not duplicated into
`props`. Native listeners on a native root are not duplicated into `events`.

## Summary

`summary` is one plain-language line of 12 words or fewer that says what the
component is for, written for someone browsing the catalog
(`"Button for actions, with loading and disabled states."`). The docs
catalog cards on `/components/` and the landing page show it; `description`
stays the full explanation for the component page, reference page, and MCP.

The schema defines `summary` as optional (schemaVersion `1.2.0`) and limits it
to 12 whitespace-separated words, so `1.0.0` and `1.1.0` documents written
before it stay valid under the v1 `$id`. Consumers reading older documents
fall back to `description`. In this repository it is required:
`pnpm manifests` (`scripts/lib/manifest-descriptions.js`) fails when a
manifest has no summary, when it is over 12 words, when it names code
(`Ghost*`, `useGhost*`, `@ghostvue/`, inline code) or contributor workflow, or
when `schemaVersion` is below `1.2.0`. `pnpm manifests:write` preserves the
summary and never derives one from `description`.

## Status

`status` is the component's stability level. The
[component stability policy](../standards/component-stability.md) defines each
level and its promotion and deprecation rules. `pnpm manifests` enforces the
evidence part (`scripts/lib/component-status.js`):

| Status                          | Fails when                                                                                                                                                                  |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `beta`                          | No approved `spec`, no usage page for that spec, no `examples`, a generated placeholder description remains, or `automatedKeyboard` is not `passed` while keys are declared |
| `stable`                        | Any `beta` rule fails, or `manual` or `assistiveTechnology` verification is not `passed`                                                                                    |
| `experimental` and `deprecated` | Never; no evidence is required                                                                                                                                              |

A compound part or themed wrapper follows its root: it fails when it declares
a status above its root's, and the root's examples and `automatedKeyboard`
record can supply its `examples` and keyboard evidence. See
[parts and themed wrappers](../standards/component-stability.md#parts-and-themed-wrappers).

The check rejects a status the evidence does not support. It never infers or
writes one: `pnpm manifests:write` preserves the human-set value.

## Accessibility verification

`accessibility.verification` (schema `1.1.0`, GHO-42) records APG conformance
evidence in three separate categories. Each has a status of `passed`, `failed`,
or `not-reviewed`:

| Category              | Evidence                                                    | Set by                      |
| --------------------- | ----------------------------------------------------------- | --------------------------- |
| `automatedKeyboard`   | Per declared key, the Playwright tests that press it        | CI, re-checked every commit |
| `manual`              | Dated manual interaction reviews of a named revision        | A human reviewer            |
| `assistiveTechnology` | Dated screen reader or other AT reviews of a named revision | A human reviewer            |

No category implies another. Automated keyboard and axe success never set
`manual` or `assistiveTechnology`; a missing review stays `not-reviewed` with
an empty `evidence` array. A manifest without `verification` means every
category is `not-reviewed`. Readers resolve that default with
`resolveVerification` in `scripts/lib/accessibility-verification.js` rather
than inventing their own.

```json
"verification": {
  "automatedKeyboard": {
    "status": "passed",
    "keys": {
      "Space": [
        {
          "spec": "tests/e2e/checkbox.spec.ts",
          "title": "GhostCheckbox › toggles from Space, shows mixed select-all, and has no axe violations",
          "package": "@ghostvue/vue"
        }
      ]
    }
  },
  "manual": { "status": "not-reviewed", "evidence": [] },
  "assistiveTechnology": { "status": "not-reviewed", "evidence": [] }
}
```

### Automated keyboard evidence

- `keys` extends the existing `keyboard` map. When the status is `passed` or
  `failed`, its key set must equal `accessibility.keyboard` exactly: every
  declared key needs at least one browser test, and no extra keys are allowed.
  `not-reviewed` has an empty `keys` map.
- A test reference is the spec path under `tests/e2e/`, the title path below
  the file (describe titles and the test title joined with `›`, as Playwright
  reports it), and the package whose component instance the test renders. A
  themed instance exercises the headless behavior it wraps; the `package`
  field says which one ran.
- The test must press the key and assert the documented action (real focus
  with `toBeFocused()`, ARIA state, or value), not just mention it.
- The evidence is re-run on every commit, so its revision is the revision that
  ships the manifest. Published collections carry the package version.
- `failed` records a known defect: the mapped test that shows it uses
  `test.fail()` with the tracking issue. When the defect is fixed the test
  passes unexpectedly, CI fails, and the record moves to `passed`.

### Review evidence

Each `manual` or `assistiveTechnology` evidence entry names the reviewed
`component` and `package` (both must equal the manifest's own), the `revision`
(commit SHA or published version), `date`, `reviewer` (crediting the actual
tester), `environment` (`browser`, `platform`, and for AT reviews
`assistiveTechnology`), a `reference` to the review record, and a `summary`.
`passed` and `failed` need at least one entry. See the
[assistive-technology review process](../standards/assistive-technology-review.md)
for the required screen-reader matrix, review template, and `stable` promotion
rules.

### Enforcement

| Check                                  | Runs in                         | Fails when                                                                                                                                                                                                                                 |
| -------------------------------------- | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Schema (`pnpm test`)                   | `verify-unit`                   | Shape or status/evidence pairing is invalid                                                                                                                                                                                                |
| `pnpm manifests`                       | `verify-static`                 | A declared key is unmapped, a mapped key is undeclared, a spec is missing, evidence names another component, `schemaVersion` is below `1.1.0`, or a `stable` manifest lacks passed AT evidence (NVDA+Firefox and VoiceOver+Safari desktop) |
| `pnpm keyboard-evidence`               | `verify-static`                 | A reference does not resolve to a `chromium-e2e` test in `playwright test --list`, or is skipped                                                                                                                                           |
| `check-keyboard-evidence.mjs --report` | `browser`, after merging shards | A mapped test did not execute in `chromium-e2e` or did not pass (a pass after a CI retry counts)                                                                                                                                           |

The last check reads the merged Playwright JSON report of the same run, so a
title that merely exists in source is not enough. Locally, run the mapped specs
with `PLAYWRIGHT_JSON_OUTPUT_FILE=results.json pnpm exec playwright test <specs>
--project=chromium-e2e --reporter=json` and then
`node scripts/check-keyboard-evidence.mjs --report results.json`.

### Docs and MCP projection

Generated reference pages (`/reference/<package>/<component>`) render an
Accessibility section from the manifest: role, APG pattern, required ARIA
attributes, the keyboard map with the tests behind each key, and one row per
verification category. The future `@ghostvue/mcp` server reads the same
manifest and collection data and must keep the same contract: return the three
categories separately with their own status and evidence, resolve a missing
`verification` to `not-reviewed`, and never summarize them into a single
"accessible" flag.

### Adoption

Recording evidence is opt-in per manifest while components are experimental.
The first set covers the headless `GhostAccordion`, `GhostCheckbox`,
`GhostCombobox`, `GhostSlider`, `GhostSwitch`, `GhostTree`, `GhostTreeGroup`,
and `GhostTreeItem` manifests. Once a manifest records `passed`, adding a key
to its `keyboard` map without a test fails CI.

## Manifest collections

`pnpm build` also bundles manifests into collections, so consumers can read
every component contract of a package from one JSON file.

| Artifact               | Path                                                                                                                | Published                      |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| Per-package collection | `packages/<dir>/dist/manifest.json`, exported as `@ghostvue/vue/manifest.json` and `@ghostvue/themes/manifest.json` | Yes, a public package export   |
| Workspace collection   | `dist/manifest.json` at the repository root                                                                         | No, a root build artifact only |

```ts
import collection from '@ghostvue/vue/manifest.json' with { type: 'json' }
```

Every package that has `manifests/*.manifest.json` must export
`./manifest.json` backed by `./dist/manifest.json`. The package build writes it
last (`scripts/write-manifest-collection.mjs --package <name>`), after Vite has
emptied `dist`. The root `pnpm build` writes the workspace collection after all
package builds (`--workspace`). There is no catalog package, and core does not
bundle or depend on component packages.

The envelope has its own schema, separate from the single-component schema:

```text
schemas/component-manifest-collection.schema.json
@ghostvue/core/manifest-collection.schema.json   // byte-identical published copy
```

Its `$id` is `https://ghostvue.dev/schemas/v1/manifest-collection.schema.json`,
distinct from the component schema `$id`
(`https://ghostvue.dev/schemas/v1/manifest.schema.json`), which its
`components.items.$ref` names. Both are served from byte-identical copies in
`docs/public/schemas/v1/` ([ADR 0006](../adr/0006-component-manifest-schema.md#amendment-hosted-v1-urls)).
Envelope fields:

- `schemaVersion` — envelope schema version (`1.0.0`), independent of each
  component's own `schemaVersion`.
- `scope` — `package` for a published per-package collection (exactly one
  `packages` entry) or `workspace` for the root artifact.
- `packages` — `{ name, version }` for each contributing package, sorted by
  name. `version` is the `package.json` version at build time.
- `components` — component manifests embedded unchanged (same fields, values,
  and key order as the checked-in files). Each item validates against the
  component manifest schema through its `$id`, so future additive component
  fields flow through without an envelope change.

Components are sorted by `package`, then `name`, using code-unit order so the
output does not depend on the build machine's locale. The same component name
may appear once per package (headless and themed `GhostButton`); a duplicate
`(package, name)` identity, or a component whose `package` is not in the
envelope's `packages`, fails the build.

Versioning follows [ADR 0006](../adr/0006-component-manifest-schema.md):
additive envelope fields may bump `schemaVersion` minor; breaking envelope
changes, or a component schema major bump, bump `schemaVersion` major and the
collection `$id` major.

`pnpm published-exports` (after `pnpm build`) fails when a manifest package is
missing the export, when a built collection does not validate, or when it is
stale versus the checked-in manifests. `pnpm exports:check` runs publint and
attw on the packed tarballs, which include `dist/manifest.json`.

## Next: schema 1.3.0 and collection 1.1.0 {#proposed-1-3-0}

**Status:** approved by @zprue743 on 2026-12-25; target 0.9.0. Proposed and
independently reviewed in
[#1107](https://github.com/zprue743/ghostvue/pull/1107). Not adopted
yet: the published schemas, the generator and the checked-in manifests are
unchanged until the first build change merges the patches below.

A manifest today does not say which components belong together, which slots
get typed bindings, what element a component renders, or which stylesheet and
provider it needs. Readers search for these one call at a time or guess. This
section adds the missing records as optional fields.

The proposed schemas are JSON Merge Patches
([RFC 7396](https://www.rfc-editor.org/rfc/rfc7396)) next to the canonical
files, so the published `v1` schemas stay as they are:

- `schemas/component-manifest-1.3.0.proposed.json`
- `schemas/component-manifest-collection-1.1.0.proposed.json`

`tests/integration/component-manifest-proposal.test.ts` applies them and runs
the fixtures. The change that adopts this section merges the patches into the
canonical schemas and their hosted copies, moves the fixtures to the canonical
test, deletes the two patch files and that test, and records the versions as
an amendment to [ADR 0006](../adr/0006-component-manifest-schema.md).

### New manifest fields {#proposed-fields}

| Field                                                                  | Holds                                                                                                                                      |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `relations`                                                            | `family`, `root`, and `members` on the headless root. A themed manifest also names the component it `wraps`                                |
| `typeParameters`                                                       | The type parameters of a generic component: name, constraint, and which prop infers it                                                     |
| `slots[].receivesBindings`, `slots[].bindingType`, `slots[].enabledBy` | Whether the slot receives bindings, their public type, for example `BoardCardSlotProps<TCard>`, and the prop that must switch the slot on  |
| `dynamicSlots`                                                         | Slots named by data: the name `pattern`, the prop path that supplies the names, and the bindings                                           |
| `host`                                                                 | Whether the root is `native`, `polymorphic`, `dynamic` or `renderless`, its element, and the part that gets attributes                     |
| `form`                                                                 | How the control submits, whether an outside form can own it, what an empty value submits, and what a reset does with and without `v-model` |
| `setup`                                                                | Provider components, and when the component renders in a portal                                                                            |
| `warnings`                                                             | The `GHOST…` development warnings the component can report                                                                                 |

Example records are in `tests/fixtures/component-manifests/proposed/valid/`.

**Family.** The family is the approved specification that lists the component,
and `family` is that file's name without `-spec.md`. Each specification
already names its components, each component is in exactly one, and
`resolveManifestFamilies` already reads them. `members` are the other
components of that specification that a package exports. A listed but internal
component, such as `GhostSegmentedControlIndicator`, is not a member. In a few
families they are siblings rather than parts, such as `GhostRadioCard` and
`GhostCheckboxCard`. This is not the `family` field of MCP `1.0.0`, which is a
manifest file name.

**Wrapper inheritance.** `wraps` always names a `@ghostvue/vue` component. A
wrapper cannot wrap a wrapper, so a cycle cannot be written. A reader takes
the headless props, models, events, slots and exposed members, and replaces an
entry when the wrapper has one with the same name. `host`, `form`, `setup`,
`warnings`, `typeParameters` and `dynamicSlots` come from the headless
manifest unless the wrapper records its own.

Most wrappers have no manifest of their own. For them, and for components that
`@ghostvue/themes` passes through, the headless manifest of the same name is
the whole contract. A wrapper whose public props, defaults, events or slots
differ from the headless component must therefore have a themed manifest. The
themed `GhostSelectContent` breaks this rule today: its `placement` defaults
to `bottom-start`, and no manifest says so.

**Slots.** `receivesBindings: false` is the only way to say that a slot
receives nothing. With `true`, `props` lists the bindings when the generator
can expand the type, and `bindingType` names the type otherwise. Without the
field, an empty `props` proves nothing, whatever the `schemaVersion`.

A name in `slots` wins over a matching `dynamicSlots` pattern. The exception is
a slot with `enabledBy`: until that prop lists the name, the name can be a
column. `GhostDataTablePreset` does this with `layoutSlots`. `inheritedFrom`
on a dynamic slot names the ancestor that supplies the names while the
component's own prop is not set, as `GhostDataTable` does for
`GhostDataTableTable`.

**Host.** `element` is the root element of a native host, and the default one
of a polymorphic host. A tool that sees `as` bound to an expression must treat
the host as unknown. `dynamic` and `renderless` have no `element`, so a tool
has nothing to assume. Without `host`, nothing is known.

**Form.** `control: "none"` states that nothing is submitted, and then no
other field is allowed. Otherwise `externalOwner`, `emptySubmission` and
`reset` are required. `reset` has two values, because controls differ: with
`v-model`, `GhostInput` asks for its default value and `GhostDatePicker` keeps
the current one. `exceptions` holds a prop that changes the empty value, such
as `multiple` on `GhostSelect`.

**Setup.** Each provider entry is one role, and any one of its `names` fills
it: `GhostSubmenu` needs one of four menu content components. `portal` is
`never`, `opt-in`, `default` or `conditional`; the last is for a component such
as `GhostNavigationShellPanel`, which uses a portal only when narrow.

**Who writes them.** The generator writes `relations`, `typeParameters`,
`dynamicSlots` and the slot fields from source and types. `host`, `form`,
`setup` and `warnings` are written by hand, like `accessibility`, and kept when
the file is regenerated. Tests compare them with the running component.

### New collection fields {#proposed-collection}

| Field                                          | Holds                                                                                                   |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `packages[].importPaths`, `packages[].exports` | The specifiers of a package and every component it exports, including those shared from `@ghostvue/vue` |
| `composables`                                  | Each public composable with a one-line signature. `options` and `returns` add member details            |
| `palettes`                                     | The palette stylesheets, the default one first                                                          |
| `recipes`                                      | Each component stylesheet of `@ghostvue/themes`, whether `default.css` has it, and what to load first   |

Stylesheets are in the themes collection because `@ghostvue/vue` must not know
about `@ghostvue/themes`. An app that does not load `default.css` needs
exactly one of `palettes`, before every other theme stylesheet. `recipes` is
in load order, and `requires` lists the files one recipe needs, in order.
`when` marks a condition: the link recipe needs the button recipe for
`appearance="button"` only. `scope: "host"` means an ancestor must carry the
`ghost-theme` class.

### Versions and unknown data {#proposed-versions}

- Both changes are additive. `1.3.0` and `1.1.0` keep the `v1` `$id`, and every
  older document stays valid. No field is renamed, moved or removed.
- **Absent means not recorded, never "none".** A producer writes the
  explicit form when it knows there is none: `warnings: []`, `providers: []`,
  `receivesBindings: false`, `control: "none"`.
- **Readers** check the major version, ignore keys they do not know and treat
  an unknown enum value as not recorded.
- **Producers are strict.** An unknown key is still an error in the schema, so
  a typing mistake cannot ship. There is no free extension key.
- **Validate with the schema of the same or a later release.** A copy of the
  `1.2.0` schema rejects a `1.3.0` document because of the new keys. That is
  already so between today's versions. A reader that only consumes published
  collections needs no validation.
- **No migration.** A manifest moves to `1.3.0` with its first new field,
  and `pnpm manifests` rejects a new field under a lower `schemaVersion`.
  Fields can arrive in separate changes, because a missing one means not
  recorded. Each task makes its own fields required in this repository; the
  schema keeps them optional.

### Rules and enforcement {#proposed-enforcement}

The first group runs now against the proposed schemas, as part of `pnpm test`
in the `verify-unit` job. The fixtures are in
`tests/fixtures/component-manifests/`.

| Rule                                                                            | Fixtures that must fail                                                 |
| ------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| `1.0.0`, `1.1.0`, `1.2.0` and every checked-in manifest stay valid              | None. `compatible/` and `compatible-collection/` must pass both schemas |
| A relationship has a root, unique members, and `wraps` on themed manifests only | `proposed/invalid/relations-*`                                          |
| A slot name is fixed, and a dynamic slot has a placeholder, a source and a type | `proposed/invalid/slot-*`, `dynamic-slot-*`                             |
| A host never claims an element it does not have                                 | `proposed/invalid/host-*`                                               |
| Form, provider and warning records are complete and well formed                 | `proposed/invalid/form-*`, `setup-*`, `warning-*`                       |
| Unknown keys are errors                                                         | `proposed/invalid/unknown-key.json`                                     |
| Collection records use real specifiers, known scopes and complete signatures    | `proposed-collection/invalid/`                                          |

A schema cannot compare two files or run a component. The tasks that add each
field bring the second group. Each case is a fixture that is seen to fail:

| Task                       | Check and CI job                                                                                     | Must fail when                                                                                                                                                                                                                                           |
| -------------------------- | ---------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Families and relationships | `pnpm manifests`, `verify-static`                                                                    | a member or wrapped component does not exist or is not exported; a component is in two families or none; `root` and `members` disagree; a new field has a `schemaVersion` below `1.3.0`; a wrapper with its own props or defaults has no themed manifest |
| Slot bindings              | `pnpm manifests`, `verify-static`                                                                    | a typed slot has no binding data; a binding is removed from a component but not its manifest; an example destructures a binding the manifest lacks (Board, Stepper, DataTable)                                                                           |
| Host                       | Mounted test, `verify-unit`                                                                          | the rendered root differs from `element`, or a native attribute lands on another part than recorded                                                                                                                                                      |
| Form                       | Browser test, `browser`, one case for each component whose `control` is not `none`                   | submitted data for an empty value or an outside form, or a reset with and without `v-model`, differs from `form`                                                                                                                                         |
| Warnings                   | `pnpm manifests`, `verify-static`                                                                    | a code is not in the public list; no module that the component imports, directly or through another module of the package, uses the code; the component's own file uses a code that is not recorded                                                      |
| Stylesheets and setup      | `pnpm published-exports` for the collection, `verify-build`; mounted test for `setup`, `verify-unit` | the order puts calendar after date picker, drawer after navigation shell, table after data grid or field after scheduler; the link condition is lost; a stylesheet is not published; a component mounts without a provider recorded as required          |
| Composables and exports    | `pnpm published-exports`, `verify-build`                                                             | a public composable or component is missing; a private helper is listed; a signature or member differs from the type declarations                                                                                                                        |
| Native attribute lint rule | ESLint plugin tests, `verify-unit`                                                                   | a dynamic or bound `as` host is reported as a known element                                                                                                                                                                                              |

### Left out {#proposed-left-out}

- **A replacement for deprecated props.** No prop is deprecated today. The
  existing `deprecated` text can name one.
- **Moving verification evidence to another file.** That would break readers.
  MCP leaves it out of compact answers instead.
- **Stylesheet records in component manifests.** The collection has them once
  per family instead of once per part.

## Gate

A production component does not pass the
[component gate](../contributing/component-gate.md) without a valid manifest.
