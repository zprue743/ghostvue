import type { Theme } from 'vitepress'
// `theme-without-fonts` drops VitePress's bundled Inter and the Inter preload
// it adds to every page: the docs set their own typefaces below.
import DefaultTheme from 'vitepress/theme-without-fonts'

import '@ghostvue/themes/default.css'
import '@ghostvue/themes/calm.css'
import '@ghostvue/themes/vibrant.css'
import '@ghostvue/themes/mono.css'
/*
 * Docs-site typefaces (headings, landing display, code and part labels), both
 * OFL-1.1 and self-hosted: Vite copies the woff2 files into the docs build, so
 * no page requests a third-party font host. Each @font-face uses
 * `font-display: swap` and a `unicode-range`, so only the subsets a page uses
 * download. Body text and component demos keep the flagship's
 * `--ghost-type-family-sans`, which is a system stack and needs no web font.
 */
import '@fontsource-variable/schibsted-grotesk/wght.css'
import '@fontsource/ibm-plex-mono/400.css'
import '@fontsource/ibm-plex-mono/500.css'
import '@fontsource/ibm-plex-mono/600.css'
import './docs-theme.css'
import './demo-preview.css'
import './example-page.css'
import './docs-demo-compat.css'
import './demo-xray.css'
import './landing-page-global.css'
import ComponentCatalog from './ComponentCatalog.vue'
import DefineThemeResult from './DefineThemeResult.vue'
import ExamplePage from './ExamplePage.vue'
import FlagshipComparison from './FlagshipComparison.vue'
import GhostExample from './GhostExample.vue'
import GhostLanding from './GhostLanding.vue'
import Layout from './Layout.vue'
import MotionReplayDemo from './MotionReplayDemo.vue'
import { reloadOnStaleChunk } from './reload-on-stale-chunk'
import ThemeSheet from './ThemeSheet.vue'

function syncModeFromAppearance(): void {
  const root = document.documentElement
  const mode = root.classList.contains('dark') ? 'dark' : 'light'
  if (root.getAttribute('data-ghost-mode') !== mode) {
    root.setAttribute('data-ghost-mode', mode)
  }
}

const theme: Theme = {
  extends: DefaultTheme,
  Layout,
  enhanceApp({ app }) {
    app.component('ComponentCatalog', ComponentCatalog)
    app.component('DefineThemeResult', DefineThemeResult)
    app.component('ExamplePage', ExamplePage)
    app.component('FlagshipComparison', FlagshipComparison)
    app.component('GhostExample', GhostExample)
    app.component('GhostLanding', GhostLanding)
    app.component('MotionReplayDemo', MotionReplayDemo)
    app.component('ThemeSheet', ThemeSheet)
    if (typeof window === 'undefined') return
    reloadOnStaleChunk()
    syncModeFromAppearance()
    new MutationObserver(syncModeFromAppearance).observe(
      document.documentElement,
      { attributes: true, attributeFilter: ['class'] },
    )
  },
}

export default theme
