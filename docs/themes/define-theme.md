# Flagship themes and defineTheme

A flagship is a complete, ready-made theme that ships with `@ghostvue/themes`.
Each one restyles every themed component through tokens alone: color, corner
roundness, density, motion, elevation, and gradients. Your markup stays the
same. GhostVue has four built-in themes: the hand-authored `default` and the
`calm`, `vibrant`, and `mono` flagships. Pick one with `data-ghost-theme`, or
generate your own with `defineTheme`.

## Compare the flagships

The same small screen under each built-in theme, in light and dark:

<FlagshipComparison />

| `data-ghost-theme` | Intent              | Knobs                                                                                                             |
| ------------------ | ------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `calm`             | Refined enterprise  | hue 215, compact, roundness 0.5, motion 0.6, elevation subtle, gradient none, interactivity subtle                |
| `vibrant`          | Striking expressive | hue 292, comfortable, roundness 1, motion 1, elevation dramatic, gradient aurora, interactivity expressive        |
| `mono`             | Crisp monochrome    | `#171717`, `neutralTint: 'none'`, roundness 0, motion 0.45, elevation subtle, gradient none, interactivity subtle |

`mono` keeps default **status** hues so danger and success stay
distinguishable. These files are package exports:

- `@ghostvue/themes/calm.css`
- `@ghostvue/themes/vibrant.css`
- `@ghostvue/themes/mono.css`

For apps that load several palettes, each built-in theme also ships as a
difference sheet, `@ghostvue/themes/palettes/<name>.css` (`default`, `calm`,
`vibrant`, or `mono`), next to `@ghostvue/themes/palettes/shared.css`. See
[several palettes](./default.md#several-palettes).

`default` remains the published baseline for applications; see
[the default theme](./default.md). The docs boot into `default` on first paint
and ship a switcher for `default` \| `calm` \| `vibrant` \| `mono`. A blocking
inline script restores a persisted choice from `localStorage` before paint.

## Apply and nest

Import recipes plus every theme the page might show, then set
`data-ghost-theme` on the host **before first paint**:

```ts
import '@ghostvue/themes/default.css'
import '@ghostvue/themes/calm.css'
import '@ghostvue/themes/vibrant.css'
import '@ghostvue/themes/mono.css'
```

```html
<main class="ghost-theme" data-ghost-theme="calm">…</main>
```

`.ghost-theme` without `data-ghost-theme` is `default`. Named sheets match
`:where([data-ghost-theme='name'])`. `.ghost-themed-scope` is a recipe scope
only (`display: contents`); it is not a token host, so a themed wrapper
inside a nested flagship inherits that flagship. `data-ghost-mode` and
`data-ghost-density` stay orthogonal. Unset mode still follows
`prefers-color-scheme`. A theme's `density` default applies only under that
`data-ghost-theme`.

To let people switch, set the attribute or use `startThemeTransition`. See
[switching themes](./switching.md).

To avoid shipping every palette up front, keep the first-paint palette in the
initial CSS and `import()` the others, including sheets that `defineTheme`
wrote, when the user selects them. See
[load palettes on demand](./default.md#load-palettes-on-demand).

## Generate a theme

`defineTheme` turns a small brand input into a complete token sheet scoped to
`data-ghost-theme`. Run it in Node at build time for a theme you ship; to let
people try colors in a running app, see
[preview a theme in the browser](#browser-preview). Put the call in a script,
and run it with `node theme.mjs` whenever the inputs change:

```ts
// theme.mjs
import { writeFileSync } from 'node:fs'
import { defineTheme } from '@ghostvue/themes/define'

const acme = defineTheme({ name: 'acme', primary: '#0f766e', roundness: 0.5 })
writeFileSync('src/acme.css', acme.css)
```

Then import the sheet where you would import a flagship's, and name it on the
theme host:

```ts
// main.ts
import './acme.css'
```

```html
<!-- index.html -->
<html lang="en" class="ghost-theme" data-ghost-theme="acme"></html>
```

This is the sheet that call produces, rendered on the same screen as the
flagships above. The docs build runs the call itself, so the preview always
matches the current generator.

<DefineThemeResult />

`defineTheme` also returns `paletteCss`, the same palette as a difference
sheet for the [shared palette sheet](./default.md#several-palettes). Write it
instead of `css` when the app loads several palettes with
`@ghostvue/themes/palettes/shared.css`:

```ts
writeFileSync('src/acme.palette.css', acme.paletteCss)
```

`primary` is an OKLCH hue in `[0, 360]` or an absolute CSS color. Hue-only
inputs keep the library's role lightness and chroma. Color strings become
the light seed and donate hue/chroma to the independently-tuned dark
template lightness. Defaults: `neutralTint` from the primary hue at library
neutral chroma; status seeds from `default`; `roundness = 1`;
`density = 'comfortable'`; `motionIntensity = 1`; `elevation = 'standard'`;
`gradient = 'subtle'`; `interactivity = 'subtle'`; `ink = 'fixed'`;
`print = 'mode'`; `chartScaleHue` unset (blue); `overrides` unset; `fontFamily` unset (the
system UI sans stack); `monoFamily` unset (the system monospace stack).

Invalid names, hues, colors, enums, ranges, overrides, or font family lists **throw**. After the generator
walks `*.fg` / on-color steps (and action fills so white or ink labels can
meet AA), it throws if any `evaluateContrast` pair still fails WCAG 2 AA.

## Preview a theme in the browser {#browser-preview}

`@ghostvue/themes/define/browser` exports the same `defineTheme` for theme
editors and color pickers. The same input gives the same `css`, `paletteCss`,
`tokens` and `manifest` as in Node, and a rejected input throws the same
`DefineThemeError`:

```ts
const style = document.createElement('style')
document.head.append(style)

export async function previewTheme(primary: string) {
  const { defineTheme, DefineThemeError } =
    await import('@ghostvue/themes/define/browser')
  try {
    style.textContent = defineTheme({ name: 'preview', primary }).css
    return null
  } catch (error) {
    if (error instanceof DefineThemeError) return error.message
    throw error
  }
}
```

Name the generated theme on the element that shows it:
`data-ghost-theme="preview"`.

- **Load it on demand.** The entry adds about 38 kB (gzip) to an app that imports
  it and nothing to one that does not. With `import()`, as above, people download
  it when they open the editor.
- **Wait for a pause.** Loading the entry takes about 150 ms of setup and each call
  about 15 ms on a fast computer, and longer on a phone. Call it when a value
  settles rather than on every `input` event.
- **Ship generated CSS.** A theme that is generated after the page loads appears
  after the first paint. Once a theme is chosen, save its `css`, for example as a
  file or on your server, and load it as a stylesheet like any other theme.

`checkPaletteSheet`, `sharedSheetHash` and the flagship inputs are for build
scripts, so only `@ghostvue/themes/define` exports them.

## Use exact brand colors

Seeds derive a palette. When a brand has an approved one, with its own page,
panel, line and text colors in light and dark, pass those as `overrides` and let
the seeds fill in the rest:

```ts
const panel = { light: '#fffaf0', dark: '#211a11' }

const harbor = defineTheme({
  name: 'harbor',
  primary: '#8a5a00',
  neutralTint: '#7a6a4f',
  ink: 'tinted',
  status: { info: '#5b6b3a' },
  overrides: {
    'surface.bg': { light: '#f7f1e6', dark: '#17120b' },
    'surface.subtle.bg': { light: '#f1e8d8', dark: '#1d160e' },
    'surface.muted.bg': { light: '#eadfca', dark: '#2c2318' },
    'elevation.1.bg': panel,
    'elevation.2.bg': panel,
    'elevation.3.bg': panel,
    'elevation.4.bg': panel,
    'elevation.5.bg': panel,
    'surface.fg': { light: '#2b2013', dark: '#f3e9d8' },
    'text.muted': { light: '#6a5a43', dark: '#bfae92' },
    'text.subtle': { light: '#75654c', dark: '#a89878' },
    'border.default': { light: '#ddd0b8', dark: '#3d3222' },
    'border.hairline': {
      light: 'rgb(43 32 19 / 0.16)',
      dark: 'rgb(243 233 216 / 0.16)',
    },
  },
})
```

The generated sheet covers every way a region can be light or dark, so you do
not need the mode selectors that a hand-written override does.

### Text and focus colors that follow the tint {#ink}

`neutralTint` moves muted text, borders and dark surfaces, but body text, the
focus color and inverse surfaces keep the library's slate ink. `ink: 'tinted'`
moves those onto the neutral hue too, at the same lightness. With
`neutralTint: 'none'` they lose their hue. Use it on its own when the brand has no
exact text color, or with `overrides` so the tokens you leave out still match.
The default, `ink: 'fixed'`, generates the same CSS as before.

### Print light, whatever the mode {#print}

A page [prints light](./default.md#print) when no `data-ghost-mode` is set, but
an explicit `dark` is kept. An app with a mode switch always sets the
attribute, so its dark pages would print light text on white paper.
`print: 'light'` prints the light palette, `overrides` included, wherever the
mode is set: on the theme host, around it or inside it.

```ts
const acme = defineTheme({ name: 'acme', primary: 200, print: 'light' })
```

The script takes `--print light`. The default, `print: 'mode'`, generates the
same CSS as before.

- A nested host of another theme that sets `data-ghost-mode="dark"` itself
  keeps it, unless that theme is made with the option too.
- CSS of your own that is written for `[data-ghost-mode='dark']`, such as a
  dark gradient, still applies in print.

### Heatmap shades in your hue {#chart-scale-hue}

The five [heatmap shades](../architecture/tokens.md#heatmap-shades) are the same blue
in every theme. `chartScaleHue` moves them to another hue, given as a number or as a
color:

```ts
const harbor = defineTheme({
  name: 'harbor',
  primary: '#8a5a00',
  chartScaleHue: '#8a5a00',
})
```

A color gives its hue and nothing else, so the shades are not that exact color. They
keep the contrast of the blue ones: the text in a cell stays readable and neighboring
levels can be told apart in every hue. A nearly gray color has no hue to take and
throws. The script takes `--chart-scale-hue 75` or `--chart-scale-hue '#8a5a00'`.

Series colors stay as they are. To use five exact shades, set the `--ghost-chart-scale-*`
properties in your own CSS and check their contrast yourself.

### Tokens you can override {#override-tokens}

| Token                                      | Colors                                                                                             |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| `surface.bg`                               | The page. In light mode, raised surfaces too unless you set them                                   |
| `surface.fg`                               | Text on surfaces. `text.default` follows it unless you set that too                                |
| `surface.subtle.bg`, `surface.muted.bg`    | Quiet fills, such as table headers, hovered items and code blocks. They do not follow `surface.bg` |
| `surface.inverse.bg`, `surface.inverse.fg` | Inverse areas. `text.inverse` follows `surface.inverse.fg`                                         |
| `elevation.1.bg` to `elevation.5.bg`       | Raised surfaces: cards, menus, popovers and dialogs                                                |
| `text.default`, `text.muted`               | Body and secondary text                                                                            |
| `text.subtle`, `text.inverse`              | Tertiary text, and text on inverse areas                                                           |
| `text.primary`                             | Text in the brand color                                                                            |
| `border.default`, `border.muted`           | Standard and quiet lines                                                                           |
| `border.strong`, `border.hairline`         | Emphasized lines, and the thin line around cards, menus and other panels                           |
| `border.primary`                           | Lines in the brand color                                                                           |
| `border.focus`                             | The focus color. It also sets the focus ring, `focus.ring.color`                                   |
| `control.border`                           | The resting border of text fields and select triggers. It does not follow `border.default`         |

- **Both modes.** Every entry needs `light` and `dark`. An unknown token, or an
  entry with one mode, throws a `DefineThemeError` that names the token.
- **Exact colors.** Values are absolute CSS colors, written to the sheet as hex.
  A color outside sRGB throws, because hex would change it. Colors must be opaque,
  except on `control.border` and on borders other than `border.focus`.
- **Contrast.** Overrides are applied before the contrast check. A generated text
  color that no longer reads on an overridden surface is replaced with one that
  does, which can be the darkest or lightest candidate, so set `text.muted` and
  `text.subtle` yourself to keep a hierarchy. Your own colors are never
  replaced: if one falls below 4.5:1 on a surface it is checked against,
  `defineTheme` throws and names the pair. `border.focus` needs 3:1 on
  `surface.bg`. Other borders are not checked, as with generated themes.
- **Form control borders.** The generated `control.border` is at least 3:1 on
  `surface.bg`, also on one that you set. If you set `control.border` yourself,
  it is used as written, so a theme can choose a quieter edge on purpose.
- **Chart colors.** The four [chart series colors](../architecture/tokens.md#chart-colors)
  are the same in every theme, so `defineTheme` does not check them on a
  `surface.bg` or `surface.muted.bg` that you set. Check them yourself: 3:1 is
  enough for lines and bars, and a label in a series' color needs 4.5:1. On this
  example's light page, series 1 and 3 reach 4.1:1. To use your own, set
  `--ghost-chart-series-0` to `--ghost-chart-series-3` in both modes. The five
  [heatmap shades](../architecture/tokens.md#heatmap-shades) and their text colors are
  the same in every theme too.
- **Status colors.** They take seeds, not overrides. `info` stays sky blue until you
  set `status.info`, as the example does; `success`, `warning` and `danger`
  work the same way.

Component tokens, such as control sizes and button fills, cannot be overridden
here.

## Check generated palette sheets

A difference sheet leaves out the declarations that the shared palette sheet
makes, so it is correct only next to the shared sheet it was computed
against. If a later release moves a token out of the shared sheet, an old
difference sheet quietly loses that token; nothing fails in the browser. A
full sheet (`css`) has no such dependency.

`paletteCss` therefore starts with a stamp naming the shared sheet it needs:

```css
/* ghostvue-shared-sheet: a8c50bc14beb4e5d (@ghostvue/themes 0.5.0) */
```

The hash is the first 16 hex digits of the SHA-256 of
`@ghostvue/themes/palettes/shared.css`. It changes only when the shared sheet
changes, so a release that leaves it alone needs no regeneration. The version
is there for people reading the file.

Apps that generate sheets during their build are always in step. Apps that
check generated sheets in should verify them in CI with a script like this one,
which exits non-zero when a sheet does not match:

```ts
// check-themes.mjs
import { readFileSync } from 'node:fs'
import { checkPaletteSheet, sharedSheetHash } from '@ghostvue/themes/define'

// Throws DefineThemeError, naming both hashes, when the stamp is missing or
// names another shared sheet.
checkPaletteSheet(readFileSync('src/acme.palette.css', 'utf8'))
console.log(sharedSheetHash) // the hash this installed version ships
```

On a mismatch, regenerate the sheet with `defineTheme` from the installed
version.

If a palette's full sheet lacks a declaration that the shared sheet makes,
`defineTheme` throws rather than return a `paletteCss` that would inherit the
shared value there.

## Set the typeface

`fontFamily` gives the theme its own typeface. It takes a CSS `font-family`
list and sets both family tokens that themed components read, under
`[data-ghost-theme='name']` only:

```ts
const ledger = defineTheme({
  name: 'ledger',
  primary: '#0f766e',
  fontFamily: '"JetBrains Mono", ui-monospace, monospace',
})
```

| Token                         | Read by                                                       |
| ----------------------------- | ------------------------------------------------------------- |
| `--ghost-type-family-sans`    | Body text, inputs, menus, dialogs, and other component text   |
| `--ghost-action-label-family` | Action labels: buttons, badges, checkboxes, and similar parts |

`fontFamily` does not set `--ghost-type-family-mono`, the code face. A theme
that changes its text face rarely wants to change its code face; use
[`monoFamily`](#set-the-code-face) for that.

Each entry is a quoted family name (`"JetBrains Mono"`, `"Foo, Inc."`) or
plain identifiers (`ui-monospace`, `Helvetica Neue`). Commas inside quotes stay
part of the name. Quote a name whose words start with a digit, such as
`"3270 Mono"`; unquoted, it throws. The generator writes the list verbatim
into the stylesheet, so `;`, `{`, `}`, `<`, `>`, backslashes, parentheses,
newlines, unbalanced quotes, empty entries, and CSS-wide keywords such as
`inherit` throw. `fontFamily` does not load or bundle the font: load it with
`@font-face` or your font provider, and end the list with a generic family as
a fallback. Leaving `fontFamily` out generates the same CSS as before.

To change the typeface without `defineTheme`, override **both** tokens by
hand. Setting only `--ghost-type-family-sans` leaves buttons, badges, and
checkboxes on the system stack. Put the override on the palette host, usually
`:root`, so dialogs, menus, and other content that teleports to `<body>` picks
it up too (see
[token overrides and the palette host](./default.md#token-overrides-and-the-palette-host)):

```css
:root {
  --ghost-type-family-sans: 'JetBrains Mono', ui-monospace, monospace;
  --ghost-action-label-family: 'JetBrains Mono', ui-monospace, monospace;
}
```

## Set the code face

`monoFamily` sets the code face on its own. It takes a CSS `font-family` list
and sets only `--ghost-type-family-mono`, under `[data-ghost-theme='name']`.
That token is read by [prose](./prose.md) inline code, bare `pre`, and `kbd`,
and by [`GhostCodeBlock`](../components/code-block.md). It does not touch the
text faces, so it combines with `fontFamily` or stands alone:

```ts
const ledger = defineTheme({
  name: 'ledger',
  primary: '#0f766e',
  monoFamily: '"JetBrains Mono", ui-monospace, monospace',
})
```

`monoFamily` follows the same rules as `fontFamily`: the same entry syntax,
the same rejected characters and keywords, and no font loading. End the list
with `monospace` as a fallback. Leaving `monoFamily` out generates the same CSS
as before, with the system monospace stack.

`monoFamily` and the token it sets are unrelated to the `mono` flagship theme
(`@ghostvue/themes/mono.css`), which is a monochrome palette, not a monospace
typeface.

To change the code face without `defineTheme`, override
`--ghost-type-family-mono` by hand on the palette host:

```css
:root {
  --ghost-type-family-mono: 'JetBrains Mono', ui-monospace, monospace;
}
```

## Gradient hues

The `gradient` option picks how the decorative gradients behind the
[`data-gradient` recipes](./elevation.md) (`accent`, `aurora`, and `border`)
are built. They do not
stay in the primary hue. By design, `subtle` and `aurora` sweep from the
primary into the theme's **status** hues:

| `gradient` | `--ghost-gradient-accent` | `--ghost-gradient-aurora` wells |
| ---------- | ------------------------- | ------------------------------- |
| `subtle`   | primary → info            | primary, info, success          |
| `aurora`   | primary → info → danger   | primary, info, danger, primary  |
| `none`     | solid primary             | plain surface, no wells         |

`--ghost-gradient-border` copies the accent gradient. The status hues come
from `status`, or from `default` when you leave it out, so with a warm primary
such as `#c2410c` the accent gradient still runs into the default sky blue
info hue, and with `aurora` it ends on red. Setting `status.info` or `status.danger` moves
those stops, and also the info and danger badges and alerts and the danger buttons. The
action gradients (`--ghost-gradient-action-*`) are not affected: they stay in
one hue so their labels keep AA contrast.

For an on-brand sweep, keep the flavor and override the decorative gradient
variables on the theme host. The generated sheet writes resolved colors, so
`--ghost-gradient-border` does not follow an accent override; set it too:

```css
[data-ghost-theme='acme'] {
  --ghost-gradient-accent: linear-gradient(135deg in oklch, #c2410c, #f59e0b);
  --ghost-gradient-border: var(--ghost-gradient-accent);
  --ghost-gradient-aurora:
    radial-gradient(in oklch at 14% 18%, #fed7aa 0%, transparent 52%),
    radial-gradient(in oklch at 86% 12%, #fde68a 0%, transparent 48%);
}
```

Generated sheets sit in the `ghostvue-theme` cascade layer (`paletteCss` in
its `ghostvue-theme.palette` sublayer), so an unlayered rule like this wins
without extra specificity. It applies in light and dark
mode alike. For separate dark stops, give the dark values their own rules and
cover every way a region can be dark: following a dark system preference, or
`data-ghost-mode="dark"` on the theme host, on an ancestor of it, or on a
subtree inside it. A forced-light region inside a dark one needs the light
values again. A subtree with its own `data-ghost-mode` gets the generated
values back, so each rule sets all three variables:

```css
[data-ghost-theme='acme'] {
  --ghost-gradient-accent: linear-gradient(135deg in oklch, #c2410c, #f59e0b);
  --ghost-gradient-border: var(--ghost-gradient-accent);
  --ghost-gradient-aurora:
    radial-gradient(in oklch at 14% 18%, #fed7aa 0%, transparent 52%),
    radial-gradient(in oklch at 86% 12%, #fde68a 0%, transparent 48%);
}

@media (prefers-color-scheme: dark) {
  [data-ghost-theme='acme'] {
    --ghost-gradient-accent: linear-gradient(135deg in oklch, #fb923c, #fde047);
    --ghost-gradient-border: var(--ghost-gradient-accent);
    --ghost-gradient-aurora:
      radial-gradient(in oklch at 14% 18%, #7c2d12 0%, transparent 52%),
      radial-gradient(in oklch at 86% 12%, #713f12 0%, transparent 48%);
  }
}

[data-ghost-theme='acme'][data-ghost-mode='dark'],
[data-ghost-mode='dark'] [data-ghost-theme='acme']:not([data-ghost-mode]) {
  --ghost-gradient-accent: linear-gradient(135deg in oklch, #fb923c, #fde047);
  --ghost-gradient-border: var(--ghost-gradient-accent);
  --ghost-gradient-aurora:
    radial-gradient(in oklch at 14% 18%, #7c2d12 0%, transparent 52%),
    radial-gradient(in oklch at 86% 12%, #713f12 0%, transparent 48%);
}

@scope ([data-ghost-theme='acme']) to ([data-ghost-theme]) {
  [data-ghost-mode='dark'] {
    --ghost-gradient-accent: linear-gradient(135deg in oklch, #fb923c, #fde047);
    --ghost-gradient-border: var(--ghost-gradient-accent);
    --ghost-gradient-aurora:
      radial-gradient(in oklch at 14% 18%, #7c2d12 0%, transparent 52%),
      radial-gradient(in oklch at 86% 12%, #713f12 0%, transparent 48%);
  }
}

[data-ghost-theme='acme'][data-ghost-mode='light'],
[data-ghost-mode='light'] [data-ghost-theme='acme']:not([data-ghost-mode]) {
  --ghost-gradient-accent: linear-gradient(135deg in oklch, #c2410c, #f59e0b);
  --ghost-gradient-border: var(--ghost-gradient-accent);
  --ghost-gradient-aurora:
    radial-gradient(in oklch at 14% 18%, #fed7aa 0%, transparent 52%),
    radial-gradient(in oklch at 86% 12%, #fde68a 0%, transparent 48%);
}

@scope ([data-ghost-theme='acme']) to ([data-ghost-theme]) {
  [data-ghost-mode='light'] {
    --ghost-gradient-accent: linear-gradient(135deg in oklch, #c2410c, #f59e0b);
    --ghost-gradient-border: var(--ghost-gradient-accent);
    --ghost-gradient-aurora:
      radial-gradient(in oklch at 14% 18%, #fed7aa 0%, transparent 52%),
      radial-gradient(in oklch at 86% 12%, #fde68a 0%, transparent 48%);
  }
}
```

Keep the rules in this order. Leave out the media rule only when every themed
region pins its mode with `data-ghost-mode`. A mode on the theme host itself
always wins over one on an ancestor. The `@scope` blocks cover mode subtrees
inside the theme host and stop at a nested host of another theme, which keeps
its own gradients. `@scope` needs Chrome 118, Safari 17.4 or Firefox 146; older
browsers skip those blocks, so a mode subtree there keeps the stops of the
region around it. One case is not covered: when both modes are set on
ancestors above the theme host, the forced-light rule wins even if dark is the
nearer one. Put the mode on the theme host itself in that layout.

`gradient: 'none'` makes the accent and border gradients a flat primary fill
and the aurora gradient the plain surface color, so `data-gradient="aurora"`
blends into the page.

## Packaging notes

`defineTheme` has two entries with one generator: `@ghostvue/themes/define` reads
its token templates from disk and runs in Node, and
`@ghostvue/themes/define/browser` has them built in. Neither is re-exported from
`@ghostvue/themes`, so application bundles cannot pull in the generator or
`culori` by accident. `culori` stays a themes `devDependency`, but its code is
bundled into both entries; see `packages/themes/THIRD_PARTY_NOTICES.md` for the
MIT license text.

The npm package has no command-line tool. In a checkout of the GhostVue
repository, `pnpm --filter @ghostvue/themes define-theme` wraps the same
function; `packages/themes/scripts/define-theme.mjs` lists its flags.

`default` remains hand-authored DTCG; flagships are checked-in `defineTheme`
calls compiled at package build. The signed-off contract is
[ADR 0008](../adr/0008-define-theme.md).
