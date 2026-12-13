// The documented multi-palette setup (docs/themes/default.md#several-palettes):
// the shared palette sheet once, then one difference sheet per palette, for
// the four built-in palettes and four defineTheme palettes. The smoke test
// writes the `./generated/*.palette.css` sheets with the packed
// `@ghostvue/themes/define` (generate-palettes.mjs) before building, and
// rewrites this entry to measure the other pages it compares; this file is the
// page it builds last.
import '@ghostvue/themes/palettes/shared.css'
import '@ghostvue/themes/palettes/default.css'
import '@ghostvue/themes/palettes/calm.css'
import '@ghostvue/themes/palettes/vibrant.css'
import '@ghostvue/themes/palettes/mono.css'
import './generated/acme.palette.css'
import './generated/ocean.palette.css'
import './generated/ember.palette.css'
import './generated/orchid.palette.css'
