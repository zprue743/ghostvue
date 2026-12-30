/**
 * Judgements for the packed-tarball consumer smoke test (GHO-217,
 * `scripts/consumer-packed-smoke.mjs`). The script installs the packed
 * publishable packages into scratch projects outside the monorepo; these pure
 * helpers decide whether what those consumers produced is correct, so the
 * rules are unit-tested without packing or installing anything.
 */
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'

/**
 * Third-party packages each consumer installs, and the workspace manifest that
 * pins each one. Reading the pins keeps the consumers on the versions the
 * workspace builds and tests with instead of a second hand-maintained list.
 */
const consumerPinSources = /** @type {const} */ ({
  vue: 'packages/vue/package.json',
  vite: 'packages/nuxt/package.json',
  '@vitejs/plugin-vue': 'package.json',
  jsdom: 'package.json',
  nuxt: 'packages/nuxt/package.json',
  eslint: 'packages/eslint-plugin/package.json',
  'vue-eslint-parser': 'packages/eslint-plugin/package.json',
})

/**
 * A release or a prerelease such as `3.6.0-rc.21`, which the Vue candidate
 * workflow pins.
 *
 * @param {string} version
 */
function isExactVersion(version) {
  return /^\d+\.\d+\.\d+(?:-[\w.]+)?$/.test(version)
}

/**
 * npm `overrides` that let a consumer install a Vue prerelease. No peer range,
 * such as `^3.5.30`, accepts one, so npm would refuse the install or add a
 * second Vue. A released Vue needs no override: there the ranges are tested.
 *
 * @param {Record<string, string>} pins
 * @returns {Record<string, string>}
 */
export function vuePrereleaseOverrides(pins) {
  return pins.vue?.includes('-') ? { vue: pins.vue } : {}
}

/**
 * Exact versions for the consumers' third-party dependencies.
 *
 * @param {string} root Repository root.
 * @returns {Promise<Record<string, string>>}
 */
export async function consumerDependencyPins(root) {
  /** @type {Record<string, string>} */
  const pins = {}
  for (const [name, manifestPath] of Object.entries(consumerPinSources)) {
    const manifest = JSON.parse(
      await readFile(join(root, manifestPath), 'utf8'),
    )
    const version =
      manifest.devDependencies?.[name] ?? manifest.dependencies?.[name]
    if (typeof version !== 'string' || !isExactVersion(version)) {
      throw new Error(
        `${manifestPath} must pin ${name} to an exact version for the packed consumer smoke test`,
      )
    }
    pins[name] = version
  }
  return pins
}

/**
 * A server that installs `@ghostvue/core` must get no Vue with it (ADR 0016).
 *
 * @param {{ installed: string[], entries: string[] }} observation Paths under
 *   `node_modules`, and the importable entry points of the packed manifest.
 * @returns {string[]}
 */
export function coreConsumerProblems({ installed, entries }) {
  const problems = installed
    .filter((path) =>
      /(?:^|\/)(?:vue|@vue\/[^/]+|@ghostvue\/(?!core$)[^/]+)$/.test(path),
    )
    .filter((path) => !path.startsWith('@ghostvue/core/dist/'))
    .map((path) => `node_modules/${path} was installed`)
  if (entries.length === 0) problems.push('the package has no entry point')
  if (entries.includes('@ghostvue/core')) {
    problems.push('the package has a root entry that would load every engine')
  }
  return problems
}

/**
 * Names that registry barrel statements export.
 *
 * @param {string[]} statements Such as `export { default as GhostTag } from './GhostTag.vue'`.
 * @returns {{ values: string[], types: string[] }}
 */
export function registryExportNames(statements) {
  /** @type {Set<string>} */
  const values = new Set()
  /** @type {Set<string>} */
  const types = new Set()
  for (const statement of statements) {
    const [, typeOnly, list] =
      /^export (type )?\{([^}]*)\} from /.exec(statement) ?? []
    if (list === undefined) {
      throw new Error(`Cannot read the export names of: ${statement}`)
    }
    for (const specifier of list.split(',')) {
      const text = specifier.trim()
      if (text === '') continue
      const isType = Boolean(typeOnly) || text.startsWith('type ')
      const name =
        text
          .replace(/^type /, '')
          .split(' as ')
          .pop() ?? text
      ;(isType ? types : values).add(name)
    }
  }
  return { values: [...values].sort(), types: [...types].sort() }
}

/**
 * Themed components ship their styles in this cascade layer so consumer CSS
 * outside any layer wins without specificity fights (ADR 0004). Only a layer
 * block counts; an `@layer a, b;` order statement carries no styles. The base
 * `default.css` has a layer of its own inside this one.
 *
 * @param {string} css
 */
export function declaresThemeLayer(css) {
  return /@layer\s+ghostvue-theme(?:\.default)?\s*\{/.test(css)
}

/**
 * Recipe classes that only the base `@ghostvue/themes/default.css` defines,
 * one per themed wrapper family the Vite fixture renders. Flagship and token
 * stylesheets also open a `ghostvue-theme` layer, so the layer alone cannot
 * prove that the base stylesheet survived the consumer's production build.
 */
export const baseRecipeClasses = [
  'ghost-button',
  'ghost-field',
  'ghost-input',
  'ghost-toast',
]

/**
 * Judge the CSS a production build of the documented themed setup emitted:
 * the base recipes loaded by importing `@ghostvue/themes` (which bundlers drop
 * when the entry is wrongly declared side-effect free) plus the flagship
 * stylesheet the quick start imports explicitly.
 *
 * @param {string} css Every emitted stylesheet, concatenated.
 * @param {{ flagship: string }} options Theme named by the fixture's `data-ghost-theme`.
 * @returns {string[]}
 */
export function themedBuildCssProblems(css, { flagship }) {
  const problems = []
  if (!declaresThemeLayer(css)) {
    problems.push('no `@layer ghostvue-theme` block')
  }
  for (const name of baseRecipeClasses) {
    if (!hasClassRule(css, name)) {
      problems.push(
        `no \`.${name}\` recipe; the base stylesheet imported by \`@ghostvue/themes\` was dropped`,
      )
    }
  }
  if (!hasThemeHost(css, flagship)) {
    problems.push(`no \`[data-ghost-theme=${flagship}]\` token host`)
  }
  return problems
}

/**
 * Whether minified or formatted CSS has a rule for `.name` (not a longer
 * class that merely starts with it, such as `.ghost-input-group`).
 *
 * @param {string} css
 * @param {string} name Class name without the dot.
 */
function hasClassRule(css, name) {
  return new RegExp(`\\.${name}(?![\\w-])`).test(css)
}

/**
 * Whether the CSS hosts the named theme's tokens. Vite drops the quotes
 * around attribute values when it minifies.
 *
 * @param {string} css
 * @param {string} theme
 */
function hasThemeHost(css, theme) {
  return new RegExp(`\\[data-ghost-theme=['"]?${theme}['"]?\\]`).test(css)
}

/**
 * Recipe selectors the 0.4.0 additions in `vite-app/src/ComponentRecipes.vue`
 * need from the all-in build: success and warning tones on InlineAlert and
 * Progress, the shared small `size` on four controls, and the CSS-only prose
 * styles. The mount check only sees attributes, so a theme that renders
 * `data-tone` or `data-size` with no rule behind it fails here.
 */
const componentRecipeSelectors = [
  ['ghost-inline-alert', 'data-tone', 'success'],
  ['ghost-inline-alert', 'data-tone', 'warning'],
  ['ghost-progress', 'data-tone', 'success'],
  ['ghost-progress', 'data-tone', 'warning'],
  ['ghost-segmented-control', 'data-size', 'sm'],
  ['ghost-toggle-group', 'data-size', 'sm'],
  ['ghost-tabs-list', 'data-size', 'sm'],
  ['ghost-select-trigger', 'data-size', 'sm'],
  // 0.7.0: vertical layout keys on `data-orientation` (no `aria-orientation`
  // on a group), so an older themes package lays out nothing.
  ['ghost-toggle-group', 'data-orientation', 'vertical'],
  ['ghost-segmented-control', 'data-orientation', 'vertical'],
  // 0.8.0: the shell's rail. Its layout is only an attribute in the DOM.
  ['ghost-navigation-shell-panel', 'data-shell-layout', 'wide'],
]

/**
 * Judge the all-in build's CSS for the 0.4.0 component additions.
 *
 * @param {string} css Every emitted stylesheet, concatenated.
 * @returns {string[]}
 */
export function componentRecipeCssProblems(css) {
  const problems = []
  for (const [name, attribute, value] of componentRecipeSelectors) {
    // Same compound selector, with or without the `[data-themed]` guard and
    // the quotes Vite drops when it minifies.
    const rule = new RegExp(
      `\\.${name}(?:\\[data-themed\\])?\\[${attribute}=['"]?${value}['"]?\\]`,
    )
    if (!rule.test(css)) {
      problems.push(`no \`.${name}[${attribute}=${value}]\` recipe rule`)
    }
  }
  if (!hasClassRule(css, 'ghost-prose')) {
    problems.push('no `.ghost-prose` rule; the prose styles were dropped')
  }
  if (!hasClassRule(css, 'ghost-diff')) {
    problems.push('no `.ghost-diff` rule; the diff recipe was dropped')
  }
  if (!hasClassRule(css, 'ghost-icon')) {
    problems.push('no `.ghost-icon` rule; the icon recipe was dropped')
  }
  return problems
}

/**
 * Judge the CSS a production build of the opt-in theme setup emitted (#386):
 * one flagship palette, `@ghostvue/themes/base.css`, and selected
 * `@ghostvue/themes/recipes/*.css` files, with components imported from
 * `@ghostvue/themes/components`. The selected recipes, the shared base, and
 * the palette must be present; recipes the app never imported and the
 * default palette must be absent, or the opt-in path saved nothing.
 *
 * @param {string} css Every emitted stylesheet, concatenated.
 * @param {{ flagship: string, recipes: string[], absentRecipes: string[] }} options
 *   Recipe class names without the dot (`ghost-button`).
 * @returns {string[]}
 */
export function optInBuildCssProblems(
  css,
  { flagship, recipes, absentRecipes },
) {
  const problems = []
  if (!declaresThemeLayer(css)) {
    problems.push('no `@layer ghostvue-theme` block')
  }
  // `.ghost-themed-scope` must not generate a box, or every themed wrapper
  // gains a layout wrapper; only base.css declares it.
  if (!/\.ghost-themed-scope\)?\s*\{\s*display\s*:\s*contents/.test(css)) {
    problems.push(
      'no `.ghost-themed-scope { display: contents }` rule; `@ghostvue/themes/base.css` was dropped',
    )
  }
  for (const name of recipes) {
    if (!hasClassRule(css, name)) {
      problems.push(`no \`.${name}\` recipe that the app imported`)
    }
  }
  for (const name of absentRecipes) {
    if (hasClassRule(css, name)) {
      problems.push(
        `unrelated \`.${name}\` recipe shipped; the all-in stylesheet leaked into the opt-in build`,
      )
    }
  }
  if (!hasThemeHost(css, flagship)) {
    problems.push(`no \`[data-ghost-theme=${flagship}]\` token host`)
  }
  if (hasThemeHost(css, 'default')) {
    problems.push(
      'default palette tokens shipped; the opt-in build should carry only the chosen flagship',
    )
  }
  return problems
}

/**
 * Judge the CSS a production build of the multi-palette page emitted: the
 * shared palette sheet plus difference sheets only (ADR 0008 shared palette
 * sheet). `ghostvue-theme.shared` must be ordered before
 * `ghostvue-theme.palette`, or a palette declaration could lose to a shared
 * one; every palette
 * must keep its host; and no full sheet may have slipped in.
 *
 * @param {string} css Every emitted stylesheet, concatenated.
 * @param {{ palettes: string[] }} options Palette names the page imports.
 * @returns {string[]}
 */
export function sharedPaletteBuildCssProblems(css, { palettes }) {
  const problems = []
  // Layer order is fixed by the first `@layer` rule (statement or block) that
  // names each layer. Minifiers rewrite or drop the order statement when the
  // file's own blocks already imply the same order, so judge the order rather
  // than the statement's text.
  const firstMention = new Map()
  for (const match of css.matchAll(/@layer\s*([^{;]+)[{;]/g)) {
    for (const name of (match[1] ?? '').split(',')) {
      const layer = name.trim()
      if (!firstMention.has(layer)) firstMention.set(layer, firstMention.size)
    }
  }
  const shared = firstMention.get('ghostvue-theme.shared')
  const palette = firstMention.get('ghostvue-theme.palette')
  if (!/@layer\s*ghostvue-theme\.shared\s*\{/.test(css)) {
    problems.push(
      'no `@layer ghostvue-theme.shared` block; the shared palette sheet was dropped',
    )
  }
  if (!/@layer\s*ghostvue-theme\.palette\s*\{/.test(css)) {
    problems.push('no `@layer ghostvue-theme.palette` block')
  }
  if (shared !== undefined && palette !== undefined && shared > palette) {
    problems.push(
      '`ghostvue-theme.palette` is ordered before `ghostvue-theme.shared`, so shared tokens would outrank palette tokens',
    )
  }
  if (!/:where\(\.ghost-theme,\s*\[data-ghost-theme\]\)/.test(css)) {
    problems.push(
      'no shared token host `:where(.ghost-theme, [data-ghost-theme])`',
    )
  }
  for (const name of palettes) {
    if (!hasThemeHost(css, name)) {
      problems.push(`no \`[data-ghost-theme=${name}]\` token host`)
    }
  }
  if (declaresThemeLayer(css)) {
    problems.push(
      'a `@layer ghostvue-theme` block shipped; a full palette sheet leaked into the difference-sheet page',
    )
  }
  return problems
}

/**
 * Problems with what `vite-app/generate-palettes.mjs` observed: every
 * `paletteCss` from the packed `@ghostvue/themes/define` must pass
 * checkPaletteSheet and equal the theme from `@ghostvue/themes/define/browser`,
 * and a sheet stamped for another shared sheet must throw DefineThemeError.
 *
 * @param {{ sharedSheetHash: unknown, palettes: { name: string, checked: boolean, browserMatches: boolean }[], staleRejected: boolean }} observation
 * @param {string[]} names Palettes the script should have generated.
 * @returns {string[]}
 */
export function paletteGenerationProblems(observation, names) {
  const problems = []
  if (
    typeof observation.sharedSheetHash !== 'string' ||
    !/^[0-9a-f]{16}$/.test(observation.sharedSheetHash)
  ) {
    problems.push('`sharedSheetHash` is not 16 hex digits')
  }
  for (const name of names) {
    const palette = observation.palettes.find((entry) => entry.name === name)
    if (!palette) {
      problems.push(`no \`${name}\` palette was generated`)
      continue
    }
    if (!palette.checked) {
      problems.push(
        `checkPaletteSheet rejected the fresh \`${name}\` paletteCss`,
      )
    }
    if (!palette.browserMatches) {
      problems.push(
        `\`@ghostvue/themes/define/browser\` returned a different \`${name}\` theme than \`@ghostvue/themes/define\``,
      )
    }
  }
  if (!observation.staleRejected) {
    problems.push(
      'checkPaletteSheet accepted a sheet stamped for another shared sheet',
    )
  }
  return problems
}

/**
 * Problems with the app that Theme Studio's export dialog describes, and with
 * the settings that each export format gives back.
 *
 * @param {string} css Every emitted stylesheet, concatenated.
 * @param {{ name: string, script: boolean, reopened: Record<string, boolean> }} observation
 *   The theme, whether the exported script wrote its stylesheet with the
 *   packed `defineTheme`, and whether each format came back with all settings.
 * @returns {string[]}
 */
export function studioThemeProblems(css, { name, script, reopened }) {
  const problems = themedBuildCssProblems(css, { flagship: name })
  if (!script) problems.push('the exported script writes other CSS')
  for (const [format, same] of Object.entries(reopened)) {
    if (!same) problems.push(`the ${format} gives back other settings`)
  }
  return problems
}

/**
 * Problems with the Nuxt app that the same dialog describes.
 *
 * @param {{ html: string, css: string }} observation The page as the server
 *   renders it, and every emitted stylesheet.
 * @param {string} name Name of the theme.
 * @returns {string[]}
 */
export function studioNuxtProblems({ html, css }, name) {
  const problems = []
  const host = /<html[^>]*>/.exec(html)?.[0] ?? ''
  if (!host.includes(`data-ghost-theme="${name}"`)) {
    problems.push(`the page does not turn \`${name}\` on`)
  }
  if (!/ class="[^"]*\bghost-button\b/.test(html)) {
    problems.push('the page has no themed button')
  }
  if (!hasThemeHost(css, name)) {
    problems.push(`no \`[data-ghost-theme=${name}]\` token host`)
  }
  if (!hasClassRule(css, 'ghost-button')) {
    problems.push('no `.ghost-button` recipe')
  }
  return problems
}

/**
 * Transfer cost of the stylesheets one consumer page loads: minified bytes as
 * emitted, and gzip bytes per file (browsers fetch each stylesheet as its own
 * response), matching how `pnpm size` measures.
 *
 * @param {string[]} stylesheets Emitted CSS file contents.
 * @returns {{ files: number, minifiedBytes: number, gzipBytes: number }}
 */
export function cssTransferSize(stylesheets) {
  let minifiedBytes = 0
  let gzipBytes = 0
  for (const css of stylesheets) {
    minifiedBytes += Buffer.byteLength(css)
    gzipBytes += gzipSync(css, { level: 9 }).length
  }
  return { files: stylesheets.length, minifiedBytes, gzipBytes }
}

/**
 * @typedef {{ teleported: boolean, theme: string | null, themed: boolean }} PortalPlacement
 */

/**
 * @typedef {{
 *   mounted?: boolean
 *   skill?: SkillFormObservation
 *   input?: { tag?: string | null, value?: string | null, label?: string | null }
 *   button?: { tag?: string, text?: string } | null
 *   select?: { role?: string | null, value?: string | null, options?: string[] }
 *   dialog?: {
 *     open?: string[]
 *     afterClose?: string[]
 *     portals?: Record<'content' | 'overlay', PortalPlacement | null>
 *   }
 *   drawer?: { open?: string[] }
 *   toast?: { shown?: boolean }
 *   checkboxGroup?: {
 *     tag?: string | null
 *     legend?: string | null
 *     initial?: string[] | null
 *     afterCheck?: string[] | null
 *     afterReset?: string[] | null
 *   }
 *   selectMultiple?: {
 *     role?: string | null
 *     initial?: string[] | null
 *     multiselectable?: string | null
 *     afterToggle?: string[] | null
 *     openAfterToggle?: boolean
 *     pagerSelected?: string | null
 *   }
 *   fieldset?: {
 *     tag?: string | null
 *     legend?: string | null
 *     describedBy?: string | null
 *     streetLabel?: string | null
 *     initial?: string[] | null
 *     whenDisabled?: string[] | null
 *     streetDisabled?: boolean | null
 *   }
 *   unitSuffix?: { firstDescription?: string | null, entries?: string[] | null }
 *   clearableSearch?: {
 *     clearType?: string | null
 *     clearLabel?: string | null
 *     valueAfterClear?: string | null
 *     focusReturned?: boolean
 *     clearRemoved?: boolean
 *     submits?: string
 *   }
 *   dataGrid?: {
 *     role?: string | null
 *     label?: string | null
 *     initialRows?: string[][]
 *     startedOnBuildEstimate?: boolean
 *     editorLabel?: string | null
 *     acceptedRows?: string[][]
 *     focusFollowedRow?: boolean
 *     editorClosed?: boolean
 *     rejection?: {
 *       rows?: string[]
 *       invalid?: string | null
 *       description?: string
 *       focusStayed?: boolean
 *     }
 *   }
 *   multiSort?: {
 *     order?: string[]
 *     ariaSort?: Record<string, string | null>
 *     descriptions?: Record<string, string>
 *     announcement?: string | null
 *   }
 *   listbox?: {
 *     label?: string | null
 *     tabStops?: (string | null)[]
 *     initial?: (string | null)[]
 *     focused?: string | null
 *     afterArrows?: (string | null)[]
 *     afterSpace?: (string | null)[]
 *     model?: string | null
 *   }
 *   stepper?: {
 *     nav?: string | null
 *     states?: (string | null)[]
 *     disabled?: boolean[]
 *     current?: number
 *     model?: string | null
 *     currentAfterBack?: number
 *   }
 *   choiceCards?: {
 *     initial?: string[] | null
 *     gardenName?: string | null
 *     gardenDescription?: string | null
 *     afterClicks?: string[] | null
 *     gardenState?: string | null
 *     loftDisabled?: boolean | null
 *   }
 *   chat?: {
 *     stuckAttribute?: string | null
 *     initialTop?: number | null
 *     topAfterAppend?: number | null
 *     followingAfterScrollUp?: string | null
 *     topWhileReading?: number | null
 *     followingAfterJump?: string | null
 *     topAfterJump?: number | null
 *     messages?: number | null
 *   }
 *   codeBlock?: {
 *     code?: string | null
 *     copyName?: string | null
 *     clipboard?: string[]
 *     copyState?: string | null
 *     announced?: string | null
 *   }
 *   prose?: { className?: string | null }
 *   sizes?: Record<string, string | null>
 *   tones?: {
 *     alertSuccess?: string | null
 *     alertWarning?: string | null
 *     progressSuccess?: string | null
 *     progressWarning?: string | null
 *     progressValueText?: (string | null)[]
 *   }
 *   datePicker?: {
 *     startError?: string | null
 *     endError?: string | null
 *     startInvalid?: string | null
 *     startDescription?: string[]
 *     committed?: string | null
 *     booked?: string | null
 *     focusAfterSubmit?: boolean
 *     errorAfterEscape?: string | null
 *     bookedAfterEscape?: string | null
 *   }
 *   queryBuilder?: QueryBuilderObservation
 *   virtualTable?: VirtualTableObservation
 *   virtualServer?: VirtualServerObservation
 *   gantt?: GanttObservation
 *   board?: BoardObservation
 *   toggleVertical?: ToggleVerticalObservation
 *   comboboxField?: ComboboxFieldObservation
 *   popoverTab?: PopoverTabObservation
 *   navigationShell?: NavigationShellObservation
 *   diff?: DiffObservation
 *   icons?: IconsObservation
 *   barChart?: BarChartObservation
 *   linkTriggers?: LinkTriggersObservation
 *   dropzoneClicks?: DropzoneClicksObservation
 *   pinInput?: PinInputObservation
 *   promptComposer?: PromptComposerObservation
 *   pieChart?: PieChartObservation
 *   coreQuery?: string | null
 *   errors?: string[]
 * }} MountObservation
 */

/**
 * Mounted data rows of a virtualized DataTable: how many, the first and last
 * display index, their `aria-rowindex`, and the viewport's scroll offset.
 *
 * @typedef {{
 *   count?: number
 *   first?: number | null
 *   last?: number | null
 *   firstRowIndex?: string | null
 *   lastRowIndex?: string | null
 *   offset?: number | null
 * }} VirtualWindowObservation
 */

/**
 * @typedef {{
 *   role?: string | null
 *   tabindex?: string | null
 *   label?: string | null
 *   consumerClass?: boolean
 *   rowCount?: string | null
 *   top?: VirtualWindowObservation
 *   bottom?: VirtualWindowObservation
 *   focusKept?: boolean
 *   focusedRow?: { index?: string | null, rowIndex?: string | null }
 * }} VirtualTableObservation
 */

/**
 * @typedef {{
 *   atEnd?: VirtualWindowObservation & {
 *     returned?: string | null
 *     rowCount?: string | null
 *   }
 *   nextPage?: VirtualWindowObservation & { firstId?: string | null }
 * }} VirtualServerObservation
 */

/**
 * @typedef {{
 *   duringDrag?: { state?: string | null, rowFocused?: boolean }
 *   afterDrag?: (string | null)[]
 *   editorFound?: boolean
 *   afterEdit?: (string | null)[]
 *   escape?: {
 *     before?: string | null
 *     after?: string | null
 *     requests?: (string | null)[]
 *   }
 * }} GanttObservation
 */

/**
 * Board drag hooks at one moment, by card or column ID.
 *
 * @typedef {{
 *   rootDragging?: boolean
 *   dragging?: (string | null)[]
 *   dropTarget?: (string | null)[]
 *   dropEnd?: (string | null)[]
 * }} BoardHooksObservation
 */

/**
 * @typedef {{
 *   touchAction?: string | null
 *   duringDrag?: BoardHooksObservation
 *   afterDrop?: {
 *     requests?: (string | null)[]
 *     doing?: (string | null)[]
 *     hooks?: BoardHooksObservation
 *   }
 *   escape?: {
 *     prevented?: boolean
 *     before?: BoardHooksObservation
 *     after?: BoardHooksObservation
 *     requests?: (string | null)[]
 *     done?: (string | null)[]
 *   }
 * }} BoardObservation
 */

/**
 * @typedef {{
 *   dataOrientation?: string | null
 *   ariaOrientation?: string | null
 *   role?: string | null
 *   focusAfterArrowDown?: string | null
 * }} ToggleVerticalObservation
 */

/**
 * Submit count and the form's entries after each attempt.
 *
 * @typedef {{ submits?: number, entries?: string[] | null }} FormSubmitObservation
 */

/**
 * @typedef {{
 *   nativeRequired?: boolean | null
 *   ariaRequired?: string | null
 *   whenEmpty?: FormSubmitObservation
 *   afterChoosing?: FormSubmitObservation
 * }} ComboboxFieldObservation
 */

/**
 * @typedef {{ focused?: string | null, expanded?: string | null }} PopoverFocusObservation
 */

/**
 * @typedef {{
 *   portaled?: boolean
 *   afterTab?: PopoverFocusObservation
 *   afterShiftTab?: PopoverFocusObservation
 * }} PopoverTabObservation
 */

/**
 * The shell at one moment: its menu button, the rendered links, and whether
 * they sit in a dialog (the drawer).
 *
 * @typedef {{
 *   menuButton?: boolean
 *   links?: (string | null)[]
 *   inDialog?: boolean
 * }} ShellStateObservation
 */

/**
 * @typedef {{
 *   wide?: ShellStateObservation
 *   narrow?: ShellStateObservation
 *   opened?: ShellStateObservation
 *   portal?: { teleported?: boolean, theme?: string | null, themed?: boolean } | null
 *   afterLink?: ShellStateObservation & { hash?: string }
 *   wideAgain?: ShellStateObservation
 * }} NavigationShellObservation
 */

/**
 * `changes` lists each changed row as `change|before line|after line|text`.
 *
 * @typedef {{
 *   themed?: boolean
 *   label?: string | null
 *   changes?: string[]
 *   gaps?: number | null
 *   action?: string | null
 * }} DiffObservation
 */

/**
 * @typedef {{
 *   path?: {
 *     themed?: boolean
 *     tag?: string | null
 *     paths?: number | null
 *     strokeWidth?: string | null
 *     hidden?: string | null
 *   }
 *   slot?: { tag?: string | null, role?: string | null, hidden?: string | null }
 * }} IconsObservation
 */

/**
 * @typedef {{
 *   cells?: (string | null)[]
 *   tabStops?: number
 *   bars?: number | null
 *   focusAfterArrow?: string | null
 *   activations?: (string | null)[]
 *   table?: string[]
 * }} BarChartObservation
 */

/**
 * @typedef {{
 *   tag?: string
 *   href?: string | null
 *   role?: string | null
 *   tabindex?: string | null
 * }} LinkTriggerObservation
 */

/**
 * @typedef {{
 *   hoverCard?: LinkTriggerObservation | null
 *   tooltip?: LinkTriggerObservation | null
 * }} LinkTriggersObservation
 */

/**
 * How often a click on each dropzone's text opened the file picker.
 *
 * @typedef {{ byDefault?: number | null, dropOnly?: number | null }} DropzoneClicksObservation
 */

/**
 * The digits in a PIN input's cells, and every code its form has submitted.
 *
 * @typedef {{ cells?: (string | null)[], submits?: (string | null)[] }} PinStateObservation
 */

/**
 * @typedef {{
 *   themed?: boolean
 *   label?: string | null
 *   partial?: PinStateObservation
 *   full?: PinStateObservation
 * }} PinInputObservation
 */

/**
 * Whether a prompt composer renders its Stop button.
 *
 * @typedef {{ stop?: boolean }} ComposerButtonsObservation
 */

/**
 * @typedef {{
 *   themed?: boolean
 *   sent?: (string | null)[]
 *   draft?: string | null
 *   busy?: ComposerButtonsObservation
 *   idle?: ComposerButtonsObservation
 * }} PromptComposerObservation
 */

/** @typedef {{ slices?: number | null, table?: string[] }} PieChartObservation */

/**
 * Revision and dirty flag from the actions slot, and the app's results for
 * the last applied revision. `applied` is the applied expression flattened to
 * `field operator value` text, groups in brackets.
 *
 * @typedef {{
 *   state?: { revision?: number, dirty?: boolean } | null
 *   results?: { revision?: number, ids?: string[] } | null
 *   applied?: string | null
 * }} QueryBuilderStep
 */

/**
 * @typedef {{
 *   nestedRole?: string | null
 *   nestedNegated?: boolean | null
 *   stateBeforeApply?: QueryBuilderStep['state']
 *   built?: QueryBuilderStep
 *   whileEditing?: QueryBuilderStep
 *   pending?: QueryBuilderStep & {
 *     personInvalid?: string | null
 *     issues?: (string | null)[]
 *   }
 *   editors?: QueryBuilderStep
 *   cleared?: QueryBuilderStep & { rules?: number }
 *   restored?: QueryBuilderStep & {
 *     message?: string | null
 *     rules?: number
 *     sameIds?: boolean
 *   }
 *   retired?: QueryBuilderStep & {
 *     message?: string | null
 *     marked?: boolean
 *     issue?: string | null
 *     afterApply?: QueryBuilderStep
 *   }
 *   repaired?: QueryBuilderStep
 * }} QueryBuilderObservation
 */

/** @param {unknown} actual @param {unknown} expected */
const same = (actual, expected) =>
  JSON.stringify(actual) === JSON.stringify(expected)

/**
 * Checks for the 0.2.0 form additions in `vite-app/src/FormRecipes.vue`:
 * GhostCheckboxGroup (#467), multiple GhostSelect with a bare `multiple`
 * attribute (#421), and the native fieldset (#468) and input group (#469)
 * recipes. Each reads the owning form's FormData, so a packed build that
 * renders but stops submitting, resetting, or casting `multiple` fails here.
 *
 * @param {MountObservation} result
 * @returns {string[]}
 */
function formRecipeMountProblems(result) {
  /** @type {string[]} */
  const problems = []
  /** @param {boolean} condition @param {string} message */
  const expect = (condition, message) => {
    if (!condition) problems.push(message)
  }
  const group = result.checkboxGroup
  expect(
    group?.tag === 'FIELDSET' && group.legend === 'Export columns',
    'GhostCheckboxGroup did not render a <fieldset> named by its <legend>',
  )
  expect(
    same(group?.initial, ['columns=id', 'columns=total']),
    `GhostCheckboxGroup submitted ${JSON.stringify(group?.initial)}, expected its default columns`,
  )
  expect(
    same(group?.afterCheck, [
      'columns=id',
      'columns=customer',
      'columns=total',
    ]),
    `checking a GhostCheckboxGroup member submitted ${JSON.stringify(group?.afterCheck)}`,
  )
  expect(
    same(group?.afterReset, ['columns=id', 'columns=total']),
    `form reset left GhostCheckboxGroup submitting ${JSON.stringify(group?.afterReset)}`,
  )

  const select = result.selectMultiple
  expect(
    select?.role === 'combobox',
    `multiple GhostSelectTrigger role is ${JSON.stringify(select?.role)}, expected "combobox"`,
  )
  expect(
    same(select?.initial, ['channels=email', 'channels=slack']),
    `GhostSelect with bare multiple submitted ${JSON.stringify(select?.initial)}, expected one entry per default value`,
  )
  expect(
    select?.multiselectable === 'true',
    'GhostSelect with bare multiple did not open an aria-multiselectable listbox',
  )
  expect(
    same(select?.afterToggle, [
      'channels=email',
      'channels=slack',
      'channels=pager',
    ]) && select?.pagerSelected === 'true',
    `selecting another option in a multiple GhostSelect submitted ${JSON.stringify(select?.afterToggle)}`,
  )
  expect(
    select?.openAfterToggle === true,
    'multiple GhostSelect closed its listbox after one selection',
  )

  const fieldset = result.fieldset
  expect(
    fieldset?.tag === 'FIELDSET' &&
      fieldset.legend === 'Billing address' &&
      fieldset.describedBy === 'billing-hint',
    'the fieldset recipe lost its legend or group description',
  )
  expect(
    fieldset?.streetLabel === 'Street address',
    'GhostFieldLabel is not associated with the GhostInput inside the fieldset',
  )
  expect(
    same(fieldset?.initial, ['street=14 Oak St', 'city=Madison']),
    `the fieldset recipe submitted ${JSON.stringify(fieldset?.initial)}`,
  )
  expect(
    same(fieldset?.whenDisabled, []) && fieldset?.streetDisabled === true,
    'disabling the native fieldset did not disable and omit its GhostInput controls',
  )

  const unit = result.unitSuffix
  expect(
    unit?.firstDescription === 'seconds',
    `the input group unit is not the input's first description (got ${JSON.stringify(unit?.firstDescription)})`,
  )
  expect(
    same(unit?.entries, ['timeoutSeconds=30']),
    `the unit-suffix input group submitted ${JSON.stringify(unit?.entries)}, expected only timeoutSeconds=30`,
  )

  const search = result.clearableSearch
  expect(
    search?.clearType === 'button' && search.clearLabel === 'Clear search',
    'the clearable search Clear button is not a labelled type="button"',
  )
  expect(
    search?.valueAfterClear === '' &&
      search.focusReturned === true &&
      search.clearRemoved === true,
    'Clear search did not empty the input, remove itself, and return focus to the input',
  )
  expect(search?.submits === '0', 'Clear search submitted its form')
  return problems
}

/**
 * Checks for the 0.3.0 data additions in `vite-app/src/DataRecipes.vue`.
 * GhostDataGrid: keyboard into Build's Estimate, edit it to 8, and let the
 * parent accept it by re-sorting `data`; focus must follow the row to its new
 * position, and a rejected 30 must leave the rows alone and describe the
 * cell. DataTable multi-sort: Status, then Shift+click Amount twice, must
 * order rows by both columns and expose the rank to assistive technology.
 *
 * @param {MountObservation} result
 * @returns {string[]}
 */
function dataRecipeMountProblems(result) {
  /** @type {string[]} */
  const problems = []
  /** @param {boolean} condition @param {string} message */
  const expect = (condition, message) => {
    if (!condition) problems.push(message)
  }
  const grid = result.dataGrid
  expect(
    grid?.role === 'grid' && grid.label === 'Sprint tasks',
    'GhostDataGrid did not render a named role="grid"',
  )
  expect(
    same(grid?.initialRows, [
      ['Design', '2'],
      ['Build', '3'],
      ['Test', '5'],
    ]),
    `GhostDataGrid rendered ${JSON.stringify(grid?.initialRows)} before editing`,
  )
  expect(
    grid?.startedOnBuildEstimate === true,
    "ArrowDown and ArrowRight from the grid tab stop did not reach Build's Estimate cell",
  )
  expect(
    grid?.editorLabel === 'Estimate, Build',
    `the GhostDataGrid editor is named ${JSON.stringify(grid?.editorLabel)}, expected "Estimate, Build"`,
  )
  expect(
    same(grid?.acceptedRows, [
      ['Design', '2'],
      ['Test', '5'],
      ['Build', '8'],
    ]) && grid?.editorClosed === true,
    `accepting Build = 8 rendered ${JSON.stringify(grid?.acceptedRows)}, expected Build re-sorted last`,
  )
  expect(
    grid?.focusFollowedRow === true,
    "focus did not follow Build's Estimate cell to its re-sorted row",
  )
  const rejection = grid?.rejection
  expect(
    same(rejection?.rows, ['Design', 'Test', 'Build']) &&
      rejection?.invalid === 'true' &&
      rejection.description ===
        'Build estimate not saved: enter 1 to 20 days.' &&
      rejection.focusStayed === true,
    `rejecting Build = 30 did not keep the rows, mark the cell invalid, describe it, and keep focus (${JSON.stringify(rejection)})`,
  )

  const sort = result.multiSort
  expect(
    same(sort?.order, ['INV-1', 'INV-4', 'INV-5', 'INV-3', 'INV-2']),
    `DataTable multi-sort by Status ascending then Amount descending ordered ${JSON.stringify(sort?.order)}`,
  )
  expect(
    sort?.ariaSort?.Status === 'ascending' && sort.ariaSort.Amount === null,
    `aria-sort should sit on the primary Status header only (got ${JSON.stringify(sort?.ariaSort)})`,
  )
  expect(
    sort?.descriptions?.Status === 'Sorted ascending, priority 1 of 2' &&
      sort.descriptions.Amount === 'Sorted descending, priority 2 of 2',
    `multi-sort buttons are described as ${JSON.stringify(sort?.descriptions)}`,
  )
  expect(
    sort?.announcement ===
      'Sorted by Status ascending (1), then Amount descending (2).',
    `the multi-sort live region read ${JSON.stringify(sort?.announcement)}`,
  )
  return problems
}

/**
 * Checks for the 0.4.0 component additions in
 * `vite-app/src/ComponentRecipes.vue`, each driven through its public
 * contract: Listbox keyboard selection, Stepper linear navigation, radio and
 * checkbox choice cards submitting through FormData, a stick-to-bottom chat
 * log, code block copy, prose, the shared `size` option, success and warning
 * tones, and a GhostDatePicker range rejection reaching GhostField and
 * blocking GhostForm submit.
 *
 * @param {MountObservation} result
 * @returns {string[]}
 */
function componentRecipeMountProblems(result) {
  /** @type {string[]} */
  const problems = []
  /** @param {boolean} condition @param {string} message */
  const expect = (condition, message) => {
    if (!condition) problems.push(message)
  }

  const listbox = result.listbox
  expect(
    listbox?.label === 'Deploy region' &&
      same(listbox.tabStops, ['US East']) &&
      same(listbox.initial, ['US East']),
    `GhostListbox did not render one tab stop on its selected option (${JSON.stringify(listbox)})`,
  )
  expect(
    listbox?.focused === 'EU Central' && same(listbox.afterArrows, ['US East']),
    `two Down Arrows should focus EU Central without selecting it (focused ${JSON.stringify(listbox?.focused)}, selected ${JSON.stringify(listbox?.afterArrows)})`,
  )
  expect(
    same(listbox?.afterSpace, ['EU Central']) &&
      listbox?.model === 'eu-central',
    `Space did not select the focused GhostListbox option (selected ${JSON.stringify(listbox?.afterSpace)}, model ${JSON.stringify(listbox?.model)})`,
  )

  const stepper = result.stepper
  expect(
    stepper?.nav === 'Setup steps' &&
      same(stepper.states, ['complete', 'current', 'incomplete']) &&
      stepper.current === 1,
    `GhostStepper did not render a named nav with complete, current and incomplete steps (${JSON.stringify(stepper)})`,
  )
  expect(
    same(stepper?.disabled, [false, false, true]),
    `linear GhostStepper navigation should disable only the unreached step (got ${JSON.stringify(stepper?.disabled)})`,
  )
  expect(
    stepper?.model === 'account' && stepper.currentAfterBack === 0,
    'clicking the completed first step did not move the GhostStepper model and aria-current back to it',
  )

  const cards = result.choiceCards
  expect(
    same(cards?.initial, ['room=ocean', 'extras=breakfast']),
    `choice cards submitted ${JSON.stringify(cards?.initial)} before any click`,
  )
  expect(
    cards?.gardenName === 'Garden room' &&
      cards.gardenDescription === 'Queen bed, sleeps 2',
    'GhostRadioCard did not name and describe its radio from the card text',
  )
  expect(
    same(cards?.afterClicks, [
      'room=garden',
      'extras=breakfast',
      'extras=parking',
    ]) &&
      cards?.gardenState === 'checked' &&
      cards.loftDisabled === true,
    `clicking card text should select Garden, skip the disabled Loft, and add Parking (got ${JSON.stringify(cards)})`,
  )

  const chat = result.chat
  expect(
    chat?.stuckAttribute === 'true' && chat.initialTop === 50,
    `the stick-to-bottom chat log did not start at the bottom (${JSON.stringify(chat)})`,
  )
  expect(
    chat?.topAfterAppend === 150,
    `the chat log did not follow a new message while stuck (scrollTop ${JSON.stringify(chat?.topAfterAppend)}, expected 150)`,
  )
  expect(
    chat?.followingAfterScrollUp === 'false' && chat.topWhileReading === 0,
    'scrolling the chat log up did not release v-model:stuck and hold the reader in place',
  )
  expect(
    chat?.followingAfterJump === 'true' &&
      chat.topAfterJump === 250 &&
      chat.messages === 5,
    'setting v-model:stuck back to true did not jump the chat log to the bottom',
  )

  const code = result.codeBlock
  expect(
    code?.code === '$ pnpm add @ghostvue/vue @ghostvue/themes\n$ pnpm dev' &&
      code.copyName === 'Copy Terminal',
    `GhostCodeBlock rendered ${JSON.stringify(code?.code)} with a copy button named ${JSON.stringify(code?.copyName)}`,
  )
  expect(
    same(code?.clipboard, [
      'pnpm add @ghostvue/vue @ghostvue/themes\npnpm dev',
    ]),
    `GhostCodeBlock Copy wrote ${JSON.stringify(code?.clipboard)}, expected copyText without prompts`,
  )
  expect(
    code?.copyState === 'copied' && code.announced === 'Copied',
    'GhostCodeBlock Copy did not enter the copied state and announce it',
  )

  expect(
    result.prose?.className === 'ghost-prose',
    'the prose article lost its ghost-prose class',
  )

  const sizes = result.sizes ?? {}
  for (const name of [
    'size-segmented',
    'size-toggle-group',
    'size-tabs-list',
    'size-select-trigger',
  ]) {
    expect(
      sizes[name] === 'sm',
      `size="sm" rendered data-size=${JSON.stringify(sizes[name])} on ${name}`,
    )
  }

  const tones = result.tones
  expect(
    tones?.alertSuccess === 'success' &&
      tones.alertWarning === 'warning' &&
      tones.progressSuccess === 'success' &&
      tones.progressWarning === 'warning',
    `InlineAlert and Progress tones rendered ${JSON.stringify(tones)}`,
  )
  expect(
    same(tones?.progressValueText, ['72%, on track', '40%, behind schedule']),
    'a toned GhostProgress lost its value text',
  )

  const picker = result.datePicker
  expect(
    picker?.startError === 'Stays are limited to 14 nights' &&
      picker.endError === '',
    `a rejected GhostDatePicker range should show its message on the check-in field only (start ${JSON.stringify(picker?.startError)}, end ${JSON.stringify(picker?.endError)})`,
  )
  expect(
    picker?.startInvalid === 'true' &&
      picker.startDescription?.[0] === 'Stays are limited to 14 nights',
    `the check-in input is not invalid and described by its field error first (${JSON.stringify(picker)})`,
  )
  // The committed stay stays schema-valid, so only the picker error can
  // block this submit; Escape then clears it and the same submit goes through.
  expect(
    picker?.committed === '2026-11-18 to 2026-11-23' &&
      picker.booked === '' &&
      picker.focusAfterSubmit === true,
    `GhostForm submitted, or did not focus the invalid input, despite the picker error (committed ${JSON.stringify(picker?.committed)}, booked ${JSON.stringify(picker?.booked)})`,
  )
  expect(
    picker?.errorAfterEscape === '' &&
      picker.bookedAfterEscape === '2026-11-18 to 2026-11-23',
    `Escape did not clear the picker error and let GhostForm submit the committed stay (error ${JSON.stringify(picker?.errorAfterEscape)}, booked ${JSON.stringify(picker?.bookedAfterEscape)})`,
  )
  return problems
}

/** The nested filter `mount.mjs` builds through the UI. */
const QUERY_BUILT =
  '(status is "open" AND NOT (overdue is true OR estimate greaterThan 4))'
/** The same filter after the text, date and custom person editors add rules. */
const QUERY_WITH_EDITORS =
  '(status is "open" AND NOT (overdue is true OR estimate greaterThan 4) AND title equals "export drops rows" AND dueDate before "2027-01-01" AND assignee equals "ana")'

/**
 * Checks for the 0.5.0 query builder in `vite-app/src/QueryRecipes.vue`. The
 * applied expression is compared as text, so an editor that commits a string
 * for a number or yes/no value, or a group that loses its NOT, fails here.
 * Results are the app's own matches for the applied revision, so they show
 * which filter the app ran and that a draft edit or blocked Apply ran none.
 *
 * @param {MountObservation} result
 * @returns {string[]}
 */
function queryBuilderMountProblems(result) {
  /** @type {string[]} */
  const problems = []
  /** @param {boolean} condition @param {string} message */
  const expect = (condition, message) => {
    if (!condition) problems.push(message)
  }
  const qb = result.queryBuilder
  const at = (
    /** @type {QueryBuilderStep | undefined} */ step,
    /** @type {number} */ revision,
    /** @type {boolean} */ dirty,
    /** @type {string[]} */ ids,
  ) =>
    same(step?.state, { revision, dirty }) &&
    same(step?.results, { revision, ids })

  expect(
    qb?.nestedRole === 'group' &&
      qb.nestedNegated === true &&
      same(qb.stateBeforeApply, { revision: 0, dirty: true }),
    `GhostQueryBuilder did not render a negated nested group before the first Apply (${JSON.stringify({ role: qb?.nestedRole, negated: qb?.nestedNegated, state: qb?.stateBeforeApply })})`,
  )
  expect(
    qb?.built?.applied === QUERY_BUILT && at(qb.built, 1, false, ['GV-1']),
    `building Status is Open AND NOT (Overdue is Yes OR Estimate > 4) with the choice, yes/no and number editors applied ${JSON.stringify(qb?.built)}`,
  )
  expect(
    qb?.whileEditing?.applied === QUERY_BUILT &&
      at(qb.whileEditing, 1, true, ['GV-1']),
    `editing the draft changed the applied filter or its results (${JSON.stringify(qb?.whileEditing)})`,
  )
  expect(
    at(qb?.pending, 1, true, ['GV-1']) &&
      qb?.pending?.personInvalid === 'true' &&
      same(qb.pending.issues, ['Pick one of: ana, ben, cy.']),
    `a custom editor's setPending text did not block Apply and mark the control invalid (${JSON.stringify(qb?.pending)})`,
  )
  expect(
    qb?.editors?.applied === QUERY_WITH_EDITORS &&
      at(qb.editors, 2, false, ['GV-1']),
    `the text, date and custom editors applied ${JSON.stringify(qb?.editors)}`,
  )
  expect(
    qb?.cleared?.rules === 0 &&
      at(qb.cleared, 3, false, ['GV-1', 'GV-2', 'GV-3', 'GV-4']),
    `Clear then Apply did not apply an empty filter that matches every issue (${JSON.stringify(qb?.cleared)})`,
  )
  expect(
    qb?.restored?.message === 'Opened the saved filter.' &&
      qb.restored.rules === 6 &&
      qb.restored.applied === QUERY_WITH_EDITORS &&
      qb.restored.sameIds === true &&
      at(qb.restored, 4, false, ['GV-1']),
    `restoring the saved JSON with apply did not bring back the same filter and matching issues (${JSON.stringify(qb?.restored)})`,
  )
  expect(
    qb?.retired?.message ===
      'The saved filter needs repair before it applies.' &&
      qb.retired.marked === true &&
      qb.retired.issue ===
        'Severity is no longer available. Choose another field or remove this condition.' &&
      at(qb.retired, 4, true, ['GV-1']),
    `a saved filter with a retired field was applied or not marked for repair (${JSON.stringify(qb?.retired)})`,
  )
  expect(
    at(qb?.retired?.afterApply, 4, true, ['GV-1']),
    `Apply went through while a retired-field condition remained (${JSON.stringify(qb?.retired?.afterApply)})`,
  )
  expect(
    qb?.repaired?.applied === '(status is "open")' &&
      at(qb.repaired, 5, false, ['GV-1', 'GV-2', 'GV-4']),
    `removing the retired-field condition did not let Apply run (${JSON.stringify(qb?.repaired)})`,
  )
  return problems
}

/**
 * Bound on mounted rows for a 400px viewport of 40px rows: 10 visible rows
 * plus the default overscan of 5 on each side. A viewport that mounts every
 * row fails it by thousands.
 */
const VIRTUAL_WINDOW_MAX = 20
/** The request a drag and Edit dates both propose for Design's new finish. */
const GANTT_FINISH_REQUEST = 'design: change-finish, 2027-06-01 to 2027-06-06'

/**
 * Checks for the 0.6.0 DataTable virtualization in
 * `vite-app/src/VirtualRecipes.vue`: a themed preset over 10,000 local rows
 * scrolled to the end with a row's button focused, and a headless preset
 * over one 5,000-row server page reached through its ref's `scrollToRow`.
 * Row positions are read from `aria-rowcount` and `aria-rowindex`, which
 * screen readers announce as "row N of M".
 *
 * @param {MountObservation} result
 * @returns {string[]}
 */
function virtualizationMountProblems(result) {
  /** @type {string[]} */
  const problems = []
  /** @param {boolean} condition @param {string} message */
  const expect = (condition, message) => {
    if (!condition) problems.push(message)
  }
  /** @param {VirtualWindowObservation | undefined} range */
  const bounded = (range) =>
    typeof range?.count === 'number' &&
    range.count > 0 &&
    range.count <= VIRTUAL_WINDOW_MAX
  const local = result.virtualTable
  expect(
    local?.role === 'region' &&
      local.tabindex === '0' &&
      local.label === 'Invoice ledger' &&
      local.consumerClass === true,
    `the themed GhostDataTablePreset virtualization viewport is not a named, focusable region with the consumer's class (${JSON.stringify({ role: local?.role, tabindex: local?.tabindex, label: local?.label, consumerClass: local?.consumerClass })})`,
  )
  expect(
    local?.rowCount === '10001',
    `the virtualized table reported aria-rowcount ${JSON.stringify(local?.rowCount)}, expected "10001" (header and 10,000 rows)`,
  )
  expect(
    bounded(local?.top) &&
      local?.top?.first === 0 &&
      local.top.firstRowIndex === '2',
    `the top of the virtualized list did not mount a bounded window from the first row (${JSON.stringify(local?.top)})`,
  )
  expect(
    bounded(local?.bottom) &&
      local?.bottom?.last === 9999 &&
      local.bottom.lastRowIndex === '10001',
    `scrolling the virtualized list to the end did not mount a bounded window ending at the last row (${JSON.stringify(local?.bottom)})`,
  )
  expect(
    local?.focusKept === true &&
      local.focusedRow?.index === '2' &&
      local.focusedRow.rowIndex === '4',
    `focus left the row's button, or its row unmounted, when the list scrolled away from it (${JSON.stringify({ focusKept: local?.focusKept, focusedRow: local?.focusedRow })})`,
  )
  const server = result.virtualServer
  expect(
    server?.atEnd?.returned === 'true' &&
      server.atEnd.rowCount === '5001' &&
      bounded(server.atEnd) &&
      server.atEnd.last === 4999 &&
      server.atEnd.lastRowIndex === '5001',
    `the preset ref's scrollToRow did not reach the last row of the 5,000-row server page (${JSON.stringify(server?.atEnd)})`,
  )
  expect(
    bounded(server?.nextPage) &&
      server?.nextPage?.first === 0 &&
      server.nextPage.firstRowIndex === '2' &&
      server.nextPage.offset === 0 &&
      server.nextPage.firstId === 'shp-5001',
    `loading the next server page did not start at its first row (${JSON.stringify(server?.nextPage)})`,
  )
  return problems
}

/**
 * Checks for the 0.6.0 GhostGantt dragging in `vite-app/src/GanttRecipes.vue`.
 * The app records requests and never applies them, so a drag of Design's
 * finish edge and Edit dates with the same Finish must propose the same
 * request text, and Escape during a drag must propose nothing.
 *
 * @param {MountObservation} result
 * @returns {string[]}
 */
function ganttMountProblems(result) {
  /** @type {string[]} */
  const problems = []
  /** @param {boolean} condition @param {string} message */
  const expect = (condition, message) => {
    if (!condition) problems.push(message)
  }
  const gantt = result.gantt
  expect(
    gantt?.duringDrag?.state === 'previewing' &&
      gantt.duringDrag.rowFocused === true,
    `dragging Design's finish edge did not preview the bar and focus its row (${JSON.stringify(gantt?.duringDrag)})`,
  )
  expect(
    same(gantt?.afterDrag, [GANTT_FINISH_REQUEST]),
    `dragging Design's finish edge three days proposed ${JSON.stringify(gantt?.afterDrag)}, expected one "${GANTT_FINISH_REQUEST}"`,
  )
  expect(
    gantt?.editorFound === true &&
      same(gantt.afterEdit, [GANTT_FINISH_REQUEST, GANTT_FINISH_REQUEST]),
    `Edit dates with Finish 2027-06-06 did not propose the same request as the drag (${JSON.stringify({ editorFound: gantt?.editorFound, requests: gantt?.afterEdit })})`,
  )
  expect(
    gantt?.escape?.before === 'previewing' &&
      gantt.escape.after === null &&
      same(gantt.escape.requests, gantt.afterEdit),
    `Escape did not cancel a drag without a request (${JSON.stringify(gantt?.escape)})`,
  )
  return problems
}

/** Request text BoardRecipes.vue records for Fix login's drop. */
const BOARD_DROP_REQUEST = 'login: todo to doing, end'

/**
 * Checks for the 0.7.0 GhostBoard pointer drag in
 * `vite-app/src/BoardRecipes.vue`, which leaves `pointer-drag` unset. With
 * dragging on by default, movable cards carry the drag's touch-action; a drop
 * at the end of In progress proposes one request that the app applies; and
 * Escape during a drag removes every hook and proposes nothing.
 *
 * @param {MountObservation} result
 * @returns {string[]}
 */
function boardMountProblems(result) {
  /** @type {string[]} */
  const problems = []
  /** @param {boolean} condition @param {string} message */
  const expect = (condition, message) => {
    if (!condition) problems.push(message)
  }
  const board = result.board
  /** @param {BoardHooksObservation | undefined} hooks */
  const idle = (hooks) =>
    hooks?.rootDragging === false &&
    same(hooks.dragging, []) &&
    same(hooks.dropTarget, []) &&
    same(hooks.dropEnd, [])
  expect(
    board?.touchAction === 'pan-x pan-y',
    `a GhostBoard without \`pointer-drag\` did not enable dragging by default (card touch-action ${JSON.stringify(board?.touchAction)})`,
  )
  const during = board?.duringDrag
  expect(
    during?.rootDragging === true &&
      same(during.dragging, ['login']) &&
      same(during.dropTarget, ['doing']) &&
      same(during.dropEnd, ['doing']),
    `dragging Fix login over the end of In progress did not mark the card and the drop target (${JSON.stringify(during)})`,
  )
  expect(
    same(board?.afterDrop?.requests, [BOARD_DROP_REQUEST]) &&
      same(board?.afterDrop?.doing, ['Upgrade Vue', 'Fix login']) &&
      idle(board?.afterDrop?.hooks),
    `dropping Fix login at the end of In progress did not propose one "${BOARD_DROP_REQUEST}" and clear the drag (${JSON.stringify(board?.afterDrop)})`,
  )
  const escape = board?.escape
  expect(
    escape?.before?.rootDragging === true &&
      escape.prevented === true &&
      idle(escape.after) &&
      same(escape.requests, [BOARD_DROP_REQUEST]) &&
      same(escape.done, []),
    `Escape did not cancel a board drag without a request (${JSON.stringify(escape)})`,
  )
  return problems
}

/**
 * Checks for the 0.7.0 focus and form fixes in `vite-app/src/FocusRecipes.vue`:
 * a vertical ToggleGroup's `data-orientation`, a required multiple Combobox
 * in a required Field that submits once values are chosen, and Tab and
 * Shift+Tab around a portaled Popover.
 *
 * @param {MountObservation} result
 * @returns {string[]}
 */
function focusRecipeMountProblems(result) {
  /** @type {string[]} */
  const problems = []
  /** @param {boolean} condition @param {string} message */
  const expect = (condition, message) => {
    if (!condition) problems.push(message)
  }
  const toggle = result.toggleVertical
  expect(
    toggle?.role === 'group' &&
      toggle.dataOrientation === 'vertical' &&
      toggle.ariaOrientation === null,
    `a vertical GhostToggleGroup should render data-orientation="vertical" and no aria-orientation on role="group" (${JSON.stringify(toggle)})`,
  )
  expect(
    toggle?.focusAfterArrowDown === 'Middle',
    `ArrowDown in a vertical GhostToggleGroup focused ${JSON.stringify(toggle?.focusAfterArrowDown)}, expected "Middle"`,
  )
  const combo = result.comboboxField
  expect(
    combo?.nativeRequired === false && combo.ariaRequired === 'true',
    `GhostComboboxInput in a required GhostField should keep aria-required without native required (${JSON.stringify({ nativeRequired: combo?.nativeRequired, ariaRequired: combo?.ariaRequired })})`,
  )
  expect(
    combo?.whenEmpty?.submits === 0,
    `an empty required multiple GhostCombobox submitted (${JSON.stringify(combo?.whenEmpty)})`,
  )
  expect(
    combo?.afterChoosing?.submits === 1 &&
      same(combo.afterChoosing.entries, ['labels=bug', 'labels=docs']),
    `a required multiple GhostCombobox in a GhostField did not submit both chosen labels (${JSON.stringify(combo?.afterChoosing)})`,
  )
  const popover = result.popoverTab
  expect(
    popover?.portaled === true &&
      popover.afterTab?.focused === 'popover-after' &&
      popover.afterTab.expanded === 'true',
    `Tab from the last stop of a portaled GhostPopover did not move to the control after its trigger and stay open (${JSON.stringify({ portaled: popover?.portaled, afterTab: popover?.afterTab })})`,
  )
  expect(
    popover?.afterShiftTab?.focused === 'popover-trigger' &&
      popover.afterShiftTab.expanded === 'true',
    `Shift+Tab from the first stop of a portaled GhostPopover did not return to its trigger (${JSON.stringify(popover?.afterShiftTab)})`,
  )
  return problems
}

/**
 * Checks for the 0.8.0 components and fixes in
 * `vite-app/src/ShellRecipes.vue`: the navigation shell's rail and drawer,
 * the diff's rows, the icons, the bar chart's cells, keyboard, activation and values
 * table, link triggers that stay links, and a dropzone that only takes drops.
 *
 * @param {MountObservation} result
 * @returns {string[]}
 */
function shellRecipeMountProblems(result) {
  /** @type {string[]} */
  const problems = []
  /** @param {boolean} condition @param {string} message */
  const expect = (condition, message) => {
    if (!condition) problems.push(message)
  }
  const shell = result.navigationShell
  const links = ['Install', 'Guides']
  /** @param {ShellStateObservation | undefined} state */
  const isRail = (state) =>
    state?.menuButton === false &&
    state.inDialog === false &&
    same(state.links, links)
  /** @param {ShellStateObservation | undefined} state */
  const isClosedDrawer = (state) =>
    state?.menuButton === true && same(state.links, [])
  expect(
    isRail(shell?.wide) && isRail(shell?.wideAgain),
    `a wide GhostNavigationShell did not show its links as a rail without a menu button (${JSON.stringify({ wide: shell?.wide, wideAgain: shell?.wideAgain })})`,
  )
  expect(
    isClosedDrawer(shell?.narrow) &&
      shell?.opened?.inDialog === true &&
      same(shell.opened.links, links),
    `a narrow GhostNavigationShell did not open the same links in a drawer from its menu button (${JSON.stringify({ narrow: shell?.narrow, opened: shell?.opened })})`,
  )
  expect(
    shell?.portal?.teleported === true &&
      shell.portal.themed === true &&
      shell.portal.theme === FIXTURE_PALETTE,
    `the GhostNavigationShell drawer is not a themed part under the ${FIXTURE_PALETTE} palette host (${JSON.stringify(shell?.portal)})`,
  )
  expect(
    isClosedDrawer(shell?.afterLink) && shell?.afterLink?.hash === '#guides',
    `following a link in the GhostNavigationShell drawer did not navigate and close it (${JSON.stringify(shell?.afterLink)})`,
  )

  const diff = result.diff
  expect(
    diff?.themed === true &&
      diff.label === 'Changes in deploy.yaml' &&
      diff.action === 'Accept',
    `GhostDiff did not render a themed, named table with its action (${JSON.stringify(diff)})`,
  )
  expect(
    same(diff?.changes, [
      'removed|8||tls: off',
      'added||8|tls: on',
      'added||9|health: /ready',
    ]) && diff?.gaps === 1,
    `GhostDiff did not mark the changed lines and skip the unchanged ones (${JSON.stringify({ changes: diff?.changes, gaps: diff?.gaps })})`,
  )

  const icons = result.icons
  expect(
    icons?.path?.themed === true &&
      icons.path.tag === 'svg' &&
      icons.path.paths === 2 &&
      icons.path.strokeWidth === '1.5' &&
      icons.path.hidden === 'true',
    `GhostIcon did not draw its paths as a themed, decorative svg (${JSON.stringify(icons?.path)})`,
  )
  expect(
    icons?.slot?.tag === 'SPAN' &&
      icons.slot.role === 'img' &&
      icons.slot.hidden === null,
    `a named GhostIcon did not expose its slot content as an image (${JSON.stringify(icons?.slot)})`,
  )

  const chart = result.barChart
  expect(
    same(chart?.cells, [
      'Open, Scan 1: 9, total 12',
      'Open, Scan 2: 4, total 4, incomplete',
      'Fixed, Scan 1: 3, total 12',
      'Fixed, Scan 2: No data, total 4, incomplete',
    ]) && chart?.bars === 3,
    `GhostBarChart did not draw three bars and name every value, the missing one included (${JSON.stringify({ cells: chart?.cells, bars: chart?.bars })})`,
  )
  expect(
    chart?.tabStops === 1 &&
      chart.focusAfterArrow === 'Open, Scan 2: 4, total 4, incomplete' &&
      same(chart.activations, ['open scan-1: 9']),
    `GhostBarChart did not activate on Enter and move with ArrowRight from one tab stop (${JSON.stringify({ tabStops: chart?.tabStops, focusAfterArrow: chart?.focusAfterArrow, activations: chart?.activations })})`,
  )
  expect(
    same(chart?.table, [
      'Scan|Open|Fixed|Total',
      'Scan 1|9, Open, Scan 1|3, Fixed, Scan 1|12',
      'Scan 2|4, Open, Scan 2|No data|4, incomplete',
    ]),
    `the GhostBarChart values table did not list every value and total (${JSON.stringify(chart?.table)})`,
  )

  for (const [name, link, href] of /** @type {const} */ ([
    ['GhostHoverCardTrigger', result.linkTriggers?.hoverCard, '#ada'],
    ['GhostTooltipTrigger', result.linkTriggers?.tooltip, '#release'],
  ])) {
    expect(
      link?.tag === 'A' &&
        link.href === href &&
        link.role === null &&
        link.tabindex === null,
      `${name} rendered as a link lost its native role or tab stop (${JSON.stringify(link)})`,
    )
  }
  expect(
    result.dropzoneClicks?.byDefault === 1 &&
      result.dropzoneClicks.dropOnly === 0,
    `a click on GhostFileUploadDropzone should open the picker by default and not with click-to-open off (${JSON.stringify(result.dropzoneClicks)})`,
  )
  return problems
}

/**
 * Checks for the 0.9.0 components in `vite-app/src/AssistantRecipes.vue`: the
 * PIN input's cells and submit, the prompt composer's send and Stop, the pie
 * chart's shapes and table, and a filter run with `@ghostvue/core/query`.
 *
 * @param {MountObservation} result
 * @returns {string[]}
 */
function assistantRecipeMountProblems(result) {
  /** @type {string[]} */
  const problems = []
  /** @param {boolean} condition @param {string} message */
  const expect = (condition, message) => {
    if (!condition) problems.push(message)
  }
  const pin = result.pinInput
  expect(
    pin?.themed === true && pin.label === 'Sign-in code',
    `GhostPinInput is not a themed control with its field's label (${JSON.stringify({ themed: pin?.themed, label: pin?.label })})`,
  )
  expect(
    same(pin?.partial, { cells: ['1', '2', '3', '', '', ''], submits: [] }) &&
      same(pin?.full, {
        cells: ['1', '2', '3', '4', '5', '6'],
        submits: ['123456'],
      }),
    `GhostPinInput did not show each digit and send its form once, when the code was full (${JSON.stringify({ partial: pin?.partial, full: pin?.full })})`,
  )

  const composer = result.promptComposer
  expect(
    composer?.themed === true &&
      same(composer.sent, ['When is low tide?']) &&
      composer.draft === '',
    `GhostPromptComposer did not send its message on Enter and clear the draft (${JSON.stringify({ themed: composer?.themed, sent: composer?.sent, draft: composer?.draft })})`,
  )
  expect(
    composer?.busy?.stop === true && composer.idle?.stop === false,
    `GhostPromptComposerStop was not offered only while a reply was under way (${JSON.stringify({ busy: composer?.busy, idle: composer?.idle })})`,
  )

  expect(
    result.pieChart?.slices === 3 &&
      same(result.pieChart.table, [
        'Part|Value|Share',
        'Rent|1,200|60%',
        'Food|540|27%',
        'Fun|260|13%',
        'Total|2,000|',
      ]),
    `GhostPieChart did not draw three slices and list every value and share (${JSON.stringify(result.pieChart)})`,
  )
  expect(
    result.coreQuery === 'valid, needs-repair: Fix login, Fix logout',
    `@ghostvue/core/query did not check both saved filters and run the valid one (${JSON.stringify(result.coreQuery)})`,
  )
  return problems
}

/**
 * Mount and Field/Input checks both fixture pages share.
 *
 * @param {MountObservation} result
 * @returns {string[]}
 */
function fieldMountProblems(result) {
  /** @type {string[]} */
  const problems = []
  /** @param {boolean} condition @param {string} message */
  const expect = (condition, message) => {
    if (!condition) problems.push(message)
  }
  expect(result.mounted === true, 'the app did not mount into #app')
  expect(result.input?.tag === 'INPUT', 'GhostInput did not render an <input>')
  expect(
    result.input?.value === 'Ada',
    `GhostInput v-model rendered ${JSON.stringify(result.input?.value)}, expected "Ada"`,
  )
  expect(
    result.input?.label === 'Workspace name',
    'GhostFieldLabel is not associated with the GhostInput control',
  )
  return problems
}

/**
 * @param {MountObservation} result
 */
function runtimeErrorProblems(result) {
  return Array.isArray(result.errors) && result.errors.length > 0
    ? [`runtime errors: ${result.errors.join('; ')}`]
    : []
}

/** Palette both fixture pages name on `<html>`. */
const FIXTURE_PALETTE = 'calm'

/**
 * Dialog checks both fixture pages share: it opens and closes, and its
 * overlay and content teleport out of `#app` while still sitting under the
 * palette host. A portaled part outside every `data-ghost-theme` host gets
 * the dialog recipe but none of the tokens it reads (#386 review), so the
 * surface and scrim would paint with unset custom properties.
 *
 * @param {MountObservation} result
 * @returns {string[]}
 */
function dialogMountProblems(result) {
  /** @type {string[]} */
  const problems = []
  const opened =
    Array.isArray(result.dialog?.open) &&
    result.dialog.open.some((text) => text.includes('Smoke dialog'))
  if (!opened) {
    problems.push(
      'GhostDialogTrigger did not open a role="dialog" with its title',
    )
  } else {
    for (const part of /** @type {const} */ (['content', 'overlay'])) {
      const placement = result.dialog?.portals?.[part]
      if (!placement) {
        problems.push(`GhostDialog ${part} did not render`)
      } else if (!placement.teleported || !placement.themed) {
        problems.push(
          `GhostDialog ${part} was not a themed part teleported out of #app`,
        )
      } else if (placement.theme !== FIXTURE_PALETTE) {
        problems.push(
          `teleported GhostDialog ${part} sits under ${JSON.stringify(placement.theme)} instead of the ${FIXTURE_PALETTE} palette host, so its recipe has no tokens`,
        )
      }
    }
  }
  if (
    !Array.isArray(result.dialog?.afterClose) ||
    result.dialog.afterClose.some((text) => text.includes('Smoke dialog'))
  ) {
    problems.push('GhostDialogClose did not close the dialog')
  }
  return problems
}

/**
 * Problems with what `vite-app/mount.mjs` observed after mounting the opt-in
 * theme CSS page, which renders Field, Input, Button, and a portaled Dialog
 * imported from `@ghostvue/themes/components`.
 *
 * @param {MountObservation} result Parsed JSON printed by the mount runner.
 * @returns {string[]}
 */
export function viteOptInMountProblems(result) {
  const problems = fieldMountProblems(result)
  if (result.button?.tag !== 'BUTTON' || result.button.text !== 'Save') {
    problems.push('GhostButton from @ghostvue/themes/components did not render')
  }
  problems.push(...dialogMountProblems(result))
  return [...problems, ...runtimeErrorProblems(result)]
}

/**
 * What the form of the packed skill shows after one press of its button.
 *
 * @typedef {{ status?: string | null, invalid?: string | null, error?: string | null }} SkillFormAnswer
 */

/**
 * @typedef {{
 *   label?: string | null
 *   themed?: boolean
 *   empty?: SkillFormAnswer
 *   taken?: SkillFormAnswer
 *   corrected?: SkillFormAnswer
 * }} SkillFormObservation
 */

/**
 * Problems with what `vite-app/mount.mjs` observed after using the form that
 * the packed skill shows: an empty submit, an address that the server refuses,
 * and a corrected one.
 *
 * @param {MountObservation} result Parsed JSON printed by the mount runner.
 * @returns {string[]}
 */
export function viteSkillMountProblems(result) {
  /** @type {string[]} */
  const problems = []
  const { label, themed, empty, taken, corrected } = result.skill ?? {}
  if (!label?.startsWith('Work email')) {
    problems.push(`the input's label is ${JSON.stringify(label)}`)
  }
  if (!themed) problems.push('GhostButton is not the themed one')
  if (empty?.status !== '') {
    problems.push(
      `an empty submit shows the status ${JSON.stringify(empty?.status)}`,
    )
  }
  if (
    taken?.invalid !== 'true' ||
    taken.error !== 'This person is already a member.'
  ) {
    problems.push(
      `the server error is not on the input: ${JSON.stringify(taken)}`,
    )
  }
  if (corrected?.status !== 'Invited ada@example.com.' || corrected.error) {
    problems.push(
      `a corrected address is not sent: ${JSON.stringify(corrected)}`,
    )
  }
  return [...problems, ...runtimeErrorProblems(result)]
}

/**
 * Problems with what `vite-app/mount.mjs` observed after mounting the
 * production bundle.
 *
 * @param {MountObservation} result Parsed JSON printed by the mount runner.
 * @returns {string[]}
 */
export function viteAppMountProblems(result) {
  /** @type {string[]} */
  const problems = fieldMountProblems(result)
  /** @param {boolean} condition @param {string} message */
  const expect = (condition, message) => {
    if (!condition) problems.push(message)
  }
  expect(
    result.select?.role === 'combobox',
    `GhostSelectTrigger role is ${JSON.stringify(result.select?.role)}, expected "combobox"`,
  )
  expect(
    result.select?.value === 'Europe',
    `GhostSelectValue shows ${JSON.stringify(result.select?.value)}, expected "Europe"`,
  )
  expect(
    JSON.stringify(result.select?.options) ===
      JSON.stringify(['Europe', 'United States']),
    'opening GhostSelect did not list both options',
  )
  problems.push(...dialogMountProblems(result))
  expect(
    Array.isArray(result.drawer?.open) &&
      result.drawer.open.some((text) => text.includes('Smoke drawer')),
    'GhostDrawerTrigger did not open a role="dialog" with its title',
  )
  expect(result.toast?.shown === true, 'useGhostToast().toast() showed nothing')
  problems.push(...formRecipeMountProblems(result))
  problems.push(...dataRecipeMountProblems(result))
  problems.push(...componentRecipeMountProblems(result))
  problems.push(...queryBuilderMountProblems(result))
  problems.push(...virtualizationMountProblems(result))
  problems.push(...ganttMountProblems(result))
  problems.push(...boardMountProblems(result))
  problems.push(...focusRecipeMountProblems(result))
  problems.push(...shellRecipeMountProblems(result))
  problems.push(...assistantRecipeMountProblems(result))
  return [...problems, ...runtimeErrorProblems(result)]
}

/**
 * Map of component name to the module Nuxt generated an auto-import for, read
 * from `.nuxt/components.d.ts`. Lazy variants are skipped.
 *
 * @param {string} declarations
 * @returns {Map<string, string>}
 */
export function nuxtComponentSources(declarations) {
  /** @type {Map<string, string>} */
  const sources = new Map()
  for (const [, name = '', from = ''] of declarations.matchAll(
    /^export const (\w+): typeof import\(["']([^"']+)["']\)\[['"]\w+['"]\]/gm,
  )) {
    sources.set(name, from)
  }
  return sources
}

/**
 * Map of composable name to the module Nuxt auto-imports it from, read from
 * `.nuxt/imports.d.ts` (`export { a, b } from 'module'` lines).
 *
 * @param {string} declarations
 * @returns {Map<string, string>}
 */
export function nuxtImportSources(declarations) {
  /** @type {Map<string, string>} */
  const sources = new Map()
  for (const [, names = '', from = ''] of declarations.matchAll(
    /^export \{([^}]*)\} from ['"]([^'"]+)['"]/gm,
  )) {
    for (const name of names.split(',')) {
      const local = name
        .trim()
        .split(/\s+as\s+/)
        .pop()
      if (local) sources.set(local, from)
    }
  }
  return sources
}

/**
 * Problems with the auto-imports one Nuxt variant generated.
 *
 * @param {{
 *   components: Map<string, string>
 *   imports: Map<string, string>
 *   componentPackage: string
 * }} generated
 * @returns {string[]}
 */
export function nuxtAutoImportProblems({
  components,
  imports,
  componentPackage,
}) {
  /** @type {string[]} */
  const problems = []
  for (const name of ['GhostButton', 'GhostDialog', 'GhostSelect']) {
    const from = components.get(name)
    if (from !== componentPackage) {
      problems.push(
        `<${name}> auto-imports from ${String(from)}, expected ${componentPackage}`,
      )
    }
  }
  for (const name of ['useGhostId', 'useGhostToast']) {
    const from = imports.get(name)
    if (from !== '@ghostvue/vue') {
      problems.push(
        `${name}() auto-imports from ${String(from)}, expected @ghostvue/vue`,
      )
    }
  }
  return problems
}

/**
 * Problems with the server-rendered page of the headless Nuxt build.
 *
 * @param {string} html
 * @returns {string[]}
 */
export function nuxtPageProblems(html) {
  /** @type {string[]} */
  const problems = []
  const button = /<button\b[^>]*>(?:<!--\[-->)?Auto-imported/.exec(html)?.[0]
  if (!button) {
    problems.push('the auto-imported <GhostButton> did not server-render')
    return problems
  }
  if (!/\bdata-smoke-id="smoke-[^"]+"/.test(button)) {
    problems.push('the auto-imported useGhostId() did not run during SSR')
  }
  return problems
}

/**
 * Problems with `eslint --format json` results for the fixture's valid and
 * invalid SFCs.
 *
 * @param {{ filePath: string, messages: { ruleId: string | null, message: string }[] }[]} results
 * @returns {string[]}
 */
export function eslintConsumerProblems(results) {
  /** @type {string[]} */
  const problems = []
  const byFile = new Map(
    results.map((result) => [
      result.filePath.split(/[\\/]/).pop() ?? '',
      result.messages,
    ]),
  )
  const valid = byFile.get('Valid.vue')
  if (!valid) problems.push('ESLint did not lint Valid.vue')
  else if (valid.length > 0) {
    problems.push(
      `Valid.vue should pass, got: ${valid.map((m) => `${String(m.ruleId)}: ${m.message}`).join('; ')}`,
    )
  }
  const invalid = byFile.get('Invalid.vue')
  if (!invalid) {
    problems.push('ESLint did not lint Invalid.vue')
    return problems
  }
  const ruleIds = new Set(invalid.map((message) => message.ruleId))
  for (const rule of [
    'ghostvue/no-unknown-props',
    'ghostvue/no-unknown-slots',
    'ghostvue/no-undeclared-v-model',
  ]) {
    if (!ruleIds.has(rule))
      problems.push(`Invalid.vue was not flagged by ${rule}`)
  }
  const unexpected = invalid.filter(
    (message) => !message.ruleId?.startsWith('ghostvue/'),
  )
  if (unexpected.length > 0) {
    problems.push(
      `Invalid.vue has non-GhostVue problems: ${unexpected.map((m) => m.message).join('; ')}`,
    )
  }
  return problems
}
