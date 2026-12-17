import { flushPromises } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { describe, expect, it } from 'vitest'

import GhostField from '../../packages/vue/src/GhostField.vue'
import GhostFieldControl from '../../packages/vue/src/GhostFieldControl.vue'
import GhostFieldDescription from '../../packages/vue/src/GhostFieldDescription.vue'
import GhostFieldLabel from '../../packages/vue/src/GhostFieldLabel.vue'
import { expectSsrHydration } from '../support/ssr-hydration'

function describedField(order: 'before' | 'after', text = 'On invoices.') {
  return defineComponent(() => () => {
    const description = h(GhostFieldDescription, null, () => text)
    const control = h(GhostFieldControl, null, {
      default: (field: Record<string, unknown>) =>
        h('input', { type: 'text', ...field }),
    })
    return h(GhostField, null, () => [
      h(GhostFieldLabel, null, () => 'Name'),
      ...(order === 'before' ? [description, control] : [control, description]),
    ])
  })
}

function descriptionTag(html: string): string {
  return /<[^>]+data-part="description"[^>]*>/.exec(html)?.[0] ?? ''
}

async function expectLinked(container: HTMLElement): Promise<void> {
  await flushPromises()
  const description = container.querySelector('[data-part="description"]')
  expect(description?.hasAttribute('hidden')).toBe(false)
  expect(
    container.querySelector('input')?.getAttribute('aria-describedby'),
  ).toBe(description?.id)
}

describe('GhostFieldDescription SSR', () => {
  it('is visible and linked in server markup when it precedes the control', async () => {
    await expectSsrHydration(describedField('before'), {
      assertServerHtml(html) {
        const tag = descriptionTag(html)
        expect(tag).not.toBe('')
        expect(tag).not.toContain('hidden')
        const id = /\bid="([^"]+)"/.exec(tag)?.[1]
        expect(id).toBeDefined()
        expect(/aria-describedby="([^"]+)"/.exec(html)?.[1]).toBe(id)
      },
      assertHydrated: expectLinked,
    })
  })

  it('is visible in server markup after the control and linked on hydration', async () => {
    await expectSsrHydration(describedField('after'), {
      assertServerHtml(html) {
        expect(descriptionTag(html)).not.toBe('')
        expect(descriptionTag(html)).not.toContain('hidden')
        // The control is already rendered when the description reports itself.
        expect(html).not.toContain('aria-describedby')
      },
      assertHydrated: expectLinked,
    })
  })

  it('stays hidden and unlinked while empty', async () => {
    await expectSsrHydration(describedField('before', ''), {
      assertServerHtml(html) {
        expect(descriptionTag(html)).toContain('hidden')
        expect(html).not.toContain('aria-describedby')
      },
    })
  })
})
