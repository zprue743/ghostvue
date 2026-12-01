/*
 * VitePress build-time data loader for the defineTheme page. It runs the
 * real Node-only generator on the same input the page's code sample shows,
 * so the rendered result can never drift from what `defineTheme` produces.
 * The generator is imported from source because docs builds do not run
 * `pnpm build` first (see the workspace aliases in config.ts).
 */
import { defineTheme } from '../../../../packages/themes/scripts/lib/define-theme.js'

/** Keep in sync with the "Generate a theme" sample in docs/themes/define-theme.md. */
const defineThemeExampleInput = {
  name: 'acme',
  primary: '#0f766e',
  roundness: 0.5,
} as const

export interface DefineThemeExampleData {
  name: string
  css: string
}

declare const data: DefineThemeExampleData
export { data }

export default {
  watch: ['../../../../packages/themes/scripts/lib/*.js'],
  load(): DefineThemeExampleData {
    const theme = defineTheme({ ...defineThemeExampleInput })
    return { name: theme.name, css: theme.css }
  },
}
