import { fileURLToPath } from 'node:url'

export function packageSrc(relative: string): string {
  return fileURLToPath(
    new URL(`../../../packages/${relative}`, import.meta.url),
  )
}

/**
 * Browser CI builds docs without `pnpm build`, so resolve workspace packages to
 * source. CSS aliases must stay above `@ghostvue/themes` because Vite
 * prefix-matches the package name.
 */
export const packageAliases = [
  // Opt-in recipes (`@ghostvue/themes/recipes/gantt.css`) resolve to
  // their `src/ghost-<slug>.css` source, as copy-css.mjs publishes them.
  {
    find: /^@ghostvue\/themes\/recipes\/([\w-]+)\.css$/,
    replacement: packageSrc('themes/src/ghost-$1.css'),
  },
  {
    find: '@ghostvue/themes/default.css',
    replacement: packageSrc('themes/src/default.css'),
  },
  {
    find: '@ghostvue/themes/calm.css',
    replacement: packageSrc('themes/src/generated/calm.css'),
  },
  {
    find: '@ghostvue/themes/vibrant.css',
    replacement: packageSrc('themes/src/generated/vibrant.css'),
  },
  {
    find: '@ghostvue/themes/mono.css',
    replacement: packageSrc('themes/src/generated/mono.css'),
  },
  // Theme Studio measures contrast with the generator's own functions. This is
  // the part of culori that they use; the whole of it is 5 kB larger.
  {
    find: /^culori$/,
    replacement: packageSrc('themes/scripts/lib/culori.browser.js'),
  },
  // The source of the browser build. `defineThemeBrowserPlugin` bundles it.
  {
    find: '@ghostvue/themes/define/browser',
    replacement: packageSrc(
      'themes/scripts/lib/define-browser-bundle-entry.js',
    ),
  },
  {
    find: '@ghostvue/themes',
    replacement: packageSrc('themes/src/index.ts'),
  },
  { find: '@ghostvue/vue', replacement: packageSrc('vue/src/index.ts') },
  {
    find: /^@ghostvue\/core\/([\w-]+)$/,
    replacement: packageSrc('core/src/$1.ts'),
  },
]
