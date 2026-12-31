# ADR 0008: Brand-input theme generator and flagship themes

Identifiers updated for the GhostVue rebrand (ADR 0010).

- Status: accepted
- Date: 2026-11-11
- Decision owners: @zprue743, repository maintainers
- Relates to: [ADR 0007](./0007-token-pipeline.md) (pipeline, `data-ghost-*`,
  CSS names); GHO-68 / GHO-61f

Accepted 2026-11-11 with the answers in [Decision record](#decision-record-zprue743-2026-11-11).

> **Approved amendment (2026-12-25), implemented:** `defineTheme` also runs in
> the browser through its own entry, `@ghostvue/themes/define/browser`. See
> [Amendment: browser generation and theme transitions](#browser-generation-amendment).
>
> **Approved amendment (2026-12-26), implemented:** `startThemeTransition`
> switches palette, mode and density together, as the
> [revision for 0.9.0](#theme-transition-revision) says. [`null` mode](#null-mode-amendment)
> was decided separately and ships.
>
> **Approved amendment (2026-12-04), implemented:** a shared palette
> sheet with small per-palette difference sheets, as an additive opt-in, is
> specified in
> [Amendment (approved): shared palette sheet](#shared-palette-sheet-amendment).
>
> **Approved amendment (2026-12-27), implemented:** a theme that always prints
> light. See [Amendment (approved): `print` input](#print-amendment).
>
> **Approved amendment (2026-12-28):** one hue for the heatmap shades. See
> [Amendment (approved): `chartScaleHue` input](#chart-scale-hue-amendment).
>
> **Approved amendment (2026-12-30), implemented:** exact values for the variables that no
> input sets, exact button colors, and a list of failures on the error. See
> [Amendment (approved): every theme variable through `overrides`](#every-variable-amendment).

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

Constraints: no new browser runtime dependency without @zprue743's approval;
do not mutate consumer data; do not expose internal DOM as the
customization API; `default` stays the authored DTCG source of truth.

## Decision

### 1. Build-time generation; CSS string returned, `.css` files shipped

`defineTheme` runs **on the Node side only** (app build, package build, or
a thin CLI wrapper), except for live previews through the
[browser entry](#browser-generation-amendment). It returns a CSS string plus catalogs. Flagship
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
needs @zprue743's approval ([dependency policy](../standards/dependencies.md)). It was
given on 2026-12-25 for the opt-in
[browser entry](#browser-generation-amendment) only.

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
  /** CSS `font-family` list for code. Sets only the mono family token. Default: system monospace stack. */
  monoFamily?: string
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
`font.family.sans` system stack); `monoFamily` unset (the authored
`font.family.mono` system stack).

**Validation (throw, do not coerce):** `name` matches
`/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/`, length ≤ 64, not `default`. Hue is
finite and in `[0, 360]` (`360` is equivalent to `0`). Color strings must
parse to an absolute color (`currentColor`, `inherit`, relative colors
rejected). `roundness` and `motionIntensity` in `[0, 1]`. Enums must be
exact. `fontFamily` (and `monoFamily`, with the same rules) is a
comma-separated list whose entries are each a quoted name or plain
identifiers; `;`, braces, `<`, `>`, backslashes, parentheses, newlines,
unbalanced quotes, empty entries, and CSS-wide keywords are rejected, because the value is written verbatim into a custom property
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

| Export                                              | Contents                                                        | Runtime                                                      |
| --------------------------------------------------- | --------------------------------------------------------------- | ------------------------------------------------------------ |
| `@ghostvue/themes`                                  | wrappers, `tokens`, `startThemeTransition`, flagship name union | browser; **no `defineTheme`**                                |
| `@ghostvue/themes/define`                           | `defineTheme` + types                                           | **Node only** (`exports.node` / documented Node)             |
| `@ghostvue/themes/define/browser`                   | `defineTheme` + types                                           | browser, opt-in ([amendment](#browser-generation-amendment)) |
| `@ghostvue/themes/calm.css` (and `vibrant`, `mono`) | compiled token sheets                                           | CSS                                                          |
| `@ghostvue/themes/default.css`                      | recipes + `default` tokens                                      | CSS                                                          |

Main entry must not re-export `defineTheme`, so app bundles cannot pull
`culori` by accident. **New browser runtime dependency: none, unless @zprue743
approves an isomorphic generator.**

## Alternatives considered

**Runtime (browser) generation.** Rejected for v1. Bundle cost, SSR
flash, and a new runtime `culori` dependency. Revisit only with @zprue743's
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

## Decision record (@zprue743, 2026-11-11)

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
  to set. Revisit if recipes gain one. (Superseded by the
  [`monoFamily` amendment](#mono-family-amendment).)
- **No font loading.** `fontFamily` only names families. Loading or bundling
  web fonts, and a type scale input, are out of scope.
- **Validation.** Entries are allow-listed (quoted name or plain identifiers)
  rather than escaped, so a value cannot end the declaration or rule, open a
  comment or block that swallows the rest of the sheet, or close an inline
  `<style>`.
- The CLI accepts the same value as `--font-family`.

## Amendment: `monoFamily` input (2026-12-07) {#mono-family-amendment}

The catalog now has `type.family.mono` (`--ghost-type-family-mono`), which
prose inline code, bare `pre`, `kbd`, and the code block recipe read. Themes
that wanted their own code face still had to override it by hand.

Decision: add `monoFamily?: string`. When set, it replaces the value of
`type.family.mono` under `[data-ghost-theme='<name>']` and nothing else. It is
validated by the same allow-list as `fontFamily`. When omitted, the generator
does not touch the token, so generated CSS, including the flagships, stays
byte-identical. `fontFamily` keeps its scope: it still does not set the code
face. The input is unrelated to the `mono` flagship palette. Font loading stays
out of scope. The CLI accepts the same value as `--mono-family`.

## Amendment: `null` mode in `startThemeTransition` (2026-12-23) {#null-mode-amendment}

`startThemeTransition(element, mode)` accepted only `'light'` and `'dark'`. The
system mode is the absence of `data-ghost-mode`, so an app with a Light, Dark
and System switch could crossfade two of its three choices and had to rebuild
the View Transitions pattern for the third.

Decision (approved by @zprue743 on 2026-12-23): `mode` also accepts `null`,
which removes `data-ghost-mode` from `element`. The removal follows the same
path as a write: inside the transition when there is one, and immediately under
reduced motion, without View Transitions, or without a `document`. Existing
calls behave as before.

- **What applies afterwards** depends on context, not on the helper. The
  element takes the mode of its nearest ancestor that sets `data-ghost-mode`,
  and follows `prefers-color-scheme` only when no ancestor sets one.
- **`null`, not `'system'`.** `null` says what happens to the attribute.
  `'system'` would promise the system preference, which is wrong under an
  ancestor that sets a mode.
- **Still mode-only.** This takes only the mode part of Q5 in the
  [browser generation and theme transitions amendment](#browser-generation-amendment)
  below. Its options form and `theme` and `density` switching are still not
  approved.

## Amendment: `ink` and `overrides` inputs (2026-12-23) {#exact-colors-amendment}

`defineTheme` derived every surface, text and border color from its seeds. A
brand with an approved palette had to generate a sheet and then override about
twenty tokens by hand, which skipped the contrast check and repeated the dark-mode
selectors. Separately, `surface.fg`, `text.default` and the focus color alias the
fixed `color.ink`, `color.mist` and white primitives, so they stayed slate
whatever `neutralTint` was.

Decision (approved by @zprue743 on 2026-12-23): add two optional inputs.
Without them, generated CSS, including the flagships, stays byte-identical.

**`ink?: 'fixed' | 'tinted'`**, default `'fixed'`. `'tinted'` moves `color.ink`
and `color.mist` onto the neutral hue at their own lightness, as the generator
already does for the dark surfaces, and points the dark focus color at
`color.mist`. Everything that reads the ink follows: body text, the focus color,
inverse surfaces, and dark labels on filled actions. It is opt-in because it
changes the text color of every generated theme.

**`overrides?: Partial<Record<ThemeOverrideToken, { light: string; dark: string }>>`**,
limited to these semantic tokens:

- `surface.bg`, `surface.fg`, `surface.subtle.bg`, `surface.muted.bg`,
  `surface.inverse.bg`, `surface.inverse.fg`
- `elevation.1.bg` to `elevation.5.bg`
- `text.default`, `text.muted`, `text.subtle`, `text.inverse`, `text.primary`
- `border.default`, `border.muted`, `border.strong`, `border.hairline`,
  `border.primary`, `border.focus`

Details settled with the build:

- **Raised surfaces are included.** Cards, menus and dialogs fill with
  `elevation.*.bg`. In dark mode those do not follow `surface.bg`, so a list
  without them could not express a brand's panel color.
- **Status tokens are not.** `status.*` already takes a seed per tone.
- **Contrast.** Overrides are applied before the contrast pass. Generated
  foregrounds are still adjusted around them. An override is never adjusted: an
  unreadable one throws and names the pair. Themes with overrides also check
  body and muted text on `surface.subtle.bg` and `surface.muted.bg`, which
  generated palettes satisfy by construction.
- **`border.focus` sets the focus ring.** It aliases `focus.ring.color`, and the
  two are one indicator, so the override writes the ring color. It must reach
  3:1 on `surface.bg` (WCAG 2 1.4.11). That is also checked when only
  `surface.bg` is overridden, because nothing adjusts the focus color.
- **Built-in chart series colors are not checked on an overridden surface.** They
  are one fixed set, so a failure on `surface.bg` or `surface.muted.bg` would
  reject a brand's page color for a color that the brand did not choose. The
  guide asks authors to check them. Surfaces that are not overridden keep the
  check. Series colors that a theme [sets itself](#every-variable-amendment) are
  checked everywhere.
- **Both modes are required**, and an unknown token throws. Colors that hex would
  change throw instead of being altered: anything outside sRGB, and
  translucent surfaces, text or focus colors. Other borders may be translucent, as
  the default hairline is.
- **`paletteCss`.** An override or a status color can give both modes one color.
  Colors that vary by mode without overrides, or in the shared sheet, stay in the
  mode rules, so the difference sheet still replaces every shared declaration.
- The CLI accepts `--ink` and `--overrides <file.json>`.

Component tokens, the `default` theme, the flagship palettes and browser
generation are out of scope.

### Addition: `control.border` (2026-12-26) {#control-border}

Form controls drew their resting border with `border.default`, about 1.7:1 on
the page in light mode. They now read `control.border`, which `defineTheme`
derives: in light mode a neutral between steps 400 and 500 on the theme's hue,
in dark mode neutral 700. It joins the override list.

- The generated color is checked at 3:1 on `surface.bg`. When a theme overrides
  only `surface.bg` and the derived color no longer reaches 3:1 there, the
  quietest neutral step that does replaces it.
- An override is used as written and not checked, and it may be translucent. A
  quieter edge is a choice a theme may make, unlike an unreadable text color.
- It does not follow a `border.default` override, which is usually a quiet line
  color.

### Addition: text and lines on raised surfaces (2026-12-31) {#raised-surfaces}

Outline and ghost buttons, links and colored lines are drawn on cards, menus and
dialogs as well as on the page. In dark mode those are lighter than the page, so a
color that reads on the page could be hard to read in a dialog. In about 7 of 100 themes made
from random colors, the text of an outline or ghost button was below 4.5:1 there at
rest. "Raised surfaces" are `elevation.1.bg` to `elevation.4.bg`. No component uses `elevation.5.bg`.

- **Button text.** The generated fills of `primary`, `neutral` and `danger` also
  reach 4.5:1 as text on `surface.bg` and on the raised surfaces, so the text of
  outline and ghost buttons does at rest. A fill that already did stays as it was. Where a
  theme sets surfaces on which no shade reads, `defineTheme` throws and names the
  pair, such as `action.primary.bg` on `elevation.4.bg`.
- **Exact fills** are used outside of buttons only where they read on all of these
  surfaces. An exact fill that is too close to one of them keeps the button and
  leaves its links and outlines in the generated color, as it already did for
  menus.
- **Colored lines.** `border.primary`, `border.success`, `border.warning`,
  `border.danger` and `border.info` reach 3:1 on the same surfaces. In light mode they
  were the seed itself, so a light brand color such as `#ffd400` gave a line at 1.4:1.
  Now the closest shade that is visible takes its place. A seed that is
  visible is kept exactly, and a `border.primary` override is used as written.

The built-in themes don't change.

## Amendment: browser generation and theme transitions (2026-12-03) {#browser-generation-amendment}

> [!IMPORTANT]
> **Browser generation: approved 2026-12-25, implemented.** @zprue743 approved
> a browser version of `defineTheme` that only the apps importing it pay for,
> which is the recommended option for Q1 to Q3 in the
> [decision](#browser-generation-decision). It adds one opt-in export and
> replaces "Node only" in decision 1 and section 6 for that export. See
> [Implementation notes](#browser-generation-implementation).
>
> **Theme-aware `startThemeTransition`: approved 2026-12-26, implemented.**
> @zprue743 approved the [revision for 0.9.0](#theme-transition-revision), which
> answers Q4 and Q5. Section 3 describes what shipped before.

### Evidence

Consumer feedback on 0.2.0 from an app builder:

- A theme playground could not offer "pick any brand color and preview it
  live", because `defineTheme` runs only in Node. The reporter suggested a
  browser-safe, tree-shakable build, or a `defineThemeTokens()` that returns
  the token map without CSS.
- Switching `data-ghost-theme` snaps. The reporter asked for
  `startThemeTransition(el, { theme, mode, density })`. The docs site already
  wraps the View Transitions pattern for theme switches in a docs-local helper
  ([#351](https://github.com/zprue743/ghostvue/issues/351), shipped in #358),
  and that issue noted a public helper would need an update to this ADR.

### Measurement: a browser entry for `defineTheme` {#browser-generation-measurement}

Measured at commit `63e94ca` with Node 22.23.5, esbuild 0.28.2 (the
`@ghostvue/themes` devDependency), and culori 4.0.2. Each bundle is ESM,
`bundle: true`, `minify: true`, tree-shaking on, target `es2022` for the
browser (`node22` for the baseline). It exports `defineTheme` and
`DefineThemeError` from `packages/themes/scripts/lib/define-theme.js`. Gzip is
`zlib.gzipSync` level 9, as in `scripts/lib/bundle-size.js`.

| Bundle                                                                               | Min (B) | Gzip (B) | culori in min (B) | Token templates in min (B) |
| ------------------------------------------------------------------------------------ | ------: | -------: | ----------------: | -------------------------: |
| Today's Node `dist/define.js` (reads templates from disk at runtime)                 |  87,766 |   30,444 |            44,790 |                          0 |
| Browser, `import … from 'culori'` (all modes registered)                             | 143,222 |   40,007 |            44,788 |                     56,193 |
| Browser, `culori/fn` plus the CSS Color 4 modes `culori/css` registers               | 127,811 |   34,423 |            29,398 |                     56,193 |
| Browser, `culori/fn` plus only `rgb`, `lrgb`, `hsl`, `oklab`, `oklch`                | 118,950 |   31,632 |            20,578 |                     56,193 |
| `renderTokenCss` alone (shared code, for reference)                                  |   7,492 |    2,746 |                 0 |                          0 |
| Token-map-only path: CSS bundle above without the CSS, TypeScript and docs renderers | 115,707 |   30,493 |            29,382 |                     56,193 |
| Token-map-only path that also drops the manifest renderer                            | 115,333 |   30,331 |            29,382 |                     56,193 |

Other figures from the same run:

- The six token template files (`seeds`, `primitives`, `semantic`, and the dark,
  compact and spacious overlays) are 61,009 B as minified JSON and 9,724 B
  gzipped on their own. They are the largest part of a browser bundle, and no
  variant can drop them, because the generator clones and edits them.
- One generated theme (`acme`, `#0f766e`) is 111,297 B of CSS, or 8,265 B
  gzipped. A live preview injects this once per change.
- One warm `defineTheme` call takes about 19 ms (median of 50, p90 20 ms, max
  30 ms) with the minimal browser bundle in Node on a 2.1 GHz Xeon. That is
  fast enough for a debounced color picker, not for every `input` event at
  60 fps.

**Parity.** Both browser bundles that register the CSS Color 4 modes produce
byte-identical CSS to the Node generator for 15 inputs: the three flagships,
hex, a named color, `rgb()`, `hsl()`, `oklch()`, `lab()`, `lch()`, `hwb()`,
`color(display-p3 …)`, `color(srgb …)`, and the rejected `currentColor` (same
error). The minimal bundle rejects `lab()`, `lch()`, `hwb()`, and
`color(display-p3 …)` as unparseable, so its validation would differ from Node.

**What must be split.** A plain `platform: 'browser'` build fails to resolve
`node:fs`, `node:path`, `node:url`, and `node:fs/promises`:

- `define-theme.js` reads the six templates with `readFileSync` at module load,
  after locating them with `import.meta.url` (`resolveTokensDir`). A browser
  build must import them as JSON instead. The measurement swapped that block for
  JSON imports.
- `compile-tokens.js` imports `node:fs/promises` and `node:path` at module top
  for `loadTokenDocuments` and `writeThemeTokenOutputs`, which `defineTheme`
  never calls. The measurement stubbed those imports, and tree-shaking removed
  them from every browser bundle. An implementation should move the file I/O
  into a Node-only module so the compiler core has no Node imports.
- Nothing else uses Node APIs (`process`, `Buffer`) on the generation path.

**Main entry.** An opt-in subpath leaves the main entry unchanged: it would be
another esbuild output next to `dist/define.js`, built by
`scripts/bundle-define.mjs`, and `src/index.ts` does not import it. The
`exports` map gains one key, and `typesVersions` gains one entry. Existing keys,
including `./define`, keep their targets. Today the main entry pulls in neither
`culori` nor `defineTheme`, which
`tests/integration/themes-main-entry-graph.test.ts` asserts and which passed at
this commit. Do **not** add a `browser` condition to the existing `./define`
key. That would change what existing imports resolve to, and a server build and
a client build of the same import would get different modules.

**Reproduce.** Bundle the entry above with the esbuild API and three plugins:
(1) an `onLoad` for `define-theme.js` that removes its three `node:` imports and
replaces everything from `function resolveTokensDir()` up to
`export const flagshipThemes` with six JSON imports of the same files from
`packages/themes/tokens/`, (2) an `onResolve` that maps `node:*` to a stub
module that throws, which must not survive tree-shaking, and (3) for the
`culori/fn` rows, an `onResolve` for `culori` that points at a shim. One shim is
`import 'culori/css'; export { clampChroma, converter, formatHex, parse,
wcagContrast } from 'culori/fn'`. The other registers only the five modes with
`useMode` and then re-exports. Read `metafile` `bytesInOutput` for the
per-input shares. For parity, import each bundle in Node and compare
`defineTheme(input).css` and error messages with
`scripts/lib/define-theme.js`.

### Recommendation: browser generation

**Add an opt-in browser subpath, `@ghostvue/themes/define/browser`.** It
exports the same `defineTheme`, `DefineThemeError`, and types as `./define`.

- It costs about 34.4 KB gzip, paid only by apps that import it. The main entry
  and `./define` stay as they are.
- It uses `culori/fn` with the CSS Color 4 modes, so it is byte-identical to the
  Node generator. The minimal mode set saves 2.8 KB gzip but would accept fewer
  colors than Node does. One contract across both entries is worth more than
  that.
- culori stays a `devDependency`, inlined at build time as it is in
  `dist/define.js` today. Consumers install nothing new. But culori code does
  reach the client for apps that opt in, and that is exactly the promotion
  decision 1 reserved for the maintainer. The amendment needs that approval
  explicitly.
- The no-flash rules in section 3 do not change. The browser entry is for live
  previews and playgrounds. Production still ships generated CSS (built in
  Node, or exported from the playground) present before first paint. Injecting
  the preview `<style>` stays in caller code; this does not reopen the rejected
  "inject `<style>` at runtime" apply API.

**Do not add a token-map-only function.** `defineTheme` already returns
`tokens` and `manifest` beside `css`. A real token-only path, measured by
having `compileTokenDocuments` skip `renderTokenCss`, `renderTokenTypescript`
and `renderTokenDocs` in the CSS Color 4 browser bundle, is 115,707 B min and
30,493 B gzip: about 12.1 KB min and 3.9 KB gzip (11%) less. Dropping the
manifest renderer as well saves only 0.2 KB gzip more. culori and the
templates still make up most of the cost. A playground also needs CSS to preview, so it would have to write
its own CSS from the map, a second CSS writer that would drift from the
selectors, print, and forced-colors rules in `renderTokenCss`.

**Keeping Node-only** remains the fallback if the maintainer does not want
culori on any client. In that case the docs should say how a playground can
preview through a server endpoint that calls `defineTheme`.

### Recommendation: theme-aware `startThemeTransition` {#theme-transition-recommendation}

The public helper
([`start-theme-transition.ts`](https://github.com/zprue743/ghostvue/blob/master/packages/themes/src/start-theme-transition.ts))
writes `data-ghost-mode` inside `document.startViewTransition`. It writes
immediately when there is no `document` (SSR), no `matchMedia`, no View
Transitions support, or reduced motion is requested. Then it awaits `finished`.

The docs-local helper
([`docs-theme-transition.ts`](https://github.com/zprue743/ghostvue/blob/master/apps/docs/.vitepress/theme/docs-theme-transition.ts))
uses the same pattern for `data-ghost-theme` and adds two things the public
helper lacks:

- **Latest request wins.** A transition's update runs a frame after it is
  requested, and a skipped transition still runs its update, so updates can run
  late or out of order. Every update writes the most recently requested value,
  so quick switches never end on, or flash, an older theme.
- **Skipped transitions stay quiet.** Starting a second transition before the
  first is ready rejects the first one's `ready` promise. The docs helper
  catches that rejection. The public helper does not handle `ready`, so quick
  repeated calls can log an unhandled rejection.

**Recommended:** add an options form and keep the current one:

```ts
type ThemeTransitionTarget = {
  /** `data-ghost-theme`. `null` removes the attribute. */
  theme?: string | null
  /** `data-ghost-mode`. `null` removes the attribute. */
  mode?: 'light' | 'dark' | null
  /** `data-ghost-density`. `null` removes the attribute. */
  density?: ThemeDensity | null
}

export function startThemeTransition(
  element: Element,
  target: 'light' | 'dark' | ThemeTransitionTarget,
): Promise<void>
```

- `null` only removes the attribute from `element`. What applies afterwards
  depends on context, not on the helper: a removed `data-ghost-mode` or
  `data-ghost-density` resumes inheritance from the nearest ancestor that sets
  it, and only with no such ancestor does mode follow `prefers-color-scheme`
  and density fall back to the theme default. Removing `data-ghost-theme` from
  an element that also carries `.ghost-theme` makes that host use the
  `default` palette rather than inherit an ancestor's theme. The docs must say
  this, with a nested-scope example.
- An omitted key leaves its attribute alone. All requested attributes are
  written in **one** update, so switching theme and mode together is one
  crossfade, not two.
- Per element, the newest request wins (state in a `WeakMap`). `ready`
  rejections are caught. This also fixes both issues for today's mode-only
  callers.
- `theme` must match the `defineTheme` name pattern or be `default`. An invalid
  value throws, as `defineTheme` does. The type stays `string` because
  consumers name their own generated themes.
- Fallbacks are unchanged: immediate write without a `document`, without View
  Transitions, or under `prefers-reduced-motion: reduce`.

Risks to record in the docs:

- **Document-wide snapshot.** `document.startViewTransition` crossfades the
  whole page, even when `element` is a nested scope. Element-scoped view
  transitions are not yet broadly available, so the helper should not promise
  them.
- **Duration source.** The crossfade reads `::view-transition-*(root)` timing
  from the root's motion tokens, not from a nested scope's theme.
- **Density changes geometry.** Old and new layouts crossfade, so content of
  different sizes is briefly visible twice. This is acceptable at
  `motion.duration.moderate`, and reduced motion skips it.
- **Input during the crossfade.** The page does not take pointer input for the
  length of the crossfade. Focus and the accessibility tree are unaffected.
- **SSR and first paint.** The helper is never the first-paint path.
  Persisting a choice and restoring it with a blocking inline script remains
  the caller's job, as section 3 says.

Alternatives: keep the helper mode-only and document the docs pattern for
callers (nothing new to maintain, but every app rebuilds the race handling the
docs needed), or add a separate `startThemeSwitch` (two helpers that overlap
for mode).

### Revision for 0.9.0 {#theme-transition-revision}

> [!IMPORTANT]
> **Approved by @zprue743 on 2026-12-26 for `0.9.0`**, as written in
> [PR #1210](https://github.com/zprue743/ghostvue/pull/1210), and implemented. This revises the [recommendation](#theme-transition-recommendation)
> and answers Q4 and Q5. Where the two differ, the revision wins.

The helper as it shipped before had two faults, which are fixed for every caller:

1. A second call while the first is starting logs an unhandled `AbortError`,
   "Transition was skipped" (reproduced in Chromium with two calls in a row).
2. The browser runs the update on its next rendered frame. When it renders none,
   the update never runs, the attribute is not written, and the promise never
   settles. The docs site has met this on slow machines and guards against it.

The contract, with the signature recommended above plus the `null` that shipped
since:

```ts
export function startThemeTransition(
  element: Element,
  target: 'light' | 'dark' | null | ThemeTransitionTarget,
): Promise<void>
```

- **One helper.** A target object writes `data-ghost-theme`, `data-ghost-mode`
  and `data-ghost-density` in one crossfade. An omitted key leaves its attribute
  alone, `null` removes it.
- **The newest request wins, per element and attribute.** A request during a
  crossfade is written at once and starts no second one. An older update that
  runs later never overwrites it.
- **At most 500 ms.** If the update has not run by then, it is written without a
  crossfade.
- **The promise** resolves when the attributes are written and the crossfade, if
  there is one, has ended or was skipped. It does not reject because a crossfade
  was skipped.
- **No check of the palette name.** This drops the throw recommended above. The
  value is an attribute, and a palette whose CSS is not loaded is already covered
  in [several palettes](../themes/default.md#several-palettes).
- **The first paint is not its job.** That is unchanged from section 3.

**No theme composable.** A `useGhostTheme()` would hold the choice and store it.
Where a choice is stored (cookie, `localStorage`, account), under which name, and
who else may change it differ per app, and a library state would be a second
owner. In Nuxt the [`theme` option](../plans/nuxt-integration.md#theme) and
`@nuxtjs/color-mode` do it. Everyone else gets a guide with code to copy, tested
as an example: an inline script that sets the three attributes from
`localStorage` before the first paint and ignores unknown values, the same with a
cookie on the server, and a switch for palette, mode with "System", and density.

| Must hold                                                                                      | Would break it                     | Evidence                                                                                                                      |
| ---------------------------------------------------------------------------------------------- | ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Quick calls end on the newest value of each attribute, on the same and on different elements   | Light, dark, light ends on dark    | Browser test of three calls in one task and across frames, in Chromium, Firefox and WebKit, with unhandled errors as failures |
| A stalled or rejected transition still writes the attributes, once, and the promise resolves   | The page keeps the old theme       | Unit test with a fake `startViewTransition` that never runs its update, rejects `ready`, or throws                            |
| Theme, mode and density together are one crossfade                                             | Three snapshots                    | The same fake counts its calls                                                                                                |
| Reduced motion, no View Transitions and no `document` write at once, or do nothing on a server | A crossfade under reduced motion   | The existing tests, with the object form added                                                                                |
| `startThemeTransition(el, 'dark')`, `'light'` and `null` behave as today                       | An existing call changes           | The existing tests, unchanged                                                                                                 |
| With the guide's script, the first paint has the stored palette, mode and density              | The page flashes light before dark | Browser test that reads the attributes before the app's script runs, with a stored, an unknown and no value                   |

**Cost:** about 0.4 kB gzipped in the `@ghostvue/themes` script (estimate) for apps
that use the helper. The docs site drops its own copy where the public helper can
replace it.

**Not now:** crossfades of one part of the page, and a sync between tabs.

### Decision requested {#browser-generation-decision}

**Q1 to Q3 resolved 2026-12-25** with the recommended options. **Q4 and Q5 resolved
2026-12-26** by the [revision for 0.9.0](#theme-transition-revision). Recommended
options first.

1. **Q1 — Browser generation.** Recommended: opt-in
   `@ghostvue/themes/define/browser`, with maintainer approval for culori
   (inlined) on the client of apps that import it. Alternatives: keep Node-only;
   add a token-map-only function (not recommended, see above).
2. **Q2 — Accepted colors in the browser entry.** Recommended: the CSS Color 4
   modes, identical to Node (34.4 KB gzip). Alternative: the minimal mode set
   (31.6 KB gzip), which rejects `lab()`, `lch()`, `hwb()`, and `color()`.
3. **Q3 — Subpath name.** Recommended: `@ghostvue/themes/define/browser`.
   Alternative: `@ghostvue/themes/define-browser`.
4. **Q4 — Transition helper.** Recommended: the options form of
   `startThemeTransition` above, keeping the positional `mode` form.
   Alternatives: stay mode-only and document the pattern; add a separate helper.
5. **Q5 — `null` means remove.** Recommended: yes, for all three keys, as
   plain attribute removal with the context-dependent result described above.
   Alternative: no removal, which keeps today's inability to return mode to
   the system preference. (Decided for `mode` only, in the positional form, by
   the [`null` mode amendment](#null-mode-amendment).)

### Follow-up work if approved

1. Split template loading and file I/O out of `define-theme.js` and
   `compile-tokens.js` so the generator core has no Node imports. Keep
   `dist/define.js` output and `pnpm contrast` unchanged.
2. Build `dist/define-browser.js` in `scripts/bundle-define.mjs` (browser
   platform, `culori/fn` with the chosen modes, templates inlined). Add the
   `exports` and `typesVersions` entries, a `pnpm size` budget, a
   `THIRD_PARTY_NOTICES.md` note, and a packed-consumer test that bundles the
   subpath for the browser and checks parity with Node. Extend the main-entry
   graph test to cover the new subpath staying out of the main entry.
3. Document live previews in `docs/themes/define-theme.md`, including that
   production still ships pre-generated CSS. Add a Changeset (minor).
4. Add the options form to `startThemeTransition`, with latest-request-wins
   and `ready` handling. Test a combined write making one transition, quick
   repeated calls ending on the newest value, reduced motion, missing View
   Transitions, no `document`, `null` removal, and invalid names. Update
   `docs/themes/motion.md` and this ADR's section 3. Add a Changeset (minor).
5. Switch the docs theme switcher to the public helper. Keep the docs-local
   setter for the VitePress appearance toggle, which writes through Vue state
   rather than an attribute. `tests/e2e/docs-landing.spec.ts` must keep passing.

### Implementation notes {#browser-generation-implementation}

The follow-up work is done. The docs keep a local transition for the appearance and
density controls: one changes through Vue state, the other must not write after the
reader left the page.

- **One generator.** `define-theme.js` and what it imports have no Node imports.
  `define-bundles.js` builds both entries from it. The browser build replaces two
  modules: `theme-sources.js`, which reads the token templates and the package
  version from disk, and `culori`, for which it loads only the CSS color spaces.
  A Node import anywhere else fails that build. File access and the renderers for
  the TypeScript and docs token files moved to `token-files.js`.
- **Exports.** `defineTheme`, `DefineThemeError` and the types, as proposed. The
  palette sheet check and the flagship inputs, which came after the proposal, stay
  in `./define`.
- **Stamp.** `paletteCss` names the SHA-256 of the shared sheet. Browsers only
  have an asynchronous one, so both builds use the small synchronous
  `sha256.js`. The hash is unchanged.
- **Size.** 36,058 B gzip as `pnpm size` measures it, against 34,423 B in the
  measurement above, because the generator gained inputs and `paletteCss` since
  then. The Node entry shrank from 32.28 kB to 31.55 kB.
- **Parity.** `tests/e2e/define-theme-browser.spec.ts` compares the full result
  with Node's in Chromium, Firefox and WebKit, over every input option, 17 CSS
  color notations and the rejected inputs. `pnpm consumer:packed` repeats a
  smaller comparison with the installed package.
- **One difference.** Node also parses a few notations that culori invented, such
  as `color(--okhsl ...)`. They are not CSS and were never documented, and the
  browser entry rejects them.

## Amendment (approved): shared palette sheet (2026-12-04) {#shared-palette-sheet-amendment}

> [!IMPORTANT]
> **Approved 2026-12-04, implemented.** @zprue743 approved the
> recommended option for each of Q1–Q6 in the
> [decision](#shared-palette-sheet-decision) in
> [PR #776](https://github.com/zprue743/ghostvue/pull/776). This amendment
> measures emitting the declarations that every palette shares once, in a
> shared sheet, with each palette shipped as a small sheet of differences.
> It adds public exports and a new `defineTheme` output, both additive and
> opt-in; full palette sheets stay unchanged. The
> [follow-up work](#shared-palette-sheet-follow-up) implements it; see
> [Implementation notes](#shared-palette-sheet-implementation).

### Evidence {#shared-palette-sheet-evidence}

Apps whose theme picker offers several palettes import a full sheet for each
one (section 3). Since
[#762](https://github.com/zprue743/ghostvue/pull/762), each sheet declares
mode-invariant tokens once per host, but every sheet still repeats the type,
motion, focus, status, and other declarations that are identical in every
palette. An app with four palettes ships those declarations four times.

### Measurement {#shared-palette-sheet-measurement}

Measured at commit `ee9d8f8` (after #762) with Node 22.23.5 and the packed
tarballs and toolchain of `pnpm consumer:packed` (Vite 8.4.0, production
build). Sizes are the bytes of the emitted `.css` assets, and gzip is
`zlib.gzipSync` level 9, as in `cssTransferSize` in
`scripts/lib/consumer-packed.js`. `pnpm consumer:packed` at the same commit
printed 115.2 KB minified / 9.7 KB gzip for its opt-in page, matching the
one-palette opt-in row below.

Palettes:

- **Built-in:** `default` (`tokens.css`), `calm`, `vibrant`, `mono`.
- **`defineTheme`**, generated by the packed `@ghostvue/themes/define`:
  `acme` (`#0f766e`, roundness 0.5), `ocean` (`#1d4ed8`), `ember` (hue 25,
  compact, roundness 0.25, motion 0.5, elevation dramatic, gradient none), and
  `orchid` (`oklch(0.55 0.2 320)`, `neutralTint: 'none'`, spacious, gradient
  aurora, interactivity expressive, a `fontFamily`).

"Today" imports the full sheets. "Shared" imports one shared sheet plus a
difference sheet per palette, split from the same full sheets as described
under [How the split works](#shared-palette-sheet-split). "One" is `calm`,
"four" the built-ins, and "eight" the built-ins plus the four `defineTheme`
palettes.

| Page                                    | Palettes | Today min (B) | Today gzip (B) | Shared min (B) | Shared gzip (B) | Change min / gzip |
| --------------------------------------- | -------: | ------------: | -------------: | -------------: | --------------: | ----------------: |
| Palette CSS only                        |      one |        80,185 |          5,821 |         82,055 |           5,804 |     +2.3% / -0.3% |
| Palette CSS only                        |     four |       320,165 |         21,355 |        227,737 |          12,111 |   -28.9% / -43.3% |
| Palette CSS only                        |    eight |       641,290 |         42,135 |        423,923 |          20,310 |   -33.9% / -51.8% |
| Opt-in page (base + 4 recipes + app)    |      one |       115,220 |          9,694 |        117,113 |           9,759 |     +1.6% / +0.7% |
| Opt-in page                             |     four |       355,200 |         25,264 |        262,795 |          16,103 |   -26.0% / -36.3% |
| Opt-in page                             |    eight |       676,325 |         46,050 |        458,981 |          24,329 |   -32.1% / -47.2% |
| All-in page (`@ghostvue/themes` + rest) |      one |       489,418 |         40,328 |        491,311 |          40,313 |     +0.4% / -0.0% |
| All-in page                             |     four |       648,252 |         50,707 |        587,562 |          44,504 |    -9.4% / -12.2% |
| All-in page                             |    eight |       969,377 |         71,502 |        783,748 |          52,730 |   -19.1% / -26.3% |

The all-in page keeps the full `default` palette that `default.css` already
contains and adds the shared sheet and difference sheets for the others, so
it saves less.

Each sheet on its own, as an on-demand `import()` chunk would load it:

| Sheet         | Full min (B) | Full gzip (B) | Difference min (B) | Difference gzip (B) |
| ------------- | -----------: | ------------: | -----------------: | ------------------: |
| `default`     |       81,170 |         5,899 |             49,492 |               2,872 |
| `calm`        |       80,185 |         5,821 |             48,947 |               2,800 |
| `vibrant`     |       81,363 |         5,990 |             50,092 |               3,059 |
| `mono`        |       77,519 |         5,724 |             46,281 |               2,619 |
| `acme`        |       79,595 |         5,888 |             48,357 |               2,876 |
| `ocean`       |       79,640 |         5,887 |             48,391 |               2,876 |
| `ember`       |       80,651 |         5,857 |             49,402 |               2,832 |
| `orchid`      |       81,335 |         5,911 |             50,280 |               2,965 |
| Shared (once) |            - |             - |             33,168 |               3,323 |

So a palette loaded on demand costs about half as much to transfer. With one
palette the shared layout is no smaller than today's full sheet, as expected.

### How the split works {#shared-palette-sheet-split}

The split is computed per property, against the four built-in palettes that a
package build knows:

- A property is **shared** when every built-in palette declares it in the same
  rules (same at-rules and selectors, with the theme host normalized) with the
  same values. 140 of 241 properties are shared: 706 of the 1,637 declarations
  in the `default` sheet. They are mostly type, motion, focus, status colors,
  state, track, and `color-scheme`.
- Every other property stays in each palette's difference sheet, with **all**
  of its declarations. So do shared properties that a palette sets to
  different values; `orchid`'s `fontFamily` overrides 2 of them. A palette's
  declarations of one property are then all in one layer, and source order and
  `@scope` proximity among them are unchanged.
- What remains per palette is mostly the action, surface, text, and border
  colors, which repeat in every light and dark mode rule, plus elevation,
  gradients, and the density-scaled control, space, and radius tokens. The
  density tokens stay per palette because a palette with a non-default
  `density` (`calm`, `ember`, `orchid`) re-declares them in its unset-density
  rule.
- A finer split, per rule and property, saved 2.4% more minified for four
  palettes but was larger gzipped (12,541 B against 12,111 B) and depends on
  reasoning about `@scope` proximity. It is not proposed.

The shared sheet uses the host `:where(.ghost-theme, [data-ghost-theme])` (zero
specificity, every token host) in `@layer ghostvue-theme.shared`. Difference
sheets keep today's host selector for their palette in
`@layer ghostvue-theme.palette`.

**Equivalence in Chromium.** Chrome for Testing 158 (Playwright 1.63.0)
rendered 288 hosts: each of the eight palettes, with mode unset, light, and
dark, density unset, compact, comfortable, and spacious, under no wrapper, a
`data-ghost-mode="dark"` ancestor, and a `data-ghost-density="compact"`
ancestor. Each host has 12 probe descendants, including dark and light
islands, density islands, and a nested host of another palette. The check read
all 241 properties with `getComputedStyle` under light and dark screens,
reduced motion, forced colors, print, and touch with 2x device pixel ratio. It
compared today's full sheets with three pages: the shared sheet first; the
difference sheets in reverse order with the shared sheet last; and a mix of
full `default` and `acme` sheets with difference sheets for the rest. All
16,241,472 values matched. Two negative controls failed as they should:
without the shared sheet, 523,224 values differed; without the layer order
statement and with the shared sheet last, `orchid`'s font family lost to the
shared value (936 values).

**Reproduce.** Pack `@ghostvue/vue` and `@ghostvue/themes` with
`packGhostvueTarballs` from `scripts/themes-define-packed-smoke.mjs`, install
them into a copy of `tests/fixtures/consumer-packed/vite-app` with the pins from
`consumerDependencyPins`, and generate the four palettes above with the
installed `@ghostvue/themes/define`. Parse each full sheet with PostCSS,
replace its `themeHostSelector(name)` with a placeholder, and key each
declaration by its at-rule chain, selector, and occurrence. Split as described
above and write each sheet with
`@layer ghostvue-theme.shared, ghostvue-theme.palette;` at the top. Build each
page with `vite build` (`GHOSTVUE_SMOKE_VARIANT=opt-in` for the opt-in page and
the CSS-only pages), replacing the entry's imports, and sum the emitted `.css`
assets.

### Proposal {#shared-palette-sheet-proposal}

**Additive and opt-in.** Every existing export and `defineTheme().css` stays a
full, self-contained sheet. Apps with one palette keep using them, and nothing
changes for them.

**Layer order.** `base.css`, the shared sheet, and every difference sheet
start with the same statement:

```css
@layer ghostvue-theme.shared, ghostvue-theme.palette;
```

Whichever sheet loads first fixes the order, and they all agree, so precedence
holds in any load order. The negative control above shows that one statement
in `base.css` alone would not be enough. Full sheets keep their declarations
directly in `ghostvue-theme`, which outranks both sublayers, so an app can mix
full and difference sheets. Recipes also sit directly in `ghostvue-theme`, but
they declare no `--ghost-*` tokens or `color-scheme`, so they do not interact
with either sublayer. The position of `ghostvue-theme` against the app's own
layers does not change.

**New exports.** `@ghostvue/themes/palettes/shared.css` and
`@ghostvue/themes/palettes/<name>.css` for `default`, `calm`, `vibrant`, and
`mono`, generated in the same package build, so the built-in sheets cannot
drift from the shared sheet. The opt-in path for several palettes gains one
import:

```ts
import '@ghostvue/themes/palettes/shared.css'
import '@ghostvue/themes/palettes/calm.css'
import '@ghostvue/themes/base.css'
import '@ghostvue/themes/recipes/button.css'
```

For [on-demand loading](../themes/default.md#load-palettes-on-demand), the
shared sheet joins the initial CSS and each loader imports a difference sheet.
The all-in path adds the shared sheet and difference sheets next to
`@ghostvue/themes`; `default.css` keeps its full `default` palette.

**`defineTheme` output and the version check.** A difference sheet is only
correct next to the shared sheet it was computed against. If an app upgrades
without regenerating a checked-in sheet, a property that moved out of the
shared sheet is missing for that palette, and a shared rule added for a
property the palette overrides leaks the shared value into it. Nothing fails;
the palette quietly changes. A full sheet from an old version, by contrast,
stays self-consistent. So:

- `defineTheme` returns a new `paletteCss` next to `css`, and the CLI gains
  `--palette-only`. `css` is unchanged.
- `paletteCss` starts with a stamp comment naming the shared sheet it needs:
  the first 16 hex digits of the SHA-256 of the shared sheet, plus the package
  version for people reading it. A content hash, not the version, so a release
  that leaves the shared sheet alone does not force regeneration.
- `@ghostvue/themes/define` exports `sharedSheetHash` and
  `checkPaletteSheet(css)`, which throws `DefineThemeError` naming both hashes
  when the stamp is missing or different. The CLI gains `--check <file>...`,
  which exits non-zero on a mismatch. The docs tell apps that check in
  generated sheets to run it in CI. Apps that generate sheets in their build
  are always in step.
- CSS cannot fail loudly on a mismatch, so the check is a build step, not a
  runtime one.
- If a future input made a palette lack a declaration the shared sheet has,
  `defineTheme` must throw rather than return a `paletteCss` that leaks it.
  None of the four measured inputs did.

**Behavior change to document.** The shared sheet matches every token host. A
host that names a palette whose difference sheet has not loaded gets the
shared tokens without that palette's colors and density, instead of no tokens.
The rule to load a palette before naming it is unchanged.

### Recommendation {#shared-palette-sheet-recommendation}

**Ship, as the additive opt-in above.** For apps with several palettes it
roughly halves palette CSS transfer (gzip -43% for four palettes, -52% for
eight) and cuts minified palette CSS by about a third, and each on-demand
palette costs about 2.8 KB gzip instead of 5.9 KB. Apps with one palette are
unaffected because the full sheets stay. The costs are five new export paths,
a hash contract for `defineTheme` difference sheets with a check function and
CLI flag, and one more import for apps that opt in.

The largest remaining per-palette cost is the colors repeated in each light
and dark mode rule. Emitting those with `light-dark()` is a separate,
out-of-scope question; it would shrink both the shared and the difference
sheets, so it does not change this recommendation.

Declining is reasonable if the maintainer does not want a second palette
format to support. Apps that load palettes on demand already avoid most of the
cost.

### Decision requested {#shared-palette-sheet-decision}

**Resolved 2026-12-04.** The maintainer approved the recommended option for
each question below: ship as an additive opt-in. The alternatives stay listed
as the record of what was considered.

1. **Q1 - Ship.** Recommended: yes, additive and opt-in, with full sheets
   unchanged. Alternatives: decline; or make the existing palette exports
   difference sheets (breaking for every opt-in app, and no gain for one
   palette).
2. **Q2 - Layers.** Recommended: `ghostvue-theme.shared` and
   `ghostvue-theme.palette`, with the order statement at the top of
   `base.css`, the shared sheet, and every difference sheet.
3. **Q3 - Split rule.** Recommended: per property, against the built-in
   palettes. Alternative: per rule and property (not smaller gzipped).
4. **Q4 - `defineTheme` output and check.** Recommended: `paletteCss`,
   `--palette-only`, a shared-sheet content hash stamp, `sharedSheetHash`,
   `checkPaletteSheet`, and `--check`. Alternative: a package-version stamp
   (simpler, but every release forces regeneration).
5. **Q5 - Export paths.** Recommended: `palettes/shared.css` and
   `palettes/<name>.css`. Alternative: `shared.css` and `<name>.palette.css`.
6. **Q6 - Unloaded palettes.** Recommended: accept that a host naming an
   unloaded palette gets the shared tokens, and document it.

### Follow-up work if approved {#shared-palette-sheet-follow-up}

1. In `compile-tokens.js`, compute the shared sheet from the built-in palettes
   and render difference sheets, keeping full sheets byte-identical. Add the
   layer order statement to `base.css`. Cover the split rule, the stamp, and the
   throw for a missing shared declaration in `tests/integration/token-pipeline.test.ts`.
2. Add `paletteCss`, `sharedSheetHash`, `checkPaletteSheet`, and the CLI flags
   to `define-theme.js`, with tests for a matching stamp, a different stamp,
   and no stamp.
3. Add the exports, `typesVersions` if needed, and `pnpm size` budgets for the
   new sheets.
4. Add a Playwright check like the equivalence check above (a smaller matrix)
   comparing full and shared sheets in both load orders, and extend
   `pnpm consumer:packed` with a page that imports the shared sheet and several
   difference sheets and prints its size.
5. Document the multi-palette setup, on-demand loading, and the check in
   `docs/themes/default.md` and `docs/themes/define-theme.md`. Update this ADR.
   Add a Changeset (minor).

### Implementation notes {#shared-palette-sheet-implementation}

- `compile-tokens.js` splits the full sheets that `renderTokenCss` emits
  (`computeSharedPaletteSheet`, `renderPaletteDifferenceSheet`); the full
  sheets stay byte-identical. The built-in split gives the measured 140 shared
  properties (706 declarations in `default`).
- `define-theme.js` computes the shared sheet from the four built-in palettes
  when it loads, so the package build's `palettes/*.css`, `sharedSheetHash`,
  and every `paletteCss` come from one computation. The stamp is the first
  line of `paletteCss`:
  `/* ghostvue-shared-sheet: <16 hex digits> (@ghostvue/themes <version>) */`.
  Built-in difference sheets carry no stamp, since they ship with their shared
  sheet.
- The measurements above predate 0.9.0. Every sheet, full or difference, now
  declares a color that varies by mode once with both values instead of
  repeating it in each light and dark mode rule (see
  [theme and mode switching](../architecture/tokens.md#theme-and-mode-switching)).
  Computed token values did not change. Current sizes are in the
  [default theme guide](../themes/default.md#several-palettes).
- Production minifiers (Vite's, in `pnpm consumer:packed`) drop or shorten
  the order statement when a file's own blocks already establish the same
  order. The packed check therefore judges which sublayer is named first
  rather than the statement's text.
- `tests/e2e/shared-palette-sheet.spec.ts` is the smaller Chromium
  equivalence check, with negative controls for a missing shared sheet and a
  missing order statement.

## Amendment (approved): `print` input (2026-12-27) {#print-amendment}

> [!NOTE]
> **Approved by @zprue743 on 2026-12-27 for `0.10.0`**, as written in
> [PR #1327](https://github.com/zprue743/ghostvue/pull/1327). Design approval only. Implemented in
> [PR #1332](https://github.com/zprue743/ghostvue/pull/1332).

A page prints light when no mode is set, but an explicit `data-ghost-mode="dark"` is kept
in print. An app with a mode switch always sets the attribute, so its dark pages print
dark: light gray text on white paper, because browsers leave backgrounds out. The app has
to switch the mode before printing and back after it.

Decision: **`print?: 'mode' | 'light'`** for `defineTheme`, default `'mode'`. The CLI takes
`--print light`.

- **`'mode'`** is what themes do today. The generated CSS stays the same, byte for byte.
- **`'light'`** prints the light palette whatever mode is set, on the theme host, on an
  element around it, or on an element inside it. This includes colors from `overrides`.
- **How.** In `@media print` the two private switches that select the light or dark value
  of every color are set to light on the host and on `[data-ghost-mode]` elements in it,
  with `!important`. The order in which sheets load then does not matter, and
  `color-scheme` follows.
- **Nested themes.** A nested host without a mode follows. A nested host of another theme
  with its own explicit `dark` keeps it, unless that theme is generated with the option too.
- **Both outputs.** It works in `css` and in `paletteCss`.
- **What it cannot change.** CSS of the app that is written for
  `[data-ghost-mode='dark']`, such as a dark gradient, still applies in print. The guide says so.
- The screen, the keyboard and what a screen reader reads do not change.

**Not added.** The option for the built-in themes, which are ready-made sheets. An app that uses one
sets the mode in `beforeprint` and restores it in `afterprint`, which the guide shows. An attribute on the host would do it for
every sheet, but it is a second public switch that each sheet pays for. A `'dark'` value: nobody
asked for it.

**Size.** Measured on a prototype, with gzip: 43 bytes more in a full sheet and 146 in
`paletteCss`, only with `'light'`.

**Tests.** Browser tests in print of the computed colors with the mode on the host, around
it and inside it, with nested hosts of the same and another theme, in both load orders,
for both outputs, and with `overrides`. A snapshot that output without the option is the
same. An unknown value throws. The CLI option writes the same CSS as the input.

**Compatibility.** Minor Changeset for `@ghostvue/themes`. `docs/themes/default.md` and the
`defineTheme` guide get the option.

## Amendment (approved): `chartScaleHue` input (2026-12-28) {#chart-scale-hue-amendment}

> [!NOTE]
> **Approved for `0.10.0` on 2026-12-28** in
> [PR #1372](https://github.com/zprue743/ghostvue/pull/1372), on behalf of @zprue743, who approved the direction on
> 2026-12-27 and on 2026-12-28 asked for 0.10.0 contracts to go ahead without a separate approval. An independent
> review came first, and its findings were applied. Design approval only.
> **Implemented** in [PR #1385](https://github.com/zprue743/ghostvue/pull/1385).

The five heatmap shades, `chart.scale.0` to `chart.scale.4`, are one blue in every theme
([colors of the heatmap](/specs/heatmap#heatmap-colors)). A brand in warm colors has blue heatmaps, or overrides ten
custom properties in every dark-mode selector and checks the contrast by hand.

Decision: **`chartScaleHue?: ColorSeed`** for `defineTheme`, unset by default. The CLI takes
`--chart-scale-hue <hue|color>`.

- **Unset** is what themes do today. The generated CSS stays the same, byte for byte. The built-in themes don't set it.
- **A number** is an OKLCH hue in `[0, 360]`, as in `primary`. **A color** gives its hue and nothing else, so the shades
  are not that exact color. The guide says so. The hue is read from the color as written, before it is fitted to sRGB,
  which would move it.
- **The contrast steps are kept, not the OKLCH lightness.** Each shade gets the new hue, the chroma of the approved
  shade (less where sRGB has no such color), and the lightness at which its WCAG luminance equals that of the approved
  shade. Contrast depends on luminance alone, so every ratio stays as approved, apart from rounding to hex. With the
  OKLCH lightness kept instead, the shades of 167 of 360 whole hues in light mode and 117 in dark mode miss 4.5:1 or
  1.7:1, because colors of one OKLCH lightness differ in luminance.
- **The text colors stay** as they are, `ink: 'tinted'` included.
- **Checked like the rest.** The three [heatmap rules](/specs/heatmap#heatmap-colors) hold for every hue: text on its shade at
  4.5:1, neighbors at 1.7:1, and lightness in one direction. `defineTheme` checks the two contrast rules on each call and
  throws if one fails. A test over all whole hues covers all three.
- **What it rejects.** A number outside the range or something that is not a color throws, as for `primary`. So does a
  color with an OKLCH chroma below 0.02: it looks gray, and its hue is only rounding.
- **Both outputs, both entries.** It works in `css` and `paletteCss`, in Node and in the browser. Forced colors still
  replace the shades.

Measured with `culori` over the 360 whole hues. The first column has the approved blue:

| Requirement                              | Approved, light / dark | Any hue, light | Any hue, dark |
| ---------------------------------------- | ---------------------- | -------------- | ------------- |
| Text on its shade, at least 4.5:1        | 4.66 / 4.66            | 4.65 or more   | 4.60 or more  |
| Contrast between neighbors, at least 1.7 | 1.75 / 1.75            | 1.72 to 1.79   | 1.72 to 1.79  |
| Neighbors in the worst vision, dE00      | 11.4 / 12.5            | 9.2 or more    | 7.8 or more   |

The last row is a measurement and not a rule. Some hues are closer to each other than the blue ones, but
their order is carried by lightness, and a number or the readout always gives the value.

**Not added.** Series colors: they are also checked against each other and stay fixed. A gray scale
(`'none'`): nobody asked, and it would need its own look at the faintest shade beside a cell without data. Exact shades
through `overrides`: an app that has five approved shades sets the custom properties, as before. A second hue for
negative values: a heatmap [has no middle](/specs/heatmap).

**Size.** Measured on a prototype, with gzip: the browser entry grows from 37,932 to 38,149 bytes and `define` from 32,778 to
32,985, both within their limits. A full sheet stays the same size and `paletteCss` grows by about 130 bytes, only with
the option. A call takes about 2 ms longer.

**Tests.** All whole hues in both modes against the three rules. A snapshot that output without the option is the same. A
color and its hue as a number give the same CSS, also for an `oklch()` color outside sRGB. Gray, a number out of range and other types throw. `css` and
`paletteCss` give the same computed colors in a browser, in both modes and in forced colors. The CLI option writes the
same CSS as the input.

**Compatibility.** Minor Changeset for `@ghostvue/themes`. The `defineTheme` guide, the heatmap guide and the token
page get the option.

## Amendment (approved): every theme variable through `overrides` (2026-12-30) {#every-variable-amendment}

> [!NOTE]
> **Approved by @zprue743 on 2026-12-30 for `0.11.0`**, with both [questions](#every-variable-decision) answered as
> recommended, in [PR #1414](https://github.com/zprue743/ghostvue/pull/1414). Design approval only.
> **Implemented:** the values, chart series, glass and `failures`, in
> [PR #1421](https://github.com/zprue743/ghostvue/pull/1421), and [button fills](#every-variable-fills) in
> [PR #1425](https://github.com/zprue743/ghostvue/pull/1425).

### Evidence {#every-variable-evidence}

Counted at commit `32c72f14` by running `defineTheme` with every input. A theme declares 259 public variables.

- **83 of them no input changes**: type sizes, weights and line heights, easings and springs, hover and press
  strength, slider tracks, glass and grain, chart series colors. Two more, `radius.none` and
  `elevation.0.highlight`, draw nothing with every input.
- **No input sets a button color.** `primary` is a seed. In light mode `#f97316` becomes a `#b85000` button, because
  the generator looks for a shade that carries a white label.
- **An error is one text.** A theme editor can't tell which control caused it, or what would pass.

An app can set the variables in its own CSS. Those colors skip the contrast check, a color that differs by mode needs a rule
for every way a region can be light or dark, and the settings no longer describe the theme.

### Decision {#every-variable-proposal}

**`overrides` takes more tokens. There is no new input.** It already means "this exact value for this token", so
nobody has to learn which of two inputs a token belongs to. Colors take `{ light, dark }` as they do today. Everything
else takes one value for both modes.

```ts
const harbor = defineTheme({
  name: 'harbor',
  primary: '#f97316',
  overrides: {
    'action.primary.bg': { light: '#f97316', dark: '#f97316' },
    'type.size.md': '1rem',
    'motion.easing.standard': [0.2, 0, 0, 1],
    'motion.spring.snappy': { stiffness: 420, damping: 30 },
  },
})
```

```ts
/** Tokens that take an exact color for each mode. The 23 of today, and these. */
export type ThemeOverrideToken =
  // … as before
  | `action.${'primary' | 'neutral' | 'danger'}.${'bg' | 'fg'}`
  | `chart.series.${0 | 1 | 2 | 3}`
  | 'material.glass.bg'

export type ThemeEasing = readonly [
  x1: number,
  y1: number,
  x2: number,
  y2: number,
]

export interface ThemeSpring {
  stiffness: number
  damping: number
  /** Default `1`. */
  mass?: number
}

/** Tokens with one value for both modes. The table below lists all of them. */
export interface ThemeValueOverrides {
  'type.size.md'?: string
  'type.weight.bold'?: number
  'type.feature.default'?: Readonly<Record<string, number>>
  'motion.easing.standard'?: ThemeEasing
  'motion.spring.snappy'?: ThemeSpring
  // … one entry for each token
}

export type ThemeOverrides = Partial<
  Record<ThemeOverrideToken, ThemeColorOverride>
> &
  ThemeValueOverrides

export interface DefineThemeInput {
  // … as before
  overrides?: ThemeOverrides
}
```

**Without the new tokens the output stays byte-identical**, `css` and `paletteCss`, for the built-in themes and for every
generated one. The test "leaves output byte-identical when omitted or empty" in
`tests/integration/define-theme.test.ts` covers `overrides`. The build adds a comparison with stored hashes of 0.10.0's
output for the flagships and for themes that use each input.

### Values {#every-variable-values}

| Tokens                                                                                              | Count | Accepts                                                               |
| --------------------------------------------------------------------------------------------------- | ----: | --------------------------------------------------------------------- |
| `type.size.xs` to `.lg`, `type.size.xl` to `.3xl`                                                   |     7 | `0.625rem` to `2rem`, and `0.625rem` to `6rem`                        |
| `type.weight.*` (four), `action.label.weight`                                                       |     5 | 100 to 900                                                            |
| `type.letter.*` (three), `action.label.letter`                                                      |     4 | `-0.1em` to `0.25em`                                                  |
| `type.line.*` (three), `action.label.line`                                                          |     4 | 1 to 2                                                                |
| `type.feature.default`                                                                              |     1 | OpenType tags with whole numbers from 0 to 99: `{ kern: 1, ss01: 1 }` |
| `motion.easing.standard`, `.decelerate`, `.accelerate`, `motion.enter.easing`, `motion.exit.easing` |     5 | `[x1, y1, x2, y2]`, x from 0 to 1 and y from -1 to 2                  |
| `motion.spring.gentle`, `.snappy`, `.bouncy`, `interactive.leave.spring`                            |     4 | A spring that comes to rest within 2 seconds, stiffness up to 2000    |
| `motion.translate`                                                                                  |     1 | `0rem` to `2rem`                                                      |
| `motion.scale`, `motion.press.scale`                                                                |     2 | 0.9 to 1                                                              |
| `state.layer.hover`, `.press`, `.selected`, `.dragged`                                              |     4 | 0 to 0.16                                                             |
| `state.mix.soft`, `state.mix.border`                                                                |     2 | 0 to 0.12, and 0 to 1                                                 |
| `track.thickness.*`, `track.thumb.*` (three each)                                                   |     6 | `0.125rem` to `1.5rem`, and `0.5rem` to `1.5rem`                      |
| `material.glass.blur`, `material.glass.saturate`                                                    |     2 | `0rem` to `4rem`, and 0 to 3                                          |
| `material.glass.noise.opacity`, `material.grain.noise.opacity`                                      |     2 | 0 to 0.2                                                              |
| `action.disabled.opacity`, `action.spinner.opacity`                                                 |     2 | 0.3 to 1, and 0 to 1                                                  |
| `action.icon.size`, `action.spinner.size`                                                           |     2 | `0.75em` to `2em`                                                     |
| `action.spinner.width`, `border.hairline.width`                                                     |     2 | `1px` to `4px`, and `0.5px` to `4px`                                  |
| `focus.ring.width`, `focus.ring.offset`                                                             |     2 | `2px` to `6px`, and `0px` to `6px`                                    |
| `interactive.tilt.max`, `interactive.magnetic.distance`, `interactive.lens.size`                    |     3 | 0 to 15, `0px` to `16px`, and `1rem` to `20rem`                       |
| `space.inset.2xs`                                                                                   |     1 | `0rem` to `1rem`                                                      |

That is 61 values. With `chart.series.0` to `.3` and `material.glass.bg` they cover 66 of the 83. The six button tokens
come on top: today only seeds move them.

- **Checked by type, then rebuilt.** A length is one number and the unit shown. The sheet gets what was parsed, never the
  text that came in. `url()`, `var()`, `calc()`, `;`, braces, quotes and comments are refused, because settings can arrive in a
  shared link.
- **Font sizes are in `rem`,** so that they follow the text size a person sets in the browser. `type.size.xl` to `.3xl` grow with
  the window by default. An exact size does not.
- **What follows what.** `motion.enter.easing` follows `motion.easing.decelerate`, and `motion.exit.easing` follows
  `motion.easing.accelerate`, unless set. A spring sets its own duration too. No other token in the table moves another one.
- **Thumbs.** Each `track.thumb` is at least as large as the `track.thickness` of its size, counting defaults.
- **Limits come from the recipes.** A checked box shrinks five times as much as `motion.scale` says, so 0.8 would make it
  vanish. The box of a checkbox grows with `type.size.md` and would outgrow its press area at 2.1rem. No recipe
  reads `type.letter.wide`. It is there for an app's own CSS.
- **Hairlines.** `border.hairline.width` is 1px, and 0.5px on high-density screens. An exact width applies on both.
- **People's own settings win, as today.** Reduced motion still replaces `motion.translate`, both scales and the
  durations. Forced colors still replace colors, and touch still raises controls to 44px.
- **Hover and press strength.** 0.16 is the strongest layer the themes have today and 0.12 is their soft tint. At those limits the
  text of soft, outline and ghost buttons stays at 4.54:1 or more in the three flagships and 18 other generated themes. A tint
  of 0.14 already falls to 4.44:1. That is why the limits are there.

### Button fills {#every-variable-fills}

`action.<tone>.bg` sets the solid fill and `action.<tone>.fg` its label, for `primary`, `neutral` and `danger`. Each can
be set alone.

- **The fill is that color, flat.** Without the token a solid button blends between two shades.
- **The rest follows the fill.** Unless `fg` is set, the label is white or the theme's ink, and black where neither reaches
  4.5:1. One of the three always does. `bg.hover` and `bg.active` move away from the label, darker under a light one and lighter
  under a dark one. The edge of a filled area and the glow follow too. None of these is a setting of its own.
- **A label that is set is never changed.** Below 4.5:1 on the fill, or on its hover or active color, it throws.

**The tone is more than a fill.** The recipes also draw with `action.<tone>.bg` and `action.<tone>.border` where there is no fill
with a label: links, the text and edge of outline buttons, soft badges, sliders, progress, the ring of a radio, the box of an
unchecked checkbox and the bar beside a selected option. `#f97316` is 2.80:1 on white, so an exact fill alone would make
all of those hard to see. Therefore:

- **Behind a label:** wherever a recipe draws `action.<tone>.fg`, the color behind it is the exact fill, and so is the edge of that
  area. Solid buttons, badges and tags, checked boxes, switches, the selected day.
- **Everywhere else:** text, lines, rings, bars and the edges of unfilled controls use the exact fill only where it reaches 4.5:1 on
  `surface.bg` and on each raised surface up to `elevation.4.bg`, the one of dialogs. Otherwise they keep the generated color,
  `#b85000` in this example. ([Until 0.12.0](#raised-surfaces) only `elevation.3.bg` was checked, the surface of menus.)
- **Each mode decides for itself.** On the dark page `#f97316` is readable and used everywhere. `#3b82f6` reaches 5.11:1 on a
  dark page but 3.62:1 in a dark menu, so links stay `#69a2ff` there.

| `primary: '#f97316'`, light mode | Today                  | With the exact fill |
| -------------------------------- | ---------------------- | ------------------- |
| Solid button                     | `#b85000` to `#783200` | `#f97316`           |
| Its label                        | `#ffffff`, 5.02:1      | `#0f172a`, 6.37:1   |
| Links and outline button text    | `#b85000`, 5.02:1      | `#b85000`, 5.02:1   |

**How.** Such a theme declares a private property for each tone that differs, and the recipes read it with the public token as
fallback. Other themes don't declare it, so their sheets stay as they are, and an app that sets
`--ghost-action-primary-bg` in its own CSS still moves links and buttons together. The base styles reset the
property on every theme host, so a nested theme never gets the color of the one around it. Forced colors
reset it as well. In a theme that declares it, an app's own `--ghost-action-primary-bg` moves only the areas with a
label. The guide says so, and shows the way to move everything in one region: a second generated theme on it.
Links have no separate hover color in such a theme, because the private property has one value for each mode. The underline still
shows the hover. The guide says that too.

### Contrast {#every-variable-contrast}

`defineTheme` checks each new color that it can judge, and throws as for today's overrides:

- **Labels**: 4.5:1 on the fill and on its hover and active colors.
- **Chart series**: 3:1 on `surface.bg` and `surface.muted.bg`, for the ones that are set. The recipes write chart text in the text
  color, so 3:1 is enough. An app that writes text in a series color needs 4.5:1 and checks that itself. The built-in four also keep 3:1
  between neighbors. That is not asked of a brand's colors, because few palettes have it and every series has a marker,
  dash or pattern as well. The guide recommends it.
- **Glass**: body text at 4.5:1 on `material.glass.bg` painted over `surface.bg`. What an app puts behind the glass can't be checked.
  The color may be translucent.

Still not checked, as today: solid buttons while hovered or pressed, where a layer of the label's color lies on the fill.

### Failures as data {#every-variable-failures}

`DefineThemeError` gets `failures`, next to its text:

```ts
export type DefineThemeFailure =
  | {
      kind: 'value'
      /** The input that is wrong, such as `roundness`, `status` or `overrides`. */
      input: string
      /** The entry in it: `info`, or a token such as `type.size.md`. */
      key?: string
      /** For a color with `light` and `dark`. Each wrong one is a failure. */
      mode?: 'light' | 'dark'
      message: string
    }
  | {
      kind: 'contrast'
      token: string
      /** The token behind it, or next to it. */
      against: string
      mode: 'light' | 'dark'
      /** The two colors that were compared, as hex. */
      color: string
      background: string
      /** Contrast ratios. `measured` is not rounded. */
      measured: number
      needed: number
      message: string
    }

export class DefineThemeError extends Error {
  name: 'DefineThemeError'
  readonly failures: readonly DefineThemeFailure[]
}
```

- **All at once.** Every wrong value is reported, not only the first. Contrast is measured once all values are valid, so one error has
  failures of one kind.
- **Rules between two tokens** name the one that the input sets. When it sets both, each gets a failure.
- **Each pair of colors once.** Several surfaces often share one color. The failure then names the token that the input sets, when
  one of them is, and a `surface.*` token otherwise.
- **What would pass** is in `needed`, or in the message of a value: "must be a length from 0.625rem to 6rem".
- **The cause can be on either side.** With a dark `surface.bg` the failure names `border.focus` against `surface.bg`. An
  editor marks the one of the two that the person has set, or both.
- **`message` stays text for people.** With one failure it reads as today or adds the measured ratio. With several it joins them. Its wording is
  not part of the contract.
- `checkPaletteSheet` throws the same class with an empty list.

### Every public variable {#every-variable-list}

| How it is set                   | Variables | Which                                                                                                      |
| ------------------------------- | --------: | ---------------------------------------------------------------------------------------------------------- |
| Exactly, today                  |        29 | The 23 override tokens and the focus ring, the three font families, `roundness.amount`, `motion.intensity` |
| Exactly, with this amendment    |        72 | The 61 values, six button colors, four chart series, `material.glass.bg`                                   |
| Together, through another input |       139 | See below                                                                                                  |
| Protected                       |        19 | See below                                                                                                  |
| **All**                         |   **259** |                                                                                                            |

**Together, through another input.** These belong to a set that has to fit, so the set has one setting:

- Seeds (`primary`, `neutralTint`, `status`, `ink`): the other `action.*` colors, `status.*`, the text and border colors of the status tones,
  the borders of raised surfaces, the other `material.*` colors, `elevation.0.bg`, `focus.ring.contrast`, `scrim`.
- `density`: `control.size.*`, `space.gap.*`, `space.stack.*`, `space.inset.xs` to `.lg`, `action.gap`. Each has three values, one for each density.
- `roundness`: `radius.sm` to `.pill` and `action.radius`. `motionIntensity`: every duration and `motion.stagger`.
- `elevation`: shadows and highlights of levels 1 to 5, `action.shadow`, `action.highlight`. `gradient`: `gradient.*`. `interactivity`:
  size and strength of the glow, whose color on each button tone (`action.*.spotlight`) is picked to stay visible on the fill.
  `chartScaleHue`: `chart.scale.0` to `.4`.

**Protected.** `defineTheme` refuses these tokens by name:

| Variables                                                                                                 | Count | Why                                                                       |
| --------------------------------------------------------------------------------------------------------- | ----: | ------------------------------------------------------------------------- |
| `control.touch.min`                                                                                       |     1 | The 44px touch minimum                                                    |
| `track.target`                                                                                            |     1 | 24px, the smallest target WCAG 2.2 allows (2.5.8)                         |
| `chart.scale.0.text` to `.4.text`                                                                         |     5 | The shades keep their contrast in every hue, so these always read on them |
| `action.label.size`                                                                                       |     1 | No recipe reads it. The text of buttons and fields follows `density`      |
| `material.glass.noise`, `material.grain.noise`                                                            |     2 | Images. Setting one needs `url()`                                         |
| `type.numeric.tabular`, `type.numeric.proportional`, `type.feature.tabular`                               |     3 | The name is the value                                                     |
| `space.inset.scrollbar`                                                                                   |     1 | Room for the platform's scrollbar, which no theme changes                 |
| `radius.none`, `elevation.0.shadow`, `elevation.0.border`, `elevation.0.highlight`, `action.shadow.press` |     5 | They mean "none"                                                          |

An app can still set any of them in its own CSS.

### Cost {#every-variable-cost}

Measured on a prototype, with gzip as `pnpm size` measures it. It has everything above except the edges of unfilled controls,
which add a few lines to the recipes:

| File                              |    Today | Prototype | Limit today | Proposed limit |
| --------------------------------- | -------: | --------: | ----------: | -------------: |
| `@ghostvue/themes/define`         | 33,006 B |  35,262 B |    33,200 B |       35,900 B |
| `@ghostvue/themes/define/browser` | 38,161 B |  40,396 B |    39,700 B |       41,100 B |
| All recipes in one sheet          | 53,852 B |  54,106 B |             |                |

Only the last row reaches people who don't generate themes in the browser. It is a comparison of the unsorted source sheets, so
the limits of `default.css` and the recipes are set from the built files, and may rise by at most 400 B for `default.css`. A
sheet with an exact orange button grows by about 90 B, and its `paletteCss` by about 100 B. A `defineTheme` call takes as long as before, 22 ms at the median.

### Review {#every-variable-review}

A reviewer who did not write the text traced a brand's build script, a theme editor, an app with its own CSS overrides and
existing TypeScript code through it, with the prototype. The eight findings are settled above. The largest were the edges of unselected
radios and checkboxes, links in dark menus, and failures without a mode.

### Alternatives considered {#every-variable-alternatives}

- **A second input for these tokens.** The first sketch. A brand would then set its page color in one input and its button in another, with the
  same shape and the same checks, for no reason that it can see.
- **Free CSS text for each token.** Small to build, but any value can close the rule or load a file, and nothing can be checked.
- **Letting a theme editor write the extra CSS.** See the evidence: no contrast check, many rules, and a build script can't
  reproduce the theme.
- **Exact control sizes, spacing, radii, durations and shadows.** They exist per density, level or scale. An exact value would have to say
  what happens in the other steps. Nobody has asked for it yet.
- **Exact heatmap shades.** Unchanged from the [`chartScaleHue` amendment](#chart-scale-hue-amendment).
- **Exact `success`, `warning` and `info` fills.** No recipe draws them. Their status seeds move them.
- **Exporting the accepted ranges.** A theme editor outside this repository would want them. Wait for one.

### Tests {#every-variable-tests}

| What                                                                                                                                                                                                                                                       | Where                          |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| Output without the new tokens equals the stored hashes, for flagships and each existing input. `paletteCss` is compared without its stamp, which names the version                                                                                         | `define-theme.test.ts`         |
| Every public variable is in exactly one row of the list above. A new token fails the test until it is placed                                                                                                                                               | `define-theme.test.ts`         |
| Each value token at both limits, just outside them, and with a wrong type or unit                                                                                                                                                                          | `define-theme.test.ts`         |
| `url()`, `var()`, `;`, `}`, `*/`, `</style>`, quotes and newlines, in every value token, throw and name the token                                                                                                                                          | `define-theme.test.ts`         |
| Fills over a grid of sRGB colors: the exact color, a label at 4.5:1 or more on fill, hover and active                                                                                                                                                      | `define-theme.test.ts`         |
| `failures` for several wrong values, for each contrast rule, and for `checkPaletteSheet`                                                                                                                                                                   | `define-theme.test.ts`         |
| Node and browser give the same result and the same `failures`                                                                                                                                                                                              | `define-theme-browser.spec.ts` |
| Every recipe that draws `action.<tone>.fg` draws it on `action.<tone>.bg`, solid tags, badges, alerts and toasts included                                                                                                                                  | a check of the recipe files    |
| Computed colors with a bright fill in `css` and `paletteCss`: solid button and tag, outline text and edge, link on the page and in a dark menu, slider, unselected radio, unchecked checkbox, nested mode, nested theme in both load orders, forced colors | a browser test, three browsers |
| With no exact fill, an app's `--ghost-action-primary-bg` on a wrapper still moves links and buttons                                                                                                                                                        | the same browser test          |
| `--overrides <file.json>` of the script writes the same CSS                                                                                                                                                                                                | `define-theme.test.ts`         |

### Compatibility {#every-variable-compatibility}

Minor Changeset for `@ghostvue/themes`. No export is removed. `ThemeOverrideToken` gets more members, as it did for
[`control.border`](#control-border), so an exhaustive `Record<ThemeOverrideToken, …>` in an app needs the new ones. The
visual baselines must not change. Of what a keyboard or screen reader meets, nothing changes. `define-theme.md`,
`tokens.md` and the notes in this file that call button fills and chart series fixed are updated with the build.

### Decision requested {#every-variable-decision}

**Resolved 2026-12-30.** @zprue743 approved both as recommended.

1. **Q1: the tokens and `failures`.** Recommended: yes, as written: 72 more exact variables through `overrides`, 19 protected,
   and a list of failures on the error.
2. **Q2: bright button colors.** Recommended: yes, as in [Button fills](#every-variable-fills). It changes about 35 recipe files
   without changing how they look today. The alternative is to refuse a fill below 4.5:1 on the page. That needs no
   recipe change, but in light mode it allows only colors that `primary` keeps already, so an orange or yellow brand gets no
   button in its color.
