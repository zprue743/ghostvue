# ADR 0008: Brand-input theme generator and flagship themes

Identifiers updated for the GhostVue rebrand (ADR 0010).

- Status: accepted
- Date: 2026-11-11
- Decision owners: Zac Pruett, repository maintainers
- Relates to: [ADR 0007](./0007-token-pipeline.md) (pipeline, `data-ghost-*`,
  CSS names); GHO-68 / GHO-61f

Accepted 2026-11-11 with the answers in [Decision record](#decision-record-zac-2026-11-11).

> **Proposed amendment (not approved):** browser theme generation and a
> theme-aware `startThemeTransition` are measured and drafted in
> [Amendment (proposed): browser generation and theme transitions](#browser-generation-amendment).
> They await a maintainer decision. Until then the accepted text below stays
> authoritative.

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

## Amendment (proposed): browser generation and theme transitions (2026-12-03) {#browser-generation-amendment}

> [!IMPORTANT]
> **Proposed. Not approved.** This amendment records measurements and a
> recommendation for two accepted decisions: `defineTheme` being Node-only
> (decision 1, section 6) and `startThemeTransition` covering only
> `data-ghost-mode` (section 3). It needs a maintainer
> [decision](#browser-generation-decision) before any implementation. Until
> then the sections above stay authoritative. This revision changes no code.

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

### Decision requested {#browser-generation-decision}

Recommended options first.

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
   the system preference.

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
