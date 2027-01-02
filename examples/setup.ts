import type { GhostExampleLayer } from './registry'

/**
 * Packages that an example imports besides Vue and GhostVue, by example id.
 * Kept by hand because only a few examples need one, and the docs would
 * otherwise have to load every example's source to find out.
 * `tests/integration/example-setup.test.ts` compares it with the files.
 */
export const extraPackages: Readonly<Record<string, readonly string[]>> = {
  'data-grid/header-controls': ['@ghostvue/core'],
  'data-table/header-filter-choices': ['@ghostvue/core'],
  'form/formkit': ['@formkit/core', '@formkit/vue'],
  'form/vee-validate': ['vee-validate'],
  'gantt/cascade-preview': ['@ghostvue/core', '@internationalized/date'],
  'gantt/critical-path': ['@ghostvue/core', '@internationalized/date'],
  'gantt/draw-links': ['@ghostvue/core'],
  'gantt/live-planning': ['@ghostvue/core', '@internationalized/date'],
  'gantt/resources': ['@ghostvue/core'],
  'gantt/own-editor': ['@ghostvue/core'],
  'gantt/save-changes': ['@ghostvue/core'],
  'gantt/working-days': ['@internationalized/date'],
  'timeline/ten-years': ['@ghostvue/core', '@internationalized/date'],
}

/** Props of an example that a reader changed in its playground. */
export type ExampleSettings = Readonly<Record<string, string | boolean>>

/**
 * The `main.ts` that runs a copied example in an empty Vue app.
 *
 * - The stylesheet comes first, so an example's own styles and its opt-in
 *   recipes, which it imports itself, come after the theme they build on.
 * - The theme is set on `<html>`, not on the app's element: overlays open in
 *   `<body>`, outside the app, and would have no colors otherwise.
 * - A headless example brings its own styles and gets no theme.
 * - Settings that a reader chose in the example's playground are props of the
 *   app's root, so the example's own file stays as it is.
 */
export function exampleSetup(
  id: string,
  layer: GhostExampleLayer,
  settings: ExampleSettings = {},
): string {
  const file = id.split('/').pop() ?? id
  const themed = layer === 'themed'
  const props = Object.entries(settings).map(
    ([name, value]) =>
      `  ${name}: ${typeof value === 'string' ? `'${value}'` : String(value)},`,
  )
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
    ...(props.length > 0
      ? ['createApp(Example, {', ...props, "}).mount('#app')"]
      : ["createApp(Example).mount('#app')"]),
    '',
  ].join('\n')
}
