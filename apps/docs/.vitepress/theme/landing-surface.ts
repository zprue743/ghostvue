import buttonManifest from '../../../../packages/vue/manifests/ghost-button.manifest.json'
import { generatedComponentCatalog } from '../.registries/docs-nav.catalog.generated'

interface ManifestProp {
  name: string
  type: string
  default?: unknown
}

interface ComponentManifest {
  name: string
  package: string
  status: string
  description: string
  props: ManifestProp[]
}

export interface LandingCatalogItem {
  label: string
  link: string
  /** Manifest `summary`, the same short line the `/components/` cards show. */
  summary: string
  /** Manifest `status` (`experimental`, `beta`, `stable`, `deprecated`). */
  status: string
}

export interface LandingCatalogGroup {
  key: string
  label: string
  /** Example id (`button/action-bar`) shown live beside the group's tiles. */
  featuredExample: string
  items: LandingCatalogItem[]
}

/*
 * One live example and a few components per catalog area; `/components/` lists
 * the rest. Keyed by the generated `areaKey`, so a renamed or new area fails
 * the docs build here instead of silently rendering without a showcase.
 */
const showcases = {
  interface: {
    example: 'button/action-bar',
    slugs: ['button', 'tabs', 'dropdown-menu', 'dialog', 'toast', 'card'],
  },
  forms: {
    example: 'switch/workspace-security',
    slugs: ['form', 'input', 'select', 'combobox', 'date-picker', 'switch'],
  },
  'data-charts': {
    example: 'sparkline/tiles',
    slugs: [
      'line-chart',
      'bar-chart',
      'sparkline',
      'data-table',
      'data-grid',
      'gantt',
    ],
  },
  'ai-chat': {
    example: 'chat-message/sides',
    slugs: [
      'chat-message',
      'prompt-composer',
      'reasoning',
      'tool-call',
      'citation',
    ],
  },
  'building-blocks': {
    example: 'presence/basic',
    slugs: [
      'config-provider',
      'interactive-surface',
      'portal',
      'presence',
      'visually-hidden',
    ],
  },
} as const satisfies Record<
  string,
  { example: `${string}/${string}`; slugs: readonly string[] }
>

function isShowcaseKey(key: string): key is keyof typeof showcases {
  return key in showcases
}

/**
 * Component catalog for the landing showcase. Reads the same generated
 * catalog as `/components/`, so the home page cannot list a component the
 * docs do not publish.
 */
export function landingCatalog(): LandingCatalogGroup[] {
  const areas = new Map(
    generatedComponentCatalog.map((group) => [group.areaKey, group.area]),
  )
  return [...areas].map(([key, label]) => {
    if (!isShowcaseKey(key)) {
      throw new Error(
        `Landing page has no showcase for the "${key}" catalog area. Add one in landing-surface.ts.`,
      )
    }
    const { example, slugs } = showcases[key]
    const items = generatedComponentCatalog
      .filter((group) => group.areaKey === key)
      .flatMap((group) => group.items)
    return {
      key,
      label,
      featuredExample: example,
      items: slugs.map((slug) => {
        const item = items.find(({ link }) => link === `/components/${slug}`)
        if (!item) {
          throw new Error(
            `Landing page shows "${slug}" under "${label}", but the catalog has no such page there.`,
          )
        }
        return item
      }),
    }
  })
}

/** Number of component pages in the published catalog. */
export function landingComponentCount(): number {
  return generatedComponentCatalog.reduce(
    (total, group) => total + group.items.length,
    0,
  )
}

/**
 * A short, real excerpt of the GhostButton manifest for the tooling section.
 * Built from the generated JSON so the sample cannot drift from the contract
 * that the MCP server, ESLint plugin, and API reference read.
 */
export function landingManifestExcerpt(): string {
  const manifest: ComponentManifest = buttonManifest
  return JSON.stringify(
    {
      name: manifest.name,
      package: manifest.package,
      status: manifest.status,
      props: manifest.props.slice(0, 2).map((prop) => ({
        name: prop.name,
        type: prop.type,
        default: prop.default,
      })),
    },
    null,
    2,
  )
}
