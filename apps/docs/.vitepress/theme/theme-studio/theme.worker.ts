/*
 * Generates themes away from the page. One takes tens of milliseconds, more on
 * a phone, and would hold up the slider that is being dragged.
 */
import { defineTheme } from '@ghostvue/themes/define/browser'

import { generateTheme } from './generate-theme'
import type { ThemeSettings } from './settings'

self.addEventListener('message', ({ data }: MessageEvent<ThemeSettings>) => {
  self.postMessage(generateTheme(defineTheme, data))
})
