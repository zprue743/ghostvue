import type { UserConfig } from 'vitepress'

import { bundleBrowserDefine } from '../../../packages/themes/scripts/lib/define-bundles.js'
import { packageSrc } from './package-aliases'

type VitePressPluginOption = NonNullable<
  NonNullable<UserConfig['vite']>['plugins']
>[number]

/**
 * Serves `@ghostvue/themes/define/browser` as npm has it. The generator's
 * source runs in Node and only becomes the browser build when it is bundled,
 * and browser CI builds the docs without the packages. This bundles it the same
 * way, so Theme Studio runs what an app would.
 */
export function defineThemeBrowserPlugin(): VitePressPluginOption {
  const entry = packageSrc('themes/scripts/lib/define-browser-bundle-entry.js')
  return {
    name: 'ghost-docs-define-theme-browser',
    enforce: 'pre',
    async load(id) {
      if (id !== entry) return null
      const { outputFiles } = await bundleBrowserDefine({ write: false })
      return outputFiles[0]?.text ?? null
    },
  }
}
