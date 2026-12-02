import { defineComponent, h } from 'vue'
import { describe, expect, it } from 'vitest'

import GhostListbox from '../../packages/vue/src/GhostListbox.vue'
import GhostListboxGroup from '../../packages/vue/src/GhostListboxGroup.vue'
import GhostListboxLabel from '../../packages/vue/src/GhostListboxLabel.vue'
import GhostListboxOption from '../../packages/vue/src/GhostListboxOption.vue'
import { expectSsrHydration } from '../support/ssr-hydration'

const MESSAGES = [
  { value: 'm1', label: 'Billing: Invoice 4821' },
  { value: 'm2', label: 'Build bot: Nightly build passed' },
  { value: 'm3', label: 'Design review: Header spacing' },
]

function fixture(
  props: Record<string, unknown>,
  messages: readonly { value: string; label: string }[] = MESSAGES,
) {
  return defineComponent({
    setup: () => () =>
      h(
        GhostListbox,
        { 'aria-label': 'Inbox', ...props },
        {
          default: () =>
            messages.map((message) =>
              h(
                GhostListboxOption,
                { key: message.value, value: message.value },
                { default: () => message.label },
              ),
            ),
        },
      ),
  })
}

function tabStopsIn(html: string): string[] {
  return [...html.matchAll(/<[^>]*tabindex="0"[^>]*>/g)].map((match) => {
    const value = /data-value="([^"]+)"/.exec(match[0])
    return value?.[1] ?? 'root'
  })
}

function tabStopsAfterHydration(container: HTMLElement): string[] {
  return [...container.querySelectorAll('[tabindex="0"]')].map(
    (node) => node.getAttribute('data-value') ?? 'root',
  )
}

describe('GhostListbox SSR and hydration', () => {
  it('renders roles, aria-selected, and the single-mode tab stop on the selected option', async () => {
    await expectSsrHydration(fixture({ modelValue: 'm2' }), {
      assertServerHtml(html) {
        expect(html).toContain('role="listbox"')
        expect(html.match(/role="option"/g)).toHaveLength(3)
        expect(html.match(/aria-selected="true"/g)).toHaveLength(1)
        expect(html.match(/aria-selected="false"/g)).toHaveLength(2)
        expect(tabStopsIn(html)).toEqual(['m2'])
      },
      assertHydrated(container) {
        expect(tabStopsAfterHydration(container)).toEqual(['m2'])
        expect(document.activeElement).toBe(document.body)
      },
    })
  })

  it('puts the multiple-mode tab stop on the first selected option in rendered order', async () => {
    await expectSsrHydration(
      fixture({ multiple: true, defaultValue: ['m3', 'm2'] }),
      {
        assertServerHtml(html) {
          expect(html).toContain('aria-multiselectable="true"')
          expect(tabStopsIn(html)).toEqual(['m2'])
        },
        assertHydrated(container) {
          expect(tabStopsAfterHydration(container)).toEqual(['m2'])
        },
      },
    )
  })

  it('gives a model-less list the stop on its first option', async () => {
    await expectSsrHydration(fixture({}), {
      assertServerHtml(html) {
        expect(tabStopsIn(html)).toEqual(['m1'])
      },
    })
  })

  it('renders tabindex="0" on a disabled root', async () => {
    await expectSsrHydration(fixture({ disabled: true, modelValue: 'm1' }), {
      assertServerHtml(html) {
        expect(tabStopsIn(html)).toEqual(['root'])
        expect(html).toMatch(/role="listbox"[^>]*aria-disabled="true"/)
      },
      assertHydrated(container) {
        expect(tabStopsAfterHydration(container)).toEqual(['root'])
      },
    })
  })

  it('withholds the stop for a stale model and an empty list until after mount', async () => {
    await expectSsrHydration(fixture({ modelValue: 'gone' }), {
      assertServerHtml(html) {
        expect(tabStopsIn(html)).toEqual([])
      },
      async assertHydrated(container) {
        await Promise.resolve()
        await new Promise((resolve) => setTimeout(resolve, 0))
        expect(tabStopsAfterHydration(container)).toEqual(['m1'])
      },
    })
    await expectSsrHydration(fixture({}, []), {
      assertServerHtml(html) {
        expect(tabStopsIn(html)).toEqual([])
      },
      async assertHydrated(container) {
        await new Promise((resolve) => setTimeout(resolve, 0))
        expect(tabStopsAfterHydration(container)).toEqual(['root'])
      },
    })
  })

  it('names groups by their label in server HTML', async () => {
    const grouped = defineComponent({
      setup: () => () =>
        h(
          GhostListbox,
          { 'aria-label': 'Views' },
          {
            default: () =>
              h(GhostListboxGroup, null, {
                default: () => [
                  h(GhostListboxLabel, null, { default: () => 'Pinned' }),
                  h(
                    GhostListboxOption,
                    { value: 'v1' },
                    { default: () => 'Open bugs' },
                  ),
                ],
              }),
          },
        ),
    })
    await expectSsrHydration(grouped, {
      assertServerHtml(html) {
        const labelledBy = /role="group"[^>]*aria-labelledby="([^"]+)"/.exec(
          html,
        )?.[1]
        expect(labelledBy).toBeDefined()
        expect(html).toContain(`id="${String(labelledBy)}"`)
      },
    })
  })
})
