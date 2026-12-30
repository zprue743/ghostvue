/**
 * Text edits behind `scripts/use-vue-version.mjs`. They change the workspace
 * files of a throwaway checkout, so nothing here writes to disk.
 */

/**
 * Packages released in one version with `vue`. Vue pins its own copies exactly,
 * but Vue Test Utils and VitePress ask for a range, which would bring in a
 * second version next to the one under test.
 */
export const vueReleasePackages = [
  'vue',
  '@vue/compiler-core',
  '@vue/compiler-dom',
  '@vue/compiler-sfc',
  '@vue/compiler-ssr',
  '@vue/reactivity',
  '@vue/runtime-core',
  '@vue/runtime-dom',
  '@vue/server-renderer',
  '@vue/shared',
]

const EXACT_VERSION = /^\d+\.\d+\.\d+(?:-[\w.]+)?$/

/**
 * Adds one pnpm override per Vue package to the text of `pnpm-workspace.yaml`.
 * Entries from an earlier run are replaced.
 *
 * @param {string} workspace
 * @param {string} version
 * @returns {string}
 */
export function withVueOverrides(workspace, version) {
  if (!EXACT_VERSION.test(version)) {
    throw new Error(`Not an exact version: ${version}`)
  }
  const entries = vueReleasePackages
    .map((name) => `  '${name}': ${version}\n`)
    .join('')
  if (!/^overrides:\n/m.test(workspace)) {
    throw new Error('pnpm-workspace.yaml has no `overrides:` list')
  }
  return workspace
    .split('\n')
    .filter(
      (line) => !vueReleasePackages.some((n) => line.startsWith(`  '${n}': `)),
    )
    .join('\n')
    .replace(/^overrides:\n/m, (line) => line + entries)
}

/**
 * Replaces the exact `vue` pin in the text of a `package.json`. Peer ranges
 * stay, because they are part of what is tested.
 *
 * @param {string} manifest
 * @param {string} version
 * @returns {string}
 */
export function withVuePin(manifest, version) {
  return manifest.replace(/^(\s*"vue": ")\d[^"]*(")/gm, `$1${version}$2`)
}
