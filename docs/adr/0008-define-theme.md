# ADR 0008: Brand-input theme generator and flagship themes

Identifiers updated for the GhostVue rebrand (ADR 0010).

- Status: accepted
- Date: 2026-11-11
- Decision owners: Zac Pruett, repository maintainers
- Relates to: [ADR 0007](./0007-token-pipeline.md) (pipeline, `data-ghost-*`,
  CSS names); GHO-68 / GHO-61f

Accepted 2026-11-11 with the answers in [Decision record](#decision-record-zac-2026-11-11).

## Context

ADR 0007 compiles one authored theme (`default`) from DTCG JSON. Brand
seeds in `seeds.json` become 12-step OKLCH ramps; semantic files alias
those ramps; CSS custom properties switch on `data-ghost-theme`,
`data-ghost-mode`, and `data-ghost-density`. `--ghost-roundness` and
`--ghost-motion-intensity` already scale nested subtrees through `calc()`.
`culori` is a **devDependency** of `@ghostvue/themes` (ramps + `pnpm
contrast`). Unset `data-ghost-mode` follows `prefers-color-scheme` in CSS, so
SSR does not flash the opposite palette.

GHO-68 asks for `defineTheme({ primaryHue, neutralTint, roundness,
density, motionIntensity })` that emits a complete theme, runtime
switching with no SSR flash, nested scoped themes, three flagship themes
(calm enterprise, vibrant expressive, minimal monochrome), and a docs
switcher that dogfoods a flagship. The generator is a new public contract:
wrong delivery, scoping, or contrast rules would freeze a bad API.

Constraints: no new browser runtime dependency without Zac's approval;
do not mutate consumer data; do not expose internal DOM as the
customization API; `default` stays the authored DTCG source of truth.

## Decision

### 1. Build-time generation; CSS string returned, `.css` files shipped

`defineTheme` runs **on the Node side only** (app build, package build, or
a thin CLI wrapper). It returns a CSS string plus catalogs. Flagship
themes are compiled at `@ghostvue/themes` build and published as `.css`
files. Runtime switching applies pre-generated CSS with `data-ghost-theme`.

| Delivery                    | Role                                                 |
| --------------------------- | ---------------------------------------------------- |
| `defineTheme(…).css`        | Canonical generator output                           |
| Published `.css` files      | How flagships (and typical apps) ship                |
| CLI that writes that string | Convenience, not a second compiler                   |
| Vite plugin                 | Not v1; `writeFileSync` / a virtual module is enough |

Rejected for v1: generating ramps in the browser (would put `culori` on
the client and flash unless every SSR response inlined fresh CSS);
shipping only a Vite plugin (locks non-Vite consumers).

`culori` stays out of the **browser** graph. The Node generator may keep
using it. **Do not add `culori` as a runtime dependency of
`@ghostvue/themes`'s main entry.** Promoting it to a browser dependency
needs Zac's approval ([dependency policy](../standards/dependencies.md)).

### 2. Signature

`primary` is a CSS color **or** an OKLCH hue. A hue-only input is the
issue's `primaryHue` sketch; a color string is the brand-paste path and
matches `seeds.json`. One seed drives both modes (dark is derived with
the existing dark lightness/chroma curves, not a second required input).

```ts
/** OKLCH hue in `[0, 360]` (`360` ≡ `0`), or a parseable sRGB/OKLCH/HSL CSS color. */
export type ColorSeed = number | string

export type ThemeDensity = 'compact' | 'comfortable' | 'spacious'
export type ElevationFlavor = 'subtle' | 'standard' | 'dramatic'
export type GradientFlavor = 'none' | 'subtle' | 'aurora'

export interface DefineThemeInput {
  /** `data-ghost-theme` value. Kebab-case. Not `default`. */
  name: string
  primary: ColorSeed
  /** Neutral hue/color, or `'none'` for chroma 0. Default: primary hue, low chroma. */
  neutralTint?: ColorSeed | 'none'
  /** Defaults: current `default` theme status seeds (not derived from primary). */
  status?: {
    success?: ColorSeed
    warning?: ColorSeed
    danger?: ColorSeed
    info?: ColorSeed
  }
  /** `0` sharp → `1` designed (including pill). Default `1`. */
  roundness?: number
  /** Unset `data-ghost-density` under this theme. Default `'comfortable'`. */
  density?: ThemeDensity
  /** Unitless duration scale. Default `1`. */
  motionIntensity?: number
  /** Shadow/lift recipe. Default `'standard'`. */
  elevation?: ElevationFlavor
  /** `gradient.accent` / aurora recipe. Default `'subtle'`. */
  gradient?: GradientFlavor
  /** CSS `font-family` list. Sets both family tokens. Default: system UI sans stack. */
  fontFamily?: string
}

export interface DefinedTheme {
  name: string
  css: string
  tokens: TokenManifest['tokens']
  manifest: TokenManifest
}

export function defineTheme(input: DefineThemeInput): DefinedTheme
```

`TokenManifest` is the ADR 0007 JSON catalog (`theme` set to `input.name`).

**Defaults:** `neutralTint` from `primary`'s hue at library-neutral
chroma; `status` = today's success/warning/danger/info seeds; `roundness
= 1`; `density = 'comfortable'`; `motionIntensity = 1`; `elevation =
'standard'`; `gradient = 'subtle'`; `fontFamily` unset (the authored
`font.family.sans` system stack).

**Validation (throw, do not coerce):** `name` matches
`/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/`, length ≤ 64, not `default`. Hue is
finite and in `[0, 360]` (`360` is equivalent to `0`). Color strings must
parse to an absolute color (`currentColor`, `inherit`, relative colors
rejected). `roundness` and `motionIntensity` in `[0, 1]`. Enums must be
exact. `fontFamily` is a comma-separated list whose entries are each a
quoted name or plain identifiers; `;`, braces, `<`, `>`, backslashes,
parentheses, newlines, unbalanced quotes, empty entries, and CSS-wide keywords
are rejected, because the value is written verbatim into a custom property
declaration. After fg auto-adjust, every WCAG AA pair from `evaluateContrast`
must pass or `defineTheme` throws.

```ts
import { defineTheme } from '@ghostvue/themes/define'
import { writeFileSync } from 'node:fs'

const acme = defineTheme({ name: 'acme', primary: '#0f766e', roundness: 0.5 })
writeFileSync('src/acme.css', acme.css)
```

```html
<main class="ghost-theme" data-ghost-theme="acme">…</main>
```

### 3. Apply and scope

Token sheets set properties on
`:where([data-ghost-theme='<name>'])`. `.ghost-theme` **without**
`data-ghost-theme` continues to mean `default`. Implementation must stop
treating `.ghost-themed-scope` as a token host (today it is in `CSS_HOST`,
which would pin themed wrappers to `default` inside a nested flagship).
`.ghost-themed-scope` stays a recipe scope only.

`data-ghost-mode` and `data-ghost-density` stay orthogonal and nestable: a
descendant attribute wins. Generated CSS still follows
`prefers-color-scheme` when mode is unset. Theme CSS sets
`--ghost-roundness` and `--ghost-motion-intensity` on its host; nested hosts
override. A theme's `density` default is the unset-density rule **under
that `data-ghost-theme` only**; global unset density on `default` remains
`comfortable`.

Recipes (`default.css` button/elevation/motion rules) stay theme-agnostic
and consume `--ghost-*`. Flagship files are token sheets, not forks of
`default.css`. Import recipes plus every theme the page might show:

```ts
import '@ghostvue/themes/default.css'
import '@ghostvue/themes/calm.css'
import '@ghostvue/themes/vibrant.css'
import '@ghostvue/themes/mono.css'
```

**No-flash:** all used token sheets are in the document before first
paint; the host HTML already has `data-ghost-theme` (SSG/SSR). Mode needs no
JS. Persisted docs/app choice may use a tiny blocking inline script that
writes `data-ghost-theme` from `localStorage` before paint. Do not generate
or fetch theme CSS after hydrate as the supported path.
`startThemeTransition` remains mode-only; theme switches are
`setAttribute('data-ghost-theme', name)` (callers may wrap the View
Transitions pattern themselves).

### 4. Flagships are checked-in `defineTheme` calls

Flagships are TypeScript configs compiled by the themes package build,
not parallel hand-tuned DTCG trees. That dogfoods the generator. `default`
stays authored DTCG (`seeds.json` + semantic overlays). Escape hatch: a
small DTCG overlay next to a flagship config only when a knob cannot
express a needed token.

```ts
defineTheme({
  name: 'calm',
  primary: 215,
  neutralTint: 215,
  roundness: 0.5,
  density: 'compact',
  motionIntensity: 0.6,
  elevation: 'subtle',
  gradient: 'none',
})

defineTheme({
  name: 'vibrant',
  primary: 292,
  neutralTint: 280,
  roundness: 1,
  density: 'comfortable',
  motionIntensity: 1,
  elevation: 'dramatic',
  gradient: 'aurora',
})

defineTheme({
  name: 'mono',
  primary: '#171717',
  neutralTint: 'none',
  roundness: 0,
  density: 'comfortable',
  motionIntensity: 0.45,
  elevation: 'subtle',
  gradient: 'none',
})
```

`mono` keeps default **status** hues so danger/success stay
distinguishable. Docs chrome boots into `default` (`data-ghost-theme="default"`)
on first paint and ships a switcher for `default` | `calm` |
`vibrant` | `mono`. (Calibrated in `#330`: `calm` roundness moved from `0.3`
to `0.5` so compact corners land on crisp `2px` geometry instead of subpixel
`1.2px`/`2.4px`, and docs first paint switched from `calm` to the calibrated
`default` Precision SaaS baseline while keeping all four themes in the live
switcher.)

### 5. Contrast: auto-adjust fg, then fail loudly

Keep the existing WCAG 2 AA gate (`4.5:1`, APCA advisory). The generator
does **not** mutate the caller's primary seed (anchor pin stays). It
walks each ramp to choose `*.fg` / on-color steps (and hover/active
pairs) that pass `evaluateContrast`. If no step works, **throw** — never
return CSS that `pnpm contrast` would reject. Shipped `default` +
flagships stay in `pnpm contrast`.

### 6. Package placement

Stay in `@ghostvue/themes`. No new package.

| Export                                              | Contents                                                        | Runtime                                          |
| --------------------------------------------------- | --------------------------------------------------------------- | ------------------------------------------------ |
| `@ghostvue/themes`                                  | wrappers, `tokens`, `startThemeTransition`, flagship name union | browser; **no `defineTheme`**                    |
| `@ghostvue/themes/define`                           | `defineTheme` + types                                           | **Node only** (`exports.node` / documented Node) |
| `@ghostvue/themes/calm.css` (and `vibrant`, `mono`) | compiled token sheets                                           | CSS                                              |
| `@ghostvue/themes/default.css`                      | recipes + `default` tokens                                      | CSS                                              |

Main entry must not re-export `defineTheme`, so app bundles cannot pull
`culori` by accident. **New browser runtime dependency: none, unless Zac
approves an isomorphic generator.**

## Alternatives considered

**Runtime (browser) generation.** Rejected for v1. Bundle cost, SSR
flash, and a new runtime `culori` dependency. Revisit only with Zac's
approval.

**Hand-tuned DTCG overlays as the flagship source.** Rejected as the
ordinary path; the generator would be unproven. Overlays remain an escape
hatch.

**Hue-only `primaryHue`.** Rejected as the sole input. Brand guidelines
hand over hex; hue drops chroma and lightness. The union preserves the
sketch.

**Vite plugin as the public API.** Rejected. The function returning CSS is
the API; a plugin would wrap it later if Vite-only ergonomics demand it.

**Injecting `<style>` at runtime as the apply API.** Rejected. Fights
no-flash and duplicates `data-ghost-theme` scoping.

**Deriving status hues from primary.** Rejected. Danger must not collapse
into the brand color.

## Consequences

- Node `defineTheme` lives at `@ghostvue/themes/define` (not the main
  entry). Flagship CSS is compiled at package build. `pnpm contrast`
  gates `default`, `calm`, `vibrant`, and `mono`. Docs chrome boots into
  `default` on first paint and restores a persisted choice with a blocking
  inline script.
- `default` DTCG pipeline is unchanged.
- Nested themed wrappers inherit the nearest `data-ghost-theme` because
  `.ghost-themed-scope` is no longer a token host.

## Compatibility implications

Package is unpublished (`0.0.0`). Selector change for
`.ghost-themed-scope` is required for nesting and is backwards-compatible
for `default` if `.ghost-theme` / `[data-ghost-theme='default']` keep
emitting the same variables. Headless `@ghostvue/vue` is unchanged. No
browser dependency added. Accessibility: AA remains a hard fail for every
generated theme.

## Decision record (Zac, 2026-11-11)

1. **Node-only.** `defineTheme` runs in Node. `culori` stays a
   `devDependency` of `@ghostvue/themes`. No new runtime dependency.
2. **Flagship names:** `calm`, `vibrant`, and `mono`.
3. **Docs chrome dogfoods `calm` on first paint** (amended in `#330` to
   boot into `default` on first paint once authored tokens were calibrated to
   Precision SaaS proportions, while keeping `calm`, `vibrant`, and `mono` in
   the live docs switcher). `default` stays the published baseline theme.
4. **`default` stays hand-authored DTCG** for now.
5. **Ship `elevation` and `gradient` flavor knobs in v1.**
6. **A small blocking inline script in the docs is acceptable** to restore
   a persisted theme before paint.

## Amendment: `fontFamily` input (2026-12-01)

A palette could not carry its own typeface, so a brand with a custom or
monospace face had to override tokens by hand, and needed two of them:
`--ghost-type-family-sans` for component text and `--ghost-action-label-family`
for action labels (buttons, badges, checkboxes). Overriding only the first
left action labels on the system stack.

Maintainer decision: add **one** input, `fontFamily?: string`. When set, it
replaces the values of the semantic tokens `type.family.sans` and
`action.label.family` (emitted as `--ghost-type-family-sans` and
`--ghost-action-label-family`) under `[data-ghost-theme='<name>']`. These are
the only family tokens the themed recipes read. When it is omitted, the
generator does not touch either token, so generated CSS is byte-identical to
themes defined before the input existed, including the flagships.

- **No `monoFamily`.** The token catalog has no monospace family token for it
  to set. Revisit if recipes gain one.
- **No font loading.** `fontFamily` only names families. Loading or bundling
  web fonts, and a type scale input, are out of scope.
- **Validation.** Entries are allow-listed (quoted name or plain identifiers)
  rather than escaped, so a value cannot end the declaration or rule, open a
  comment or block that swallows the rest of the sheet, or close an inline
  `<style>`.
- The CLI accepts the same value as `--font-family`.
