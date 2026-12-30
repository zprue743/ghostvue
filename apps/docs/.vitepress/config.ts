import { fileURLToPath } from 'node:url'

import type { DefaultTheme, HeadConfig, UserConfig } from 'vitepress'

import { renderComponentSignatures } from '../../../scripts/lib/component-signatures.js'
import {
  docsDescription,
  docsSidebar,
  docsSidebars,
  docsTitle,
} from './docs-nav'
import { CALLOUT_LABELS, useSentenceCaseAlertTitles } from './callout-titles'
import { codeTokenContrastTransformer } from './code-token-contrast'
import { buildSpecRewrites } from './spec-rewrites'
import {
  bindExampleMeta,
  bindExampleSourceHtml,
  expandExampleSnippets,
} from './expand-example-snippets'
import { writeLlmsTxtFiles } from './generate-llms-txt'
import { docsHeadTags } from './head-tags'
import {
  applyDocsThemeHost,
  restoreDocsThemeScript,
} from './theme/restore-theme'
import { renderLocalSearchDocument } from './search-local'
import { DEMO_CSS_LAYER_PRELUDE, demoCssLayersPlugin } from './demo-css-layers'
import { directPackageImportsPlugin } from './direct-package-imports'
import { sidebarItemA11yPlugin } from './sidebar-item-a11y'

function packageSrc(relative: string): string {
  return fileURLToPath(
    new URL(`../../../packages/${relative}`, import.meta.url),
  )
}

export default {
  // Canonical markdown lives in /docs; this app is only the VitePress wrapper.
  srcDir: '../../docs',
  // GitHub issue links use this file. Vercel redirects the old site URL.
  srcExclude: ['agents/COMPONENT_WORKFLOW.md'],
  title: docsTitle,
  description: docsDescription,
  cleanUrls: true,
  // Vercel static hosting only strips `.html` when `apps/docs/vercel.json`
  // also sets `cleanUrls`. Keep the two flags together.
  rewrites: buildSpecRewrites(
    fileURLToPath(new URL('../../../docs', import.meta.url)),
  ),
  // Restore a persisted theme before paint; first paint boots into default (ADR 0008).
  head: [
    ['link', { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' }],
    ['link', { rel: 'icon', href: '/favicon.ico', sizes: 'any' }],
    [
      'link',
      {
        rel: 'icon',
        href: '/icons/icon-32x32.png',
        sizes: '32x32',
        type: 'image/png',
      },
    ],
    ['link', { rel: 'apple-touch-icon', href: '/icons/apple-touch-icon.png' }],
    ['style', { id: 'ghost-demo-css-layers' }, DEMO_CSS_LAYER_PRELUDE],
    ['script', { id: 'ghost-docs-theme-restore' }, restoreDocsThemeScript],
  ],
  transformHead({ assets }): HeadConfig[] {
    return docsHeadTags(assets)
  },
  transformHtml(code) {
    return applyDocsThemeHost(code)
  },
  markdown: {
    // Keep every Shiki token at AA on the tinted docs code surface.
    codeTransformers: [codeTokenContrastTransformer],
    container: CALLOUT_LABELS,
    config(md) {
      useSentenceCaseAlertTitles(md)
      // Rewrite live `<GhostExample>` tags into a preview plus a `<<<` snippet
      // so Shiki (and the VP copy control) match ordinary docs fences.
      md.core.ruler.before('normalize', 'ghost-example-snippets', (state) => {
        state.src = expandExampleSnippets(state.src)
      })
      // Hand that snippet to the slot as one `v-html` string: Vue compiles
      // static markup in a component slot node by node, which made large
      // examples dominate the docs build's heap.
      bindExampleSourceHtml(md)
      // After the rule above, which finds the hosts by their plain open tag.
      bindExampleMeta(md)
    },
  },
  vite: {
    plugins: [
      demoCssLayersPlugin(),
      sidebarItemA11yPlugin(),
      directPackageImportsPlugin({
        '@ghostvue/themes': packageSrc(
          'themes/src/.registries/public-api.generated.ts',
        ),
        '@ghostvue/vue': packageSrc(
          'vue/src/.registries/public-api.generated.ts',
        ),
      }),
      {
        name: 'ghost-docs-theme-host',
        transformIndexHtml(html) {
          return applyDocsThemeHost(html)
        },
      },
    ],
    build: {
      rollupOptions: {
        // Components shared by several examples get files of their own, many
        // under 1 kB. Fold the smallest into a neighbor: the examples index
        // runs three whole screens and would request over 120 files. A higher
        // limit makes ordinary pages download code they do not use.
        output: { experimentalMinChunkSize: 1_500 },
      },
    },
    server: {
      fs: {
        // Example SFCs live at the repository root, outside apps/docs.
        allow: [fileURLToPath(new URL('../../..', import.meta.url))],
      },
    },
    resolve: {
      // Browser CI builds docs without `pnpm build`, so resolve workspace
      // packages to source. CSS aliases must stay above `@ghostvue/themes`
      // because Vite prefix-matches the package name.
      alias: [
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
        {
          find: '@ghostvue/themes',
          replacement: packageSrc('themes/src/index.ts'),
        },
        { find: '@ghostvue/vue', replacement: packageSrc('vue/src/index.ts') },
        {
          find: /^@ghostvue\/core\/([\w-]+)$/,
          replacement: packageSrc('core/src/$1.ts'),
        },
      ],
    },
  },
  themeConfig: {
    search: {
      provider: 'local',
      options: {
        _render: renderLocalSearchDocument,
      },
    },
    // No `logo` here: an `<img>` cannot follow the theme accent, so Layout.vue
    // draws the ghost inline in the `nav-bar-title-before` slot (#470).
    nav: [
      {
        text: 'Docs',
        link: '/getting-started',
        activeMatch:
          '^/(getting-started|upgrade-to-0-11|upgrade-to-0-10|upgrade-to-0-9|auto-imports|philosophy|roadmap|reference/|warnings|tooling/)',
      },
      {
        text: 'Components',
        link: '/components/',
        activeMatch: '^/components/(?!.*-spec)',
      },
      {
        text: 'Theming',
        link: '/themes/default',
        activeMatch: '^/themes/',
      },
      {
        text: 'Examples',
        // The gallery index; each screen's page sits under it.
        link: '/examples/',
        activeMatch: '^/examples/',
      },
      {
        text: 'Contribute',
        link: '/contributing/workflow',
        activeMatch: '^/(contributing/|architecture/|standards/|adr/|specs/)',
      },
    ],
    sidebar: docsSidebars,
    socialLinks: [
      { icon: 'github', link: 'https://github.com/zprue743/ghostvue' },
    ],
  },
  // Emit llmstxt.org files into the static output so they are served at
  // `/llms.txt` and next to it, without a runtime dependency.
  async buildEnd(siteConfig) {
    await writeLlmsTxtFiles({
      docsRoot: siteConfig.srcDir,
      outDir: siteConfig.outDir,
      title: docsTitle,
      description: docsDescription,
      sidebar: docsSidebar,
      componentSignatures: await renderComponentSignatures(
        fileURLToPath(new URL('../../..', import.meta.url)),
      ),
    })
  },
} satisfies UserConfig<DefaultTheme.Config>
