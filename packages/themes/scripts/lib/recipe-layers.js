/**
 * Cascade order of the published `base.css` and `recipes/*.css`.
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

/** @param {string} css @param {string} name @param {string} file */
function inLayer(css, name, file) {
  if (!css.includes(OPENING)) {
    throw new Error(`${file} has no \`${OPENING}\``)
  }
  return `${ORDER}\n${css.replaceAll(OPENING, `@layer ${LAYER}.${name} {`)}`
}

/** @param {string} css */
export const layerBase = (css) => inLayer(css, 'base', 'base.css')

/**
 * @param {readonly { specifier: string, requires: readonly { specifier: string }[] }[]} recipes
 *   The records of `readThemeStylesheets`, each after the ones it requires.
 * @returns {(slug: string, css: string) => string}
 */
export function createRecipeLayers(recipes) {
  /** @param {string} specifier */
  const slugOf = (specifier) => specifier.replace(/^.*\/|\.css$/gu, '')
  /** @type {Map<string, number>} */
  const ranks = new Map()
  const required = new Set()
  for (const { specifier, requires } of recipes) {
    const below = requires
      .map((entry) => slugOf(entry.specifier))
      .filter((slug) => ranks.has(slug))
    for (const slug of below) required.add(slug)
    ranks.set(
      slugOf(specifier),
      Math.max(-1, ...below.map((slug) => ranks.get(slug) ?? 0)) + 1,
    )
  }
  return (slug, css) => {
    // Nothing builds on it, so it can stay above all layers.
    if (!required.has(slug)) return css
    const name = RANKS[ranks.get(slug) ?? 0]
    if (!name) {
      throw new Error(`${slug}.css needs another layer in RANKS`)
    }
    return inLayer(css, name, `${slug}.css`)
  }
}
