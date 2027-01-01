import type { LlmsSidebarGroup } from './generate-llms-txt'

import { generatedComponentSidebar } from './.registries/docs-nav.components.generated'
import { generatedContributingSpecItems } from './.registries/docs-nav.specs.generated'

export { generatedComponentCatalog } from './.registries/docs-nav.catalog.generated'
export { generatedComponentPageLinks } from './.registries/docs-nav.components.generated'

export const docsTitle = 'GhostVue'

export const docsDescription =
  'Vue-first, headless-first UI primitives in @ghostvue/vue with optional OKLCH themes in @ghostvue/themes.'

const docsMainSidebar: LlmsSidebarGroup['items'] = [
  {
    text: 'Getting started',
    items: [
      { text: 'Getting started', link: '/getting-started' },
      { text: 'Upgrade to 0.12.0', link: '/upgrade-to-0-12' },
      { text: 'Upgrade to 0.11.0', link: '/upgrade-to-0-11' },
      { text: 'Upgrade to 0.10.0', link: '/upgrade-to-0-10' },
      { text: 'Upgrade to 0.9.0', link: '/upgrade-to-0-9' },
      { text: 'Introduction', link: '/philosophy' },
      { text: 'Nuxt & auto-imports', link: '/auto-imports' },
      { text: 'Keyboard shortcuts', link: '/hotkeys' },
      { text: 'Time axis', link: '/timeline' },
      { text: 'Rules on a server', link: '/tooling/core' },
      { text: 'ESLint plugin', link: '/tooling/eslint-plugin' },
      { text: 'Warnings in tests', link: '/tooling/diagnostics' },
      { text: 'X-Ray inspector', link: '/tooling/x-ray' },
      { text: 'Vue DevTools', link: '/tooling/devtools' },
      // GHO-48: the consumer AI guide sits under Docs; the MCP reference stays
      // under Contribute > Architecture because llms.txt needs unique pages.
      { text: 'AI agents', link: '/tooling/ai-agents' },
    ],
  },
  {
    text: 'Reference',
    items: [
      { text: 'API reference', link: '/reference/' },
      { text: 'Dev warnings', link: '/warnings' },
      // Delivery history and export lists for people who work on GhostVue.
      { text: 'Roadmap', link: '/roadmap', audience: 'contributor' },
    ],
  },
]

const themingSidebar: LlmsSidebarGroup['items'] = [
  { text: 'Default theme', link: '/themes/default' },
  { text: 'Flagships & defineTheme', link: '/themes/define-theme' },
  { text: 'Theme Studio', link: '/themes/studio' },
  { text: 'Switching themes', link: '/themes/switching' },
  { text: 'Tokens', link: '/themes/tokens' },
  { text: 'Density, type, roundness', link: '/themes/density' },
  { text: 'Elevation & materials', link: '/themes/elevation' },
  { text: 'Motion', link: '/themes/motion' },
  { text: 'Layout utilities', link: '/themes/layout' },
  { text: 'Prose', link: '/themes/prose' },
]

const architectureSidebar: LlmsSidebarGroup['items'] = [
  { text: 'Overview', link: '/architecture/overview' },
  { text: 'Package boundaries', link: '/architecture/package-boundaries' },
  {
    text: 'IDs and controllable state',
    link: '/architecture/component-state',
  },
  { text: 'Focus scope and roving focus', link: '/architecture/focus' },
  { text: 'Styling', link: '/architecture/styling' },
  { text: 'Design tokens', link: '/architecture/tokens' },
  { text: 'Component manifests', link: '/architecture/component-manifest' },
  {
    text: 'MCP server',
    link: '/tooling/mcp-server',
  },
  {
    text: 'MCP contract',
    link: '/plans/gho-17-mcp-first-release',
  },
  { text: 'MCP eval harness', link: '/tooling/eval-harness' },
]

const standardsSidebar: LlmsSidebarGroup['items'] = [
  { text: 'Code style', link: '/standards/code-style' },
  { text: 'Comments', link: '/standards/commenting' },
  { text: 'TypeScript', link: '/standards/typescript' },
  { text: 'Vue', link: '/standards/vue' },
  { text: 'Testing', link: '/standards/testing' },
  { text: 'Accessibility', link: '/standards/accessibility' },
  {
    text: 'Assistive-technology review',
    link: '/standards/assistive-technology-review',
  },
  { text: 'Public APIs', link: '/standards/public-api' },
  { text: 'Component stability', link: '/standards/component-stability' },
  { text: 'Dependencies', link: '/standards/dependencies' },
  { text: 'Documentation', link: '/standards/documentation' },
  { text: 'Performance', link: '/standards/performance' },
]

const contributeSidebar: LlmsSidebarGroup[] = [
  {
    text: 'Contributing',
    items: [
      { text: 'Workflow', link: '/contributing/workflow' },
      { text: 'Component gate', link: '/contributing/component-gate' },
      { text: 'Architecture rules', link: '/contributing/architecture-rules' },
      { text: 'Testing rules', link: '/contributing/testing-rules' },
      { text: 'Scaffolding components', link: '/contributing/new-component' },
      {
        text: 'Component verification',
        link: '/contributing/verify-component',
      },
      { text: 'Executable examples', link: '/contributing/examples' },
      { text: 'Demo world', link: '/contributing/demo-world' },
      { text: 'Releases', link: '/contributing/releases' },
      { text: 'CI and dependency updates', link: '/contributing/ci' },
    ],
  },
  {
    text: 'Architecture',
    items: architectureSidebar,
  },
  {
    text: 'Standards',
    collapsed: true,
    items: standardsSidebar,
  },
  {
    text: 'Specifications',
    collapsed: true,
    items: [
      { text: 'Spec template', link: '/components/spec-template' },
      ...generatedContributingSpecItems,
    ],
  },
  {
    text: 'Decisions',
    items: [
      { text: 'ADR index', link: '/adr/' },
      {
        text: '0002 — Exit foundation phase',
        link: '/adr/0002-exit-foundation-phase',
      },
      {
        text: '0003 — Public component API conventions',
        link: '/adr/0003-public-component-api-conventions',
      },
      {
        text: '0004 — Headless and styled layering',
        link: '/adr/0004-headless-styled-layering',
      },
      {
        text: '0005 — Design token taxonomy',
        link: '/adr/0005-design-token-taxonomy',
      },
      {
        text: '0006 — Component manifest JSON Schema',
        link: '/adr/0006-component-manifest-schema',
      },
      {
        text: '0007 — Token compile pipeline',
        link: '/adr/0007-token-pipeline',
      },
      {
        text: '0008 — defineTheme and flagship themes',
        link: '/adr/0008-define-theme',
      },
      {
        text: '0009 — Ambient interactivity',
        link: '/adr/0009-ambient-interactivity',
      },
      {
        text: '0010 — Rebrand to GhostVue',
        link: '/adr/0010-rebrand-to-ghostvue',
      },
      {
        text: '0011 — Overlay primitives',
        link: '/adr/0011-overlay-primitives',
      },
      { text: '0012 — Modal overlays', link: '/adr/0012-modal-overlays' },
      { text: '0013 — Icon strategy', link: '/adr/0013-icon-strategy' },
      {
        text: '0014 — DataTable phase one',
        link: '/adr/0014-datatable-phase-one-architecture',
      },
      {
        text: '0015 — MCP server first release',
        link: '/adr/0015-mcp-server-first-release',
      },
    ],
  },
]

/** Example apps, one entry per page under `docs/examples/`. */
const examplesSidebar: LlmsSidebarGroup['items'] = [
  { text: 'All examples', link: '/examples/' },
  { text: 'Billing & Invoices', link: '/examples/billing' },
  {
    text: 'Billing & Invoices, headless',
    link: '/examples/billing-headless',
  },
  { text: 'Workspace settings', link: '/examples/workspace-settings' },
  { text: 'Deploy console', link: '/examples/deploy-console' },
]

const componentsOverview: LlmsSidebarGroup['items'] = [
  { text: 'Overview', link: '/components/' },
]

/** Path-keyed VitePress sidebars aligned with top nav sections. */
export const docsSidebars: Record<string, LlmsSidebarGroup[] | undefined> = {
  '/': [{ text: 'Docs', items: docsMainSidebar }],
  '/components/': [
    { text: 'Components', items: componentsOverview },
    ...generatedComponentSidebar,
  ],
  '/themes/': [{ text: 'Theming', items: themingSidebar }],
  '/examples/': [{ text: 'Examples', items: examplesSidebar }],
  '/contributing/': contributeSidebar,
  '/architecture/': contributeSidebar,
  '/standards/': contributeSidebar,
  '/adr/': contributeSidebar,
  '/specs/': contributeSidebar,
}

/**
 * Flattened sidebar catalog for llms.txt, integration tests, and link crawlers.
 * Top-level groups match the published nav order.
 */
export const docsSidebar: LlmsSidebarGroup[] = [
  { text: 'Docs', items: docsMainSidebar },
  {
    text: 'Components',
    items: [...componentsOverview, ...generatedComponentSidebar],
  },
  { text: 'Theming', items: themingSidebar },
  { text: 'Examples', items: examplesSidebar },
  {
    text: 'Contribute',
    audience: 'contributor',
    items: contributeSidebar.map((group) => ({
      text: group.text,
      collapsed: group.collapsed,
      items: group.items,
    })),
  },
]
