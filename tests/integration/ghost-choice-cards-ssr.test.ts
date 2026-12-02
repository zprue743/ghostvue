import { describe, expect, it } from 'vitest'
import { defineComponent, h } from 'vue'

import {
  GhostCheckboxCard,
  GhostCheckboxGroup,
  GhostRadioCard,
  GhostRadioGroup,
} from '../../packages/vue/src'
import { expectSsrHydration } from '../support/ssr-hydration'

const Booking = defineComponent({
  render: () =>
    h('form', [
      h(GhostRadioGroup, { name: 'room', defaultValue: 'ocean' }, () => [
        h(
          GhostRadioCard,
          { value: 'garden' },
          {
            default: () => 'Garden room',
            description: () => 'Queen bed',
          },
        ),
        h(
          GhostRadioCard,
          { value: 'ocean' },
          {
            default: () => 'Ocean suite',
            description: () => 'King bed',
          },
        ),
        h(
          GhostRadioCard,
          { value: 'loft', disabled: true },
          { default: () => 'Loft' },
        ),
      ]),
      h(GhostCheckboxGroup, { name: 'extras', modelValue: ['parking'] }, () => [
        h(
          GhostCheckboxCard,
          { value: 'breakfast' },
          { default: () => 'Breakfast' },
        ),
        h(
          GhostCheckboxCard,
          { value: 'parking' },
          {
            default: () => 'Parking',
            description: () => 'Covered garage',
          },
        ),
      ]),
    ]),
})

function cardTag(html: string, text: string): string {
  const pattern = new RegExp(`<label[^>]*>(?:(?!</label>).)*${text}`, 's')
  return /<label[^>]*>/.exec(pattern.exec(html)?.[0] ?? '')?.[0] ?? ''
}

describe('choice cards SSR and hydration', () => {
  it('renders the selected card state and matching ids before hydration', async () => {
    await expectSsrHydration(Booking, {
      assertServerHtml: (html) => {
        expect(cardTag(html, 'Ocean suite')).toContain('data-state="checked"')
        expect(cardTag(html, 'Garden room')).not.toContain('data-state')
        expect(cardTag(html, 'Loft')).toContain('data-disabled')
        expect(cardTag(html, 'Parking')).toContain('data-state="checked"')
        expect(cardTag(html, 'Breakfast')).not.toContain('data-state')

        for (const [, labelledBy] of html.matchAll(
          /aria-labelledby="([^"]+)"/g,
        )) {
          expect(html).toContain(`id="${labelledBy ?? ''}"`)
        }
        for (const [, describedBy] of html.matchAll(
          /aria-describedby="([^"]+)"/g,
        )) {
          expect(html).toContain(`id="${describedBy ?? ''}"`)
        }
        expect(html.match(/data-part="description"/g)).toHaveLength(3)
      },
      assertHydrated: (container) => {
        const ocean = [...container.querySelectorAll('label')].find((label) =>
          label.textContent.includes('Ocean suite'),
        )
        expect(ocean?.dataset['state']).toBe('checked')
        expect(ocean?.querySelector('input')?.checked).toBe(true)
      },
    })
  })
})
