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
[preview a theme in the browser](#browser-preview).

To find inputs that suit your brand, open [Theme Studio](./studio.md). It shows
each change at once in an app with many components, and exports the finished
theme [as CSS, a script, JSON or a link](#from-theme-studio). It has a control for
every input on this page. The finer ones are under **All settings**, with a list of
the variables that no theme changes.

Its contrast report also covers what `defineTheme` does not refuse:

- Buttons in every state. A label that passes at rest can fall below 4.5:1 while the
  button is hovered, selected or pressed: white on a `#767676` button goes to about 4:1.
- The built-in chart colors on a `surface.bg` or `surface.muted.bg` that you set, and a
  `control.border` of your own.
- Your brand and status colors that were changed so that text on them can be read.

Put the call in a script, and run it with `node theme.mjs` whenever the inputs
change:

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

Invalid names, hues, colors, enums, ranges, overrides, or font family lists **throw** a
`DefineThemeError`, which [lists every one of them](#failures). After the generator
walks `*.fg` / on-color steps (and action fills so white or ink labels can
meet AA), it throws if any `evaluateContrast` pair still fails WCAG 2 AA.

## Take a theme from Theme Studio {#from-theme-studio}

**Export** in [Theme Studio](./studio.md) shows the steps for a Vite and a Nuxt
app next to the download. All formats hold the same settings:

| Format      | Use it when                                                                                                                         |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| CSS         | You want one file that is ready to import. It is the `css` that `defineTheme` returns, below a comment                              |
| Script      | Your build should make the CSS, so that a new version of `@ghostvue/themes` can improve it                                          |
| JSON        | Another program needs the settings. They are the input of `defineTheme`                                                             |
| Link        | You want to show someone your theme, or go on in another browser                                                                    |
| Smaller CSS | Your app loads `@ghostvue/themes/palettes/shared.css` for [several palettes](./default.md#several-palettes). It is the `paletteCss` |

To change the theme later, choose **Open** in Theme Studio and give it the CSS
file, the JSON or the link. It does not read scripts, so keep the JSON as well if
you use one.

- **The settings are in the CSS file.** They are JSON after
  `ghostvue-theme-settings:` in the comment at the top. The comment does nothing
  in a browser. If you delete it, the theme still works, but Theme Studio cannot
  open the file again.
- **Only settings come back.** Theme Studio does not read the CSS itself, so it
  leaves out changes that you made there by hand.
- **The file names its version.** It is the version of `@ghostvue/themes` that made
  the CSS. When the page has changes that are not released yet, the file and
  the export dialog say so. Run the script to make the CSS with the version
  that your app has.
- **Your settings stay with you.** Files are read in your browser. The settings in
  a link are in the part of the address that browsers do not send to a server.
  Anyone who has the link can open them.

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

- **Load it on demand.** The entry adds about 40 kB (gzip) to an app that imports
  it and nothing to one that does not. With `import()`, as above, people download
  it when they open the editor.
- **Wait for a pause.** Loading the entry takes about 150 ms of setup and each call
  about 15 ms on a fast computer, and longer on a phone. Call it when a value
  settles rather than on every `input` event.
- **Ship generated CSS.** A theme that is generated after the page loads appears
  after the first paint. Once a theme is chosen, save its `css`, for example as a
  file or on your server, and load it as a stylesheet like any other theme.

To mark the control that caused an error, read [its failures](#failures) in place of
the message.

`checkPaletteSheet`, `sharedSheetHash` and the flagship inputs are for build
scripts, so only `@ghostvue/themes/define` exports them.

### What is wrong with an input {#failures}

`DefineThemeError` has `failures`, a list with every wrong value. Once all values are
valid, it lists every pair of colors that is too close instead, so one error never
mixes the two. Each failure has a `message` for people.

```ts
import {
  DefineThemeError,
  type DefineThemeInput,
} from '@ghostvue/themes/define'

/** What to show next to each control, keyed by input or token. */
export function problems(error: unknown, input: DefineThemeInput) {
  if (!(error instanceof DefineThemeError)) throw error
  const found: Record<string, string> = {}
  for (const failure of error.failures) {
    if (failure.kind === 'value') {
      found[failure.key ?? failure.input] = failure.message
      continue
    }
    // The person may have set the text, what is behind it, or both.
    const set = [failure.token, failure.against].filter(
      (token) => token in (input.overrides ?? {}),
    )
    for (const token of set) found[token] = failure.message
  }
  return found
}
```

| `kind`       | Says what is wrong with                                                                                                                                                                                                                                                                                                                                                                                       |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `'value'`    | One value: `input` names the input, `key` the entry in it (`info`, or a token such as `type.size.md`), and `mode` the `light` or `dark` color. `message` says what would pass                                                                                                                                                                                                                                 |
| `'contrast'` | Two colors: `token` and the one behind or next to it, `against`, in one `mode`. `color` and `background` are the two as hex, `measured` is their contrast ratio, not rounded, and `needed` the ratio that passes. Colors that several tokens share are listed once. For text of outline and ghost buttons, `token` is the fill of the tone, and `color` the shade that is [used for the text](#button-colors) |

The wording of messages can change in any release. The other fields are what code should
read. `checkPaletteSheet` throws the same error with an empty list.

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

Series colors stay as they are, unless [you set them](#override-tokens). To use five exact shades, set the `--ghost-chart-scale-*`
properties in your own CSS and check their contrast yourself.

### Colors you can set {#override-tokens}

| Token                                                        | Colors                                                                                             |
| ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| `surface.bg`                                                 | The page. In light mode, raised surfaces too unless you set them                                   |
| `surface.fg`                                                 | Text on surfaces. `text.default` follows it unless you set that too                                |
| `surface.subtle.bg`, `surface.muted.bg`                      | Quiet fills, such as table headers, hovered items and code blocks. They do not follow `surface.bg` |
| `surface.inverse.bg`, `surface.inverse.fg`                   | Inverse areas. `text.inverse` follows `surface.inverse.fg`                                         |
| `elevation.1.bg` to `elevation.5.bg`                         | Raised surfaces: cards, menus, popovers and dialogs                                                |
| `text.default`, `text.muted`                                 | Body and secondary text                                                                            |
| `text.subtle`, `text.inverse`                                | Tertiary text, and text on inverse areas                                                           |
| `text.primary`                                               | Text in the brand color                                                                            |
| `border.default`, `border.muted`                             | Standard and quiet lines                                                                           |
| `border.strong`, `border.hairline`                           | Emphasized lines, and the thin line around cards, menus and other panels                           |
| `border.primary`                                             | Lines in the brand color                                                                           |
| `border.focus`                                               | The focus color. It also sets the focus ring, `focus.ring.color`                                   |
| `control.border`                                             | The resting border of text fields and select triggers. It does not follow `border.default`         |
| `action.primary.bg`, `action.neutral.bg`, `action.danger.bg` | The fill of [solid buttons](#button-colors) and other filled parts of that tone                    |
| `action.primary.fg`, `action.neutral.fg`, `action.danger.fg` | The label on that fill                                                                             |
| `chart.series.0` to `chart.series.3`                         | The four [chart series](../architecture/tokens.md#chart-colors)                                    |
| `material.glass.bg`                                          | The [glass](./elevation.md#materials) fill, usually translucent                                    |

- **Both modes.** Every color needs `light` and `dark`. An unknown token, or an
  entry with one mode, throws a `DefineThemeError` that names the token.
- **Exact colors.** Values are absolute CSS colors, written to the sheet as hex.
  A color outside sRGB throws, because hex would change it. Colors must be opaque,
  except on `control.border`, `material.glass.bg` and borders other than
  `border.focus`.
- **Contrast.** Overrides are applied before the contrast check. A generated text
  color that no longer reads on an overridden surface is replaced with one that
  does, which can be the darkest or lightest candidate, so set `text.muted` and
  `text.subtle` yourself to keep a hierarchy. Your own colors are never
  replaced: if one falls below 4.5:1 on a surface it is checked against,
  `defineTheme` throws and names the pair. `border.focus` needs 3:1 on
  `surface.bg`. Other borders that you set are not checked.
- **Outline and ghost buttons** are written in the fill color of the solid button of
  their tone, or in the shade that [stands in for it](#button-colors). `defineTheme`
  picks shades that reach 4.5:1 on `surface.bg` and on `elevation.1.bg` to
  `elevation.4.bg`, also on surfaces that you set. Where no shade does, it throws
  and names the fill and the surface. This is the text at rest. [Theme
  Studio](./studio.md) reports the hovered, selected and pressed states too.
- **Lines in a color.** `border.primary` and the borders of the status colors are at
  least 3:1 on the same surfaces. The generator uses your seed where it reaches that,
  and otherwise the closest shade that does: with `primary: '#ffd400'`, light mode
  gets `#9e8300`. A `border.primary` that you set is used as written.
- **Form control borders.** The generated `control.border` is at least 3:1 on
  `surface.bg`, also on one that you set. If you set `control.border` yourself,
  it is used as written, so a theme can choose a quieter edge on purpose.
- **Chart colors that you set** need 3:1 on `surface.bg` and `surface.muted.bg`,
  enough for lines and bars. A label in a series' color needs 4.5:1, which you
  check yourself. Neighboring series are not compared. Aim for 3:1 between them,
  counting from the fourth back to the first, as the built-in ones have, and give
  each series a marker, dash or pattern as well.
- **Chart colors that you leave out** stay the built-in ones, and `defineTheme`
  does not check them on a `surface.bg` or `surface.muted.bg` that you set. On this
  example's light page, series 1 and 3 reach 4.1:1. [Theme Studio](./studio.md) reports
  one below 3:1.
- **Glass.** Body text needs 4.5:1 on `material.glass.bg` painted over
  `surface.bg`. What your app puts behind the glass can lower that, so check it on
  your busiest background.
- **Status colors.** They take seeds, not overrides. `info` stays sky blue until you
  set `status.info`, as the example does; `success`, `warning` and `danger`
  work the same way.

### Button colors {#button-colors}

`primary` is a starting point: the generator looks for a shade of it that carries a white or dark label
and reads as a link. In light mode, `#f97316` becomes a `#b85000` button. To get the exact color, set the fill:

```ts
const harbor = defineTheme({
  name: 'harbor',
  primary: '#f97316',
  overrides: {
    'action.primary.bg': { light: '#f97316', dark: '#f97316' },
  },
})
```

- **What gets the fill:** everything with a label on it. Solid buttons, badges, tags and alerts, checked
  boxes, switches and selected days. The fill is flat, without the usual gradient.
- **The label** is white or the theme's ink, and black where neither reaches 4.5:1. To choose it, set
  `action.primary.fg` too. A label that you set is never changed: below 4.5:1 on the fill, or on its hover or
  active color, `defineTheme` throws.
- **Links, outlines and bars** use the fill only where it reaches 4.5:1 on `surface.bg` and on the raised surfaces
  up to `elevation.4.bg`, the one of dialogs. Otherwise they keep the generated shade, `#b85000` in this example. Each mode
  decides for itself, so in dark mode the links are `#f97316` as well.
  In such a theme a link keeps its color under the pointer, in both modes. Its underline still changes.
- **The hover, active, edge and glow colors** follow the fill. They are not settings.
- **Your own CSS in such a theme.** `--ghost-action-primary-bg` on a wrapper then changes only the parts with a
  label, not the links. To change a whole region, put a second generated theme on it. In
  a theme without an exact fill, or with one that is readable everywhere, the variable moves both.

### Sizes, type and motion {#override-values}

`overrides` also takes tokens that are the same in light and dark. They have one value:

```ts
const harbor = defineTheme({
  name: 'harbor',
  primary: '#8a5a00',
  overrides: {
    'type.size.md': '1rem',
    'type.weight.bold': 650,
    'type.feature.default': { kern: 1, ss01: 1 },
    'motion.easing.standard': [0.2, 0, 0, 1],
    'motion.spring.snappy': { stiffness: 420, damping: 30 },
  },
})
```

| Tokens                                                                                              | Accepts                                                                                 |
| --------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `type.size.xs`, `.sm`, `.md`, `.lg`                                                                 | `0.625rem` to `2rem`                                                                    |
| `type.size.xl`, `.2xl`, `.3xl`                                                                      | `0.625rem` to `6rem`                                                                    |
| `type.weight.regular`, `.medium`, `.semibold`, `.bold`, `action.label.weight`                       | 100 to 900                                                                              |
| `type.letter.tight`, `.normal`, `.wide`, `action.label.letter`                                      | `-0.1em` to `0.25em`                                                                    |
| `type.line.tight`, `.snug`, `.normal`, `action.label.line`                                          | 1 to 2                                                                                  |
| `type.feature.default`                                                                              | OpenType tags with whole numbers from 0 to 99                                           |
| `motion.easing.standard`, `.decelerate`, `.accelerate`, `motion.enter.easing`, `motion.exit.easing` | `[x1, y1, x2, y2]`, x from 0 to 1 and y from -1 to 2                                    |
| `motion.spring.gentle`, `.snappy`, `.bouncy`, `interactive.leave.spring`                            | `{ stiffness, damping, mass }` that rests within 2 seconds, with a stiffness up to 2000 |
| `motion.translate`                                                                                  | `0rem` to `2rem`                                                                        |
| `motion.scale`, `motion.press.scale`                                                                | 0.9 to 1                                                                                |
| `state.layer.hover`, `.press`, `.selected`, `.dragged`                                              | 0 to 0.16                                                                               |
| `state.mix.soft`                                                                                    | 0 to 0.12                                                                               |
| `state.mix.border`                                                                                  | 0 to 1                                                                                  |
| `track.thickness.sm`, `.md`, `.lg`                                                                  | `0.125rem` to `1.5rem`                                                                  |
| `track.thumb.sm`, `.md`, `.lg`                                                                      | `0.5rem` to `1.5rem`                                                                    |
| `material.glass.blur`                                                                               | `0rem` to `4rem`                                                                        |
| `material.glass.saturate`                                                                           | 0 to 3                                                                                  |
| `material.glass.noise.opacity`, `material.grain.noise.opacity`                                      | 0 to 0.2                                                                                |
| `action.disabled.opacity`                                                                           | 0.3 to 1                                                                                |
| `action.spinner.opacity`                                                                            | 0 to 1                                                                                  |
| `action.icon.size`, `action.spinner.size`                                                           | `0.75em` to `2em`                                                                       |
| `action.spinner.width`                                                                              | `1px` to `4px`                                                                          |
| `border.hairline.width`                                                                             | `0.5px` to `4px`                                                                        |
| `focus.ring.width`                                                                                  | `2px` to `6px`                                                                          |
| `focus.ring.offset`                                                                                 | `0px` to `6px`                                                                          |
| `interactive.tilt.max`                                                                              | 0 to 15                                                                                 |
| `interactive.magnetic.distance`                                                                     | `0px` to `16px`                                                                         |
| `interactive.lens.size`                                                                             | `1rem` to `20rem`                                                                       |
| `space.inset.2xs`                                                                                   | `0rem` to `1rem`                                                                        |

- **One number and its unit.** `var()`, `calc()`, `url()` and any other CSS text throw,
  and so does a value outside its range. Settings that arrive in a shared link can
  therefore not add CSS of their own.
- **Font sizes** are in `rem`, so they follow the text size a person sets in the browser.
  `type.size.xl` to `.3xl` grow with the window by default. An exact size does not.
- **What follows what.** `motion.enter.easing` follows `motion.easing.decelerate`, and
  `motion.exit.easing` follows `motion.easing.accelerate`, unless you set them. A spring
  sets its own duration too, which `motionIntensity` still scales. No other token here
  moves another one: button labels keep their weight when you change `type.weight.medium`.
- **Slider thumbs** are at least as large as the track of their size. If you set only one of
  the two, it is compared with the default of the other.
- **Hairlines** are 1px, and 0.5px on high-density screens. An exact width applies on both.
- **People's own settings win.** Reduced motion still replaces the scales, the distance and
  the durations.

### What stays out {#not-overridable}

Some variables belong to a set that has to fit together, so the set has one setting: `density`
for control sizes and spacing, `roundness` for corners, `motionIntensity` for durations,
`elevation` for shadows. The seeds set status colors, and the hover and active
colors of buttons. A few are fixed, such as the
44px touch minimum and the text on heatmap shades. `defineTheme` refuses all of these by name.
Your own CSS can still set any of them, without a contrast check.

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
