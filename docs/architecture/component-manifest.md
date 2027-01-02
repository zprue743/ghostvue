# Component manifests

The machine-readable public contract for each component. Docs, the
`@ghostvue/mcp` server, the ESLint plugin, and evals read the same JSON. The schema and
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
[`accessibility.verification`](#accessibility-verification), `1.2.0` when it
has a [`summary`](#summary), or `1.3.0` when it records a
[family](#family-and-relationships), [slot bindings](#slots-and-type-parameters)
or another field of that version, or `1.4.0` when a prop lists its
[accepted values](#accepted-values). Every version after `1.0.0` is additive,
so older documents stay valid. Every manifest in this repository is `1.4.0`.
Validate with Ajv's 2020 build (`ajv/dist/2020`); CI does this in `pnpm test`.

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
(`update:*` emits paired with a prop), `events`, `slots`, `dynamicSlots`,
`typeParameters`, `relations`, and `exposed`. Native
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
- `props` — name, TypeScript type string,
  [accepted values](#accepted-values) of a closed list, default, required,
  description, deprecated
- `models` — v-model prop plus `update:*` event
  ([component-state.md](./component-state.md))
- `events` and payload types (component emits only)
- `slots`, whether each one receives bindings, and which
  ([slots](#slots-and-type-parameters))
- `relations` — the component's [family](#family-and-relationships)
- `exposed` methods and properties
- styling hooks — `data-part` values (`styling.parts`), `data-state` values
  (`styling.states`), `--ghost-*` custom properties (`styling.cssProperties`),
  and optional `styling.attributes` for other stable `data-*` hooks such as
  `data-disabled` or `data-orientation` (name, values, description; an empty
  value list means a presence attribute). The contract is in
  [styling](./styling.md#styling-hooks).
  `styling.states` holds values of `data-state` only, so a name there that
  starts with `data-` fails `pnpm manifests`.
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

## Family and relationships

`relations` says which components belong together. It is generated from the
approved [component specifications](../components/index.md): the family is the
specification that lists the component, named after its file without
`-spec.md`, and every component is in exactly one.

| Field     | Holds                                                                                   |
| --------- | --------------------------------------------------------------------------------------- |
| `family`  | Specification name, for example `dropdown-menu`                                         |
| `root`    | The component the specification is about. A root names itself                           |
| `members` | On the headless root only: the family's other components that the package exports       |
| `wraps`   | On a themed manifest only: the `@ghostvue/vue` component whose API the wrapper inherits |

A listed component that is not exported, such as
`GhostSegmentedControlIndicator`, is not a member. In a few families the
members are siblings rather than parts, such as `GhostRadioCard` and
`GhostCheckboxCard`. This is not the `family` field of the
[MCP answers](../tooling/mcp-server.md), which is a manifest file name.

A wrapper cannot wrap a wrapper. A reader takes the headless props, models,
events, slots and exposed members, and replaces an entry when the wrapper has
one with the same name. Most wrappers have no manifest of their own; for them,
and for components that `@ghostvue/themes` passes through, the headless
manifest of the same name is the whole contract. A wrapper that adds a prop or
changes a default must therefore have a themed manifest.

`pnpm manifests` (`scripts/lib/component-manifest-relations.js`,
`component-manifest-wrappers.js`) fails when:

- a component is in two families, or in none
- a member or a wrapped component has no manifest, or its package does not
  export it
- `root` and `members` disagree
- a themed wrapper has its own prop or default and no themed manifest records it
- a `1.3.0` field is in a manifest with a lower `schemaVersion`

A component whose specification is still a draft has no `relations` yet.

## Slots and type parameters

vue-component-meta cannot describe a slot with generic bindings or a slot named
by data. The generator reads both from the component's types with the
TypeScript checker (`scripts/lib/component-manifest-slots.js`).

- `receivesBindings` is `true` or `false` on every slot. `false` is the only
  way to say that a slot receives nothing; without the field, an empty `props`
  proves nothing, whatever the `schemaVersion`.
- `props` lists the bindings. A name can start with a capital when the binding
  is a component to render, such as `DefaultEditor`.
- `bindingType` names the public type of the bindings, for example
  `BoardCardSlotProps<TCard>`. It is left out when the package does not export
  the type.
- `enabledBy` names the prop that must list the slot before it renders.
  `GhostDataTablePreset` does this with `layoutSlots`.
- `dynamicSlots` describes slots named by data: the name `pattern`
  (`${column.id}`), the `source` of the names (`columns[].id`) and the
  bindings. `inheritedFrom` names the ancestor that supplies the names while
  the component's own prop is not set, as `GhostDataTable` does for
  `GhostDataTableTable`. Set it with an `@inheritedFrom` JSDoc tag on the prop.
- `typeParameters` lists the type parameters of a generic component, with the
  constraint and the props that infer each one.

A name in `slots` wins over a matching `dynamicSlots` pattern, except for a
slot with `enabledBy`: until that prop lists the name, the name can be a
column.

Descriptions come from JSDoc on the slot, on the members of the bindings type
and on the slots type. `pnpm manifests` also compares every slot that a
runnable example destructures with the manifest, and fails when the manifest
lacks the binding.

## Behavior

Since schemaVersion `1.3.0`, four fields say how a component behaves in a page.
Every `@ghostvue/vue` manifest has them. They are written by hand, like
`accessibility`, and kept when the file is regenerated.

| Field      | Holds                                                                                                                                      |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `host`     | Whether the root is `native`, `polymorphic`, `dynamic` or `renderless`, its element, and the part that gets attributes                     |
| `form`     | How the control submits, whether an outside form can own it, what an empty value submits, and what a reset does with and without `v-model` |
| `setup`    | Provider components, and when the component renders in a portal                                                                            |
| `warnings` | The `GHOST…` development warnings the component can report                                                                                 |

A themed manifest inherits all four from the headless manifest unless it
records its own. `GhostDataTable` records its own `host`: the headless root
renders no element and the themed one renders a `div`.

**Host.** `element` is the root element of a native host, and the default one
of a polymorphic host. A tool that sees `as` bound to an expression must treat
the host as unknown. `dynamic` and `renderless` have no `element`, so a tool
has nothing to assume. A component without a single root, such as
`GhostSwitch` with its hidden input, records the element that native
attributes land on. `attributesPart` is about attributes such as `maxlength`;
`class`, `style` and `data-*` can stay on the root, as in `GhostEditable`. A component
with several views, such as `GhostScheduler`, records the part of its default view. The `ghost-themed-scope` element around a themed component
is not its host.

**Form.** `control: "none"` states that nothing is submitted, and then no
other field is allowed. Otherwise `externalOwner`, `emptySubmission` and
`reset` are required. `reset` has two values, because controls differ: with
`v-model`, `GhostInput` asks for its default value and `GhostDatePicker` keeps
the current one. `exceptions` holds a prop that changes the empty value, such
as `multiple` on `GhostSelect`. An item or card records what it submits through
its group.

**Setup.** Each provider entry is one role, and any one of its `names` fills
it: `GhostSubmenu` needs one of four menu content components. A role that is
not `required` only adds behavior: `GhostTooltip` takes shared delays from a
`GhostTooltipProvider`. `portal` is `never`, `opt-in`, `default` or
`conditional`; the last is for a component such as `GhostNavigationShellPanel`,
which uses a portal only when narrow.

**Warnings.** The list has the codes that the component, or a composable or
helper it uses, can report about how a consumer uses it. A code that only an
internal part could report, for example the dialog inside `GhostBoard`, is left
out.

These checks compare the records with the component:

| Records           | Check and CI job                                                                                         | Fails when                                                                                                                                                                                          |
| ----------------- | -------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| All four          | `pnpm manifests`, `verify-static`                                                                        | a headless manifest lacks one of them                                                                                                                                                               |
| `host`            | `tests/integration/component-manifest-hosts.test.ts` renders every example, `verify-unit`                | the rendered element differs, a native attribute lands on another part than recorded, or a component is never rendered                                                                              |
| `form`            | `tests/e2e/manifest-forms.spec.ts`, `browser`, one case for each component whose `control` is not `none` | submitted data for an empty value or an outside form, or a reset with and without `v-model`, differs                                                                                                |
| `setup.providers` | The host test mounts each component alone; `pnpm manifests` checks the names                             | a component mounts without a provider recorded as required, throws for one that is not recorded, or a name is not a public component                                                                |
| `setup.portal`    | `pnpm manifests`                                                                                         | the record is `never` and a module it imports has `GhostPortal`, or the other way around                                                                                                            |
| `warnings`        | `pnpm manifests`                                                                                         | a code is not in the public list; no module that the component imports, directly or through another module of the package, uses the code; the component's own file uses a code that is not recorded |

A component that starts to submit a value needs a case in
`apps/playground/src/manifest-form-cases.ts`. A part that no example renders
needs a mount in the host test.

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

A compound part or themed wrapper follows its root: it fails when its status
differs from its root's without a recorded reason, and the root's examples and
`automatedKeyboard` record can supply its `examples` and keyboard evidence. A
usage guide that states another status than the manifests fails as well. See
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
than inventing their own. In this repository every `@ghostvue/vue` manifest
that declares keys has the record, also when its answer is `not-reviewed`;
`tests/integration/accessibility-verification.test.ts` names one that lacks it.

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

A headless manifest that declares keys needs the record from the start, and
`not-reviewed` is enough for an experimental component. Once a manifest records `passed`, adding a key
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

- `schemaVersion` — envelope schema version (`1.1.0`), independent of each
  component's own `schemaVersion`.
- `scope` — `package` for a published per-package collection (exactly one
  `packages` entry) or `workspace` for the root artifact.
- `packages` — each contributing package, sorted by name. `version` is the
  `package.json` version at build time. `exports` lists every component the
  package exports, and `importPaths` the specifiers that have all of them, the
  preferred one first. The names in `@ghostvue/themes` include those it shares
  from `@ghostvue/vue`.
- `components` — component manifests embedded unchanged (same fields, values,
  and key order as the checked-in files). Each item validates against the
  component manifest schema through its `$id`, so future additive component
  fields flow through without an envelope change.

- `composables` — the public composables, see [below](#composables).
- `palettes` and `recipes` — the stylesheets of `@ghostvue/themes`, see
  [below](#stylesheets).

Records are sorted by `package`, then `name`, using code-unit order so the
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
stale versus the checked-in manifests. It also compares `exports` and
`composables` with the built `dist/index.d.ts`, so a missing name, a private
helper or a different signature fails, and it compares `palettes` and `recipes`
with the stylesheets in `dist`. `pnpm exports:check` runs publint and
attw on the packed tarballs, which include `dist/manifest.json`.

### Composables {#composables}

The build reads them from the package entry, so there is no list to maintain:

- **Which ones.** Each export named `use*`, in the collection of the package
  that declares it. `@ghostvue/themes` exports some from `@ghostvue/vue`, and
  only the latter lists them.
- **`signature`** is one line with public type names. A result type without a
  name reads `ReturnType<typeof useGhostCard>`, because `returns` has its
  members.
- **`options` and `returns`** are the members of the options object and of the
  result, with types as written in the source. A member that starts with `_`
  connects the parts of a component and is left out.
- **Descriptions** come from JSDoc: the first paragraph for the composable. An
  option without JSDoc takes the text of the component prop, slot binding or
  exposed member with the same name. The build fails when there is neither, for
  example with `useGhostPanel: option "size" has no description; add a JSDoc
comment`.

### Stylesheets {#stylesheets}

The collection of `@ghostvue/themes` says which stylesheets an app loads when
it does not load `default.css`:

| Field      | Holds                                                                                                 |
| ---------- | ----------------------------------------------------------------------------------------------------- |
| `palettes` | The palette stylesheets, the default one first                                                        |
| `recipes`  | Each component stylesheet of `@ghostvue/themes`, whether `default.css` has it, and what to load first |

- **Palettes.** The app needs exactly one, before every other theme stylesheet.
- **Order.** `recipes` is in load order. Recipes have no specificity, so of two
  that set the same property, the later one wins.
- **`requires`** lists every file one recipe needs, in order, with `base.css`
  first. The list is complete: the date picker is there for the scheduler, and
  so is the calendar the date picker needs.
- **`when`** marks a condition. The link recipe needs the button recipe for
  `appearance="button"` only.
- **`scope: "host"`** means an ancestor must carry the `ghost-theme` class. The
  opt-in recipes style parts from `@ghostvue/vue`, which do not add it.

The stylesheets are in the themes collection because `@ghostvue/vue` must not
know about `@ghostvue/themes`. `prose.css` and `layout.css` style plain
elements, so they belong to no component and are not listed.

The build takes the records from `packages/vue/registry/primitives.registry.json`.
When a recipe builds on another one, name the other one in
`themesCssRequires`. An opt-in recipe that restyles the component of another
recipe, such as `progress-ring.css`, goes in `themesCssVariants` instead: it
then requires that recipe and has the same `family` and `scope`. A piece of an
opt-in recipe, such as `scheduler-agenda.css`, goes in `themesCssParts`, with the
recipe that has all of it and the components that it styles. The collection
lists it like any other recipe of that `family`; the resolver, the Nuxt module
and the MCP server read which one a component needs. An opt-in recipe that
contains others and takes their place, such as `gantt-all.css`, goes in
`themesCssBundles` with their names, and comes after them in the list.
`tests/integration/theme-stylesheets.test.ts` mounts every
example and fails when the records differ from the stylesheets that style what
each component renders.

## Schema 1.3.0 and collection 1.1.0 {#proposed-1-3-0}

**Status:** approved by @zprue743 on 2026-12-25; target 0.9.0. Proposed and
independently reviewed in
[#1107](https://github.com/zprue743/ghostvue/pull/1107). Implemented.

The schemas have every field of these versions, and all of them are in use: the
[family](#family-and-relationships),
[slot](#slots-and-type-parameters) and [behavior](#behavior) fields of a
manifest, and the [package exports, composables](#composables) and
[stylesheets](#stylesheets) of a collection.

### Versions and unknown data {#proposed-versions}

- Both versions are additive. They keep the `v1` `$id`, and every older document
  stays valid. No field was renamed, moved or removed.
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
- **No migration.** Fields can arrive in separate changes, because a missing
  one means not recorded. Each task makes its own fields required in this
  repository; the schema keeps them optional.

### Rules and enforcement {#proposed-enforcement}

`pnpm test` checks the schemas with the fixtures in
`tests/fixtures/component-manifests/`, in the `verify-unit` job.

| Rule                                                                            | Fixtures that must fail                                    |
| ------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| `1.0.0`, `1.1.0` and `1.2.0` documents stay valid                               | None. `compatible/` and `collection/compatible/` must pass |
| A relationship has a root, unique members, and `wraps` on themed manifests only | `invalid/relations-*`                                      |
| A slot name is fixed, and a dynamic slot has a placeholder, a source and a type | `invalid/slot-*`, `invalid/dynamic-slot-*`                 |
| A host never claims an element it does not have                                 | `invalid/host-*`                                           |
| Form, provider and warning records are complete and well formed                 | `invalid/form-*`, `invalid/setup-*`, `invalid/warning-*`   |
| Unknown keys are errors                                                         | `invalid/unknown-key.json`                                 |
| Collection records use real specifiers, known scopes and complete signatures    | `collection/invalid/`                                      |

A schema cannot compare two files or run a component. The sections above list
the checks for families, slots, behavior, composables and stylesheets.

The [`no-unknown-props`](../tooling/eslint-plugin.md#no-unknown-props) lint rule
reads the `host` records. Its tests, in `verify-unit`, fail when a dynamic host
or one with a bound `as` is reported as a known element.

### Left out {#proposed-left-out}

- **A replacement for deprecated props.** No prop is deprecated today. The
  existing `deprecated` text can name one.
- **Moving verification evidence to another file.** That would break readers.
  MCP leaves it out of compact answers instead.
- **Stylesheet records in component manifests.** The collection has them once
  per family instead of once per part.

## Schema 1.4.0: accepted values {#accepted-values}

**Status:** accepted on 2026-12-29 for `0.10.0` and implemented, as written
in [#1382](https://github.com/zprue743/ghostvue/pull/1382). It was accepted
after an independent review, under the instruction @zprue743 gave on 2026-12-28
to go ahead with `0.10.0` work without waiting for approvals. Design approval
only.

### Problem {#accepted-values-problem}

`props[].type` is the type as the source writes it. When the source uses a
named type, the manifest has only the name:

```json
{ "name": "side", "type": "GhostDrawerSide", "default": "end" }
```

A reader without the package's types cannot tell that `start`, `top` and
`bottom` are accepted too. That held for 136 props before `1.4.0`: 110 headless
and 26 themed ones. The MCP answers, `llms-components.txt` and the docs tables
all copied the name.

### The field {#accepted-values-field}

A prop gets an optional `values`: every value it accepts, when its type is a
closed list of literals.

```json
{
  "name": "side",
  "type": "GhostDrawerSide",
  "values": ["bottom", "end", "start", "top"],
  "default": "end"
}
```

| Type of the prop                                                      | `values`                                                    |
| --------------------------------------------------------------------- | ----------------------------------------------------------- |
| Strings or numbers only, named or written out                         | All of them                                                 |
| The same with `null`, `true` or `false`                               | All of them, with `null`, `true` or `false`                 |
| A type parameter, such as `Type extends GhostAccordionType`           | Those of its constraint                                     |
| `boolean`, alone or with `null`                                       | Absent                                                      |
| Literals and anything else: `string`, `number`, a template, an object | Absent. The [description names them](#accepted-values-open) |
| An array of literals                                                  | Absent, for the same reason: `values` describes one value   |
| Everything else                                                       | Absent                                                      |

- `undefined` is never listed. `required` already says that a prop can be left
  out.
- A number is a JSON number: `3` means `:heading-level="3"`, not the string.
- A member of an `enum` is not a literal here, because TypeScript rejects the
  plain string of a string enum. No public type is one.
- A type that is written out has the list too, so a reader needs one rule
  instead of a parser for TypeScript.
- **Order.** A type that is written out decides it, because the order can carry
  meaning, as in `'sm' | 'md' | 'lg'`. Behind a name, TypeScript does not keep
  the order of the source, so the list is sorted: strings, then numbers, then
  `false`, `true` and `null`.
- **Absent** in a manifest from `1.4.0` on means that the type is
  `boolean` or not a closed list, and that `type` and `description` say what is
  accepted. In an older manifest it means not recorded. This is the one
  exception to the [rule for absent fields](#proposed-versions): an open type has
  no explicit form.
- `type` keeps its text. A changed meaning would need a new major version, and a
  TypeScript user often needs the name.

Slot bindings, event payloads and the fields of object types keep their type
only.

### Mixed types {#accepted-values-open}

A type can accept a few words and something else, such as
`GhostNavigationShellBreakpoint`: `md`, `lg` or a CSS length. A list would look
complete and is not, so there is none. Instead, the first sentence of the
prop's description names each word as code. It has to be the first one because
compact MCP answers show no more. The same goes for an array of a named type,
such as the `effects` of `GhostInteractiveSurface`.

The rule covers strings and numbers that `type` hides behind a name. `true`,
`false`, `null` and a word that `type` already shows, as in
`'all' | readonly string[]`, need no mention.

`min` and `secondaryMin` of `GhostSplitter` hide no word but a form, `200px`.
Their descriptions show an example, which no check can require.

### Where the values come from {#accepted-values-source}

The generator reads the prop types of the component itself with the TypeScript
checker, so a name that stands for another name, a type that the package does
not export, and a type from a dependency resolve like any other. Handwritten
themed manifests keep their handwritten `type`; the generator writes `values`
from the props of the wrapper, as it already writes `relations` and forwarded
slots.

**Who owns the list of `Placement`.** `Placement` and `Strategy` come from
`@floating-ui/dom`, and `ScrollBehavior` from the DOM types of TypeScript. Those
projects decide what is in the type. The manifest records the version that this
repository builds with. When an update adds or removes a value, `pnpm manifests`
fails until the manifests are written again, and the changed lists are reviewed
like any other API change, with a Changeset. An app can have a newer version
that accepts more; its own types decide. No list is copied by hand.

### Readers {#accepted-values-readers}

- **MCP:** a compact answer shows the values in place of the type name; see
  [signature lines](/plans/mcp-compact-protocol#get-component).
  `detail: "full"` returns the manifest with both.
- **`llms-components.txt`** comes from the same code and shows the same text.
- **Docs tables and reference pages** show the values next to the name of the
  type.
- **ESLint:** `no-invalid-literals` reads `values` instead of looking up type
  names itself, so it also checks props whose type comes from a dependency, such
  as `placement`. A type without `values`, such as `boolean`, is still read from
  its text.

### Version and size {#accepted-values-versions}

Schema `1.4.0` is additive: same `v1` `$id`, one optional field, and every older
document stays valid. `pnpm manifests:write` moves every manifest in this
repository to it. The [rules for versions and unknown data](#proposed-versions)
apply, with the one exception for absent fields named above.

The alternative was to write the values into `type` and drop the name. Both were
built and measured on 2026-12-29, in bytes, before #1363 and #1375 merged. Those
changes move the totals by about 0.1%, not the differences:

| Measured                                 |     Today | `values` field | Written into `type` |
| ---------------------------------------- | --------: | -------------: | ------------------: |
| Headless manifests, minified             | 1,472,871 |      1,478,430 |           1,475,105 |
| Themed manifests, minified               |   510,562 |        514,487 |             510,912 |
| Both, as written in the repository       | 2,543,771 |      2,564,493 |           2,546,355 |
| Largest growth of one manifest, minified |         — |            171 |                 154 |
| `llms-components.txt`                    |   144,911 |        147,016 |             147,016 |

The compact MCP answers are the same either way; their sizes are in the
[MCP contract](/plans/mcp-compact-protocol#budgets). The field costs about 7 KB
more than the alternative over 399 manifests. In return, `type` keeps its
meaning and readers get real values instead of text to parse.

### Checks {#accepted-values-checks}

| Rule                                                                  | An example that must fail                                                                      |
| --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| A closed list always has `values`, and they are the ones in the types | A new prop of type `GhostDrawerSide` without them; a value added to the source of a wrapper    |
| A handwritten type shows what the component accepts                   | `'sm' \| 'md'` in a themed manifest whose component also accepts `lg`                          |
| An open type never has `values`                                       | `values` on a prop that also accepts `string`                                                  |
| The first sentence of a mixed type's description names its words      | `breakpoint` described only as "Width from which the layout is wide."                          |
| `values` needs `schemaVersion` `1.4.0`                                | The field in a `1.3.0` manifest                                                                |
| No compact prop line shows only the name of a closed list             | `side?: GhostDrawerSide`; the test takes the lists from the component types, not from `values` |

The last one reads the answer for every public component. The others are part of
`pnpm manifests`.

## Gate

A production component does not pass the
[component gate](../contributing/component-gate.md) without a valid manifest.
