/**
 * The two published builds of `defineTheme`. They share the
 * generator; the browser build replaces only the modules that read files or
 * register color spaces no CSS color uses.
 */
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import * as esbuild from 'esbuild'

const libDir = dirname(fileURLToPath(import.meta.url))

const browserModules = new Map([
  ['./theme-sources.js', 'theme-sources.browser.js'],
  ['culori', 'culori.browser.js'],
])

/** Fails the build when a replaced module is no longer imported. */
const useBrowserModules = {
  name: 'define-theme-browser-modules',
  setup(build) {
    const replaced = new Set()
    build.onStart(() => replaced.clear())
    build.onResolve(
      { filter: /^(?:\.\/theme-sources\.js|culori)$/ },
      (args) => {
        replaced.add(args.path)
        return { path: resolve(libDir, browserModules.get(args.path)) }
      },
    )
    build.onEnd(() => ({
      errors: [...browserModules.keys()]
        .filter((path) => !replaced.has(path))
        .map((path) => ({
          text: `The defineTheme browser build expected an import of "${path}" to replace`,
        })),
    }))
  },
}

const shared = {
  bundle: true,
  format: 'esm',
  // culori stays a devDependency; bundling inlines it for packed consumers.
  sourcemap: false,
  logLevel: 'warning',
}

/**
 * Builds `@ghostvue/themes/define`.
 *
 * @param {import('esbuild').BuildOptions} options
 */
export function bundleNodeDefine(options) {
  return esbuild.build({
    ...shared,
    entryPoints: [resolve(libDir, 'define-bundle-entry.js')],
    platform: 'node',
    target: 'node22',
    ...options,
  })
}

/**
 * Builds `@ghostvue/themes/define/browser`. The browser platform has no
 * built-in modules, so a Node import anywhere in the generator fails this build.
 *
 * @param {import('esbuild').BuildOptions} options
 */
export function bundleBrowserDefine(options) {
  return esbuild.build({
    ...shared,
    entryPoints: [resolve(libDir, 'define-browser-bundle-entry.js')],
    platform: 'browser',
    target: 'es2022',
    plugins: [useBrowserModules],
    ...options,
  })
}
