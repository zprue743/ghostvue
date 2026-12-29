import { flushPromises, mount } from '@vue/test-utils'
import { afterAll, describe, expect, it, vi } from 'vitest'
import {
  type Component,
  type ComponentPublicInstance,
  type ComponentOptions,
} from 'vue'

import * as themed from '../../packages/themes/src/index'
import * as headless from '../../packages/vue/src/index'

import { exampleIdsFromModules, exampleLoader } from '../../examples/load'
import { giveLongListALayout } from '../support/long-list-layout'
import { stubObjectUrls } from '../support/object-urls'

/*
 * `.ghost-prose` stops at `[data-part]` (docs/components/code-block-spec.md
 * #prose-styles): every GhostVue component root must carry one, or prose
 * element rules would reach into the component and beat its recipe by @scope
 * proximity. This mounts every registered example and records, for each
 * exported `Ghost*` component instance, the element it rendered as its root.
 *
 * - A headless root element must carry `data-part`.
 * - A themed wrapper may instead render a `.ghost-themed-scope` element
 *   (`display: contents` span or block div). Prose targets no span or div,
 *   its spacing rule handles that shape, and the headless component inside
 *   is recorded and checked as its own instance.
 * - Components that render no element of their own (providers, portals,
 *   fragments) have nothing for prose to reach and are skipped.
 */

const exportedNames = new Map<unknown, string>()
for (const [name, value] of [
  ...Object.entries(headless),
  ...Object.entries(themed),
] as [string, unknown][]) {
  if (/^Ghost[A-Z]/.test(name) && typeof value === 'object' && value) {
    // Themed and headless exports share names; either label is fine.
    if (!exportedNames.has(value)) exportedNames.set(value, name)
  }
}

interface RootRecord {
  name: string
  example: string
  element: Element
}

/*
 * jsdom has no matchMedia; spotlight surfaces (GhostCard, interactive
 * surfaces) read reduced-motion and pointer queries on mount.
 */
vi.stubGlobal('matchMedia', (query: string) => ({
  matches: false,
  media: query,
  addEventListener: vi.fn(),
  removeEventListener: vi.fn(),
}))
stubObjectUrls()

const records: RootRecord[] = []
let currentExample = ''

// A plain options object: `mixins` takes component options, not the
// constructor type `defineComponent` returns.
const recordRoots: ComponentOptions = {
  mounted(this: ComponentPublicInstance) {
    const name = exportedNames.get(this.$.type)
    const element: unknown = this.$el
    if (name && element instanceof Element) {
      records.push({ name, example: currentExample, element })
    }
  },
}

function rootViolation({ name, element }: RootRecord): string | undefined {
  if (element.hasAttribute('data-part')) return undefined
  // The wrapped headless component is its own instance and is checked on
  // its own; when it renders no element (GhostDatePicker), its parts are.
  if (element.classList.contains('ghost-themed-scope')) return undefined
  return `${name} renders <${element.tagName.toLowerCase()} class="${element.getAttribute('class') ?? ''}"> without data-part`
}

describe('every exported component root carries data-part', () => {
  const ids = exampleIdsFromModules()

  afterAll(() => {
    document.body.innerHTML = ''
  })

  it('covers the registered examples', () => {
    expect(ids.length).toBeGreaterThan(100)
  })

  it.each(ids)('%s', async (id) => {
    const loader = exampleLoader(id)
    if (!loader) throw new Error(`No example ${id}`)
    const example: Component = (await loader()).default
    currentExample = id
    const start = records.length
    // Examples log expected development warnings (for instance missing
    // optional labels in deliberately minimal samples); they are not under
    // test here.
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const removeLayout = giveLongListALayout(id)
    const wrapper = mount(example, {
      attachTo: document.body,
      global: { mixins: [recordRoots] },
    })
    try {
      await flushPromises()
      const violations = records
        .slice(start)
        .map(rootViolation)
        .filter((violation): violation is string => Boolean(violation))
      expect(violations).toEqual([])
    } finally {
      wrapper.unmount()
      warn.mockRestore()
      removeLayout()
    }
  })

  it('reached the components prose most often embeds', () => {
    // Guards against the walk silently recording nothing (for example if the
    // mixin stopped firing): the components the prose spec names, plus a
    // broad sample of the catalog, must have been seen with an element root.
    const seen = new Set(records.map((record) => record.name))
    for (const name of [
      'GhostTable',
      'GhostLink',
      'GhostKbd',
      'GhostScrollArea',
      'GhostCard',
      'GhostButton',
      'GhostCollapsibleContent',
    ]) {
      expect(seen, name).toContain(name)
    }
    expect(seen.size).toBeGreaterThan(80)
  })
})
