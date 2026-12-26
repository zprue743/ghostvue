import type { GhostExampleLayer } from './registry'

/**
 * Packages that an example imports besides Vue and GhostVue, by example id.
 * Kept by hand because only a few examples need one, and the docs would
 * otherwise have to load every example's source to find out.
 * `tests/integration/example-setup.test.ts` compares it with the files.
 */
export const extraPackages: Readonly<Record<string, readonly string[]>> = {
  'form/formkit': ['@formkit/core', '@formkit/vue'],
  'form/vee-validate': ['vee-validate'],
  'gantt/working-days': ['@internationalized/date'],
}

/**
 * The `main.ts` that runs a copied example in an empty Vue app.
 *
 * - The stylesheet comes first, so an example's own styles and its opt-in
 *   recipes, which it imports itself, come after the theme they build on.
 * - The theme is set on `<html>`, not on the app's element: overlays open in
 *   `<body>`, outside the app, and would have no colors otherwise.
 * - A headless example brings its own styles and gets no theme.
 */
export function exampleSetup(id: string, layer: GhostExampleLayer): string {
  const file = id.split('/').pop() ?? id
  const themed = layer === 'themed'
  const packages = [
    '@ghostvue/vue',
    ...(themed ? ['@ghostvue/themes'] : []),
    ...(extraPackages[id] ?? []),
  ]
  return [
    `// npm install ${packages.join(' ')}`,
    ...(themed ? ["import '@ghostvue/themes/default.css'", ''] : []),
    "import { createApp } from 'vue'",
    '',
    `import Example from './${file}.vue'`,
    '',
    ...(themed
      ? [
          '// On <html>, so that dialogs and menus, which open in <body>, get it too.',
          "document.documentElement.classList.add('ghost-theme')",
          "document.documentElement.setAttribute('data-ghost-theme', 'default')",
          '',
        ]
      : []),
    "createApp(Example).mount('#app')",
    '',
  ].join('\n')
}
