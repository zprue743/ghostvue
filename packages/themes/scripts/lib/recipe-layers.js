/**
 * Cascade order of the published `default.css`, `base.css` and `recipes/*.css`.
 *
 * Every rule of a recipe has zero specificity, so between two recipes the later
 * one wins. In `default.css` that is the order of its imports. An application
 * that loads recipes one by one has no such order: Vite puts the stylesheets
 * that lazy routes share in files of their own, and may load the recipe of a
 * checkbox after the one of the checkbox card that builds on it.
 *
 * A recipe that another one requires therefore gets a layer inside
 * `ghostvue-theme`. A layer comes before the rules of `ghostvue-theme` itself,
 * whichever file loads first, and each file names the layers in the same order.
 *
 * `default.css` is one layer above those, so its own order stays. An opt-in
 * recipe is never in it and has no layer, so it wins over `default.css` also
 * when it loads first. Only one that another opt-in recipe requires, such as
 * `scheduler-base.css`, has a layer of its own, between the two. So has the
 * recipe that contains it as a piece, here `scheduler.css`.
 *
 * A block that opens with `@layer ghostvue-theme /* direct *\/ {` gets none of
 * these layers. It has to win over a palette sheet such as `calm.css` or the
 * CSS of `defineTheme`, whose rules are in `ghostvue-theme` itself.
 */
const LAYER = 'ghostvue-theme'
const OPENING = `@layer ${LAYER} {`

/** Longest chain of recipes below a recipe that another recipe requires. */
const RANKS = ['part', 'compound']

/**
 * The order all files agree on. The palettes come first, as in their own files.
 */
const ORDER = `@layer ${['shared', 'palette', 'base', ...RANKS]
  .map((name) => `${LAYER}.${name}`)
  .join(', ')};`

/**
 * @param {string} css
 * @param {string} name
 * @param {string} file
 * @param {string} [order]
 */
function inLayer(css, name, file, order = ORDER) {
  if (!css.includes(OPENING)) {
    throw new Error(`${file} has no \`${OPENING}\``)
  }
  return `${order}\n${css.replaceAll(OPENING, `@layer ${LAYER}.${name} {`)}`
}

/**
 * The other files need not name this layer. Whichever file loads first, it comes
 * after theirs.
 *
 * @param {string} css
 */
export const layerDefault = (css) =>
  inLayer(
    css,
    'default',
    'default.css',
    ORDER.replace(';', `, ${LAYER}.default;`),
  )

/** As in `default.css`, the other files need not name the last layer. */
const OPT_IN_ORDER = ORDER.replace(';', `, ${LAYER}.default, ${LAYER}.opt-in;`)

/** @param {string} css */
export const layerBase = (css) => inLayer(css, 'base', 'base.css')

/**
 * @param {readonly { specifier: string, includedInDefault: boolean, partOf?: string, requires: readonly { specifier: string }[] }[]} recipes
 *   The records of `readThemeStylesheets`, each after the ones it requires.
 * @returns {(slug: string, css: string) => string}
 */
export function createRecipeLayers(recipes) {
  /** @param {string} specifier */
  const slugOf = (specifier) => specifier.replace(/^.*\/|\.css$/gu, '')
  /** @type {Map<string, number>} */
  const ranks = new Map()
  const required = new Set()
  const optIn = new Set()
  /** @type {Map<string, string>} */
  const wholes = new Map()
  for (const { specifier, includedInDefault, partOf, requires } of recipes) {
    const below = requires
      .map((entry) => slugOf(entry.specifier))
      .filter((slug) => ranks.has(slug))
    for (const slug of below) required.add(slug)
    if (!includedInDefault) optIn.add(slugOf(specifier))
    if (partOf) wholes.set(slugOf(specifier), slugOf(partOf))
    ranks.set(
      slugOf(specifier),
      Math.max(-1, ...below.map((slug) => ranks.get(slug) ?? 0)) + 1,
    )
  }
  // The whole recipe has the rules of each piece, and those stay below too.
  for (const [piece, whole] of wholes)
    if (required.has(piece)) required.add(whole)
  return (slug, css) => {
    // Nothing builds on it, so it can stay above all layers.
    if (!required.has(slug)) return css
    if (optIn.has(slug))
      return inLayer(css, 'opt-in', `${slug}.css`, OPT_IN_ORDER)
    const name = RANKS[ranks.get(slug) ?? 0]
    if (!name) {
      throw new Error(`${slug}.css needs another layer in RANKS`)
    }
    return inLayer(css, name, `${slug}.css`)
  }
}
