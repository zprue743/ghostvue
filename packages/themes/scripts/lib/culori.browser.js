/**
 * The part of culori that the generator uses, for dist/define-browser.js.
 * Importing `culori` registers every color space it knows. `culori/css`
 * registers only those with a CSS syntax, so the browser build accepts the
 * same CSS colors as Node and is about 5 kB smaller.
 */
import 'culori/css'

export {
  clampChroma,
  converter,
  formatHex,
  formatHex8,
  parse,
  wcagContrast,
  wcagLuminance,
} from 'culori/fn'
